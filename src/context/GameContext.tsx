import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useAblyRoom } from '../hooks/useAblyRoom'
import { usePresence } from '../hooks/usePresence'
import {
  isSessionSnapshot,
  type ClientEvent,
  type HostEvent,
  type SessionSnapshot,
} from '../types/game'
import {
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  parseRoomCodeFromUrl,
} from '../utils/roomCode'
import { GameContext } from './useGame'
import type {
  ClientEventListener,
  GameContextValue,
  HostEventListener,
  RoomActionResult,
} from './useGame'

const SNAPSHOT_STORAGE_KEY = 'flock-together:session-snapshot'
const TAB_ID_STORAGE_KEY = 'flock-together:tab-id'
const MAX_PLAYER_NAME_LENGTH = 32

function createPlayerId(): string {
  const cryptoApi = globalThis.crypto
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID()
  }

  const bytes = new Uint8Array(16)
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    cryptoApi.getRandomValues(bytes)
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256)
    }
  }

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  )
}

function getStorage(kind: 'session' | 'local'): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return kind === 'session' ? window.sessionStorage : window.localStorage
  } catch {
    return null
  }
}

function getOrCreateTabId(): string | null {
  const storage = getStorage('session')
  if (!storage) return null

  try {
    const existing = storage.getItem(TAB_ID_STORAGE_KEY)
    if (existing) return existing

    const tabId = createPlayerId()
    storage.setItem(TAB_ID_STORAGE_KEY, tabId)
    return tabId
  } catch {
    return null
  }
}

function readSnapshotTabId(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || !('tabId' in value)) {
    return null
  }

  const tabId = (value as { tabId?: unknown }).tabId
  return typeof tabId === 'string' && tabId.length > 0 ? tabId : null
}

function readSnapshotFromStorage(
  storage: Storage | null,
  currentTabId?: string | null,
): SessionSnapshot | null {
  if (!storage) return null

  try {
    const raw = storage.getItem(SNAPSHOT_STORAGE_KEY)
    if (!raw) return null

    const parsed: unknown = JSON.parse(raw)
    const storedTabId = readSnapshotTabId(parsed)
    if (storedTabId && currentTabId && storedTabId !== currentTabId) {
      return null
    }

    if (!isSessionSnapshot(parsed)) return null

    const roomCode = normalizeRoomCode(parsed.roomCode)
    const playerId = parsed.playerId.trim()
    const name = parsed.name.trim()

    if (
      !isValidRoomCode(roomCode) ||
      playerId.length === 0 ||
      name.length === 0 ||
      name.length > MAX_PLAYER_NAME_LENGTH
    ) {
      return null
    }

    return {
      roomCode,
      playerId,
      name,
      role: parsed.role,
    }
  } catch {
    return null
  }
}

function readSessionSnapshot(): SessionSnapshot | null {
  const sessionStorage = getStorage('session')
  if (sessionStorage) {
    const fromSession = readSnapshotFromStorage(sessionStorage)
    if (fromSession) return fromSession
  }

  // localStorage is shared across tabs. Ignore a snapshot owned by another
  // tab so a newly opened tab can join independently, while still restoring
  // legacy/same-tab fallback snapshots.
  return readSnapshotFromStorage(getStorage('local'), getOrCreateTabId())
}

function writeSessionSnapshot(snapshot: SessionSnapshot | null): void {
  const sessionStorage = getStorage('session')
  const local = getStorage('local')

  if (sessionStorage) {
    try {
      if (snapshot) {
        sessionStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot))
      } else {
        sessionStorage.removeItem(SNAPSHOT_STORAGE_KEY)
      }
    } catch {
      // Storage can be unavailable (private mode / quota); reconnect metadata
      // is best-effort and must never block the live room.
    }
  }

  if (!local) return

  try {
    if (snapshot) {
      const tabId = getOrCreateTabId()
      local.setItem(
        SNAPSHOT_STORAGE_KEY,
        JSON.stringify(tabId ? { ...snapshot, tabId } : snapshot),
      )
      return
    }

    const existing = local.getItem(SNAPSHOT_STORAGE_KEY)
    if (!existing) return

    const parsed: unknown = JSON.parse(existing)
    const ownerTabId = readSnapshotTabId(parsed)
    const tabId = getOrCreateTabId()
    if (!ownerTabId || !tabId || ownerTabId === tabId) {
      local.removeItem(SNAPSHOT_STORAGE_KEY)
    }
  } catch {
    try {
      local.removeItem(SNAPSHOT_STORAGE_KEY)
    } catch {
      // Best-effort cleanup only.
    }
  }
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionSnapshot | null>(() =>
    readSessionSnapshot(),
  )
  const [inviteRoomCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null
    return parseRoomCodeFromUrl(window.location.href)
  })

  const clientEventListenersRef = useRef<Set<ClientEventListener>>(new Set())
  const hostEventListenersRef = useRef<Set<HostEventListener>>(new Set())

  const handleClientEvent = useCallback((event: ClientEvent) => {
    clientEventListenersRef.current.forEach((listener) => listener(event))
  }, [])

  const handleHostEvent = useCallback((event: HostEvent) => {
    hostEventListenersRef.current.forEach((listener) => listener(event))
  }, [])

  const {
    channel,
    connectionStatus,
    publishClientEvent,
    publishHostEvent,
  } = useAblyRoom({
    roomCode: session?.roomCode ?? null,
    role: session?.role ?? null,
    clientId: session?.playerId ?? null,
    onClientEvent: handleClientEvent,
    onHostEvent: handleHostEvent,
  })

  const presenceMembers = usePresence({
    channel,
    member: session
      ? {
          playerId: session.playerId,
          name: session.name,
          role: session.role,
        }
      : null,
  })

  useEffect(() => {
    writeSessionSnapshot(session)
  }, [session])

  const createRoom = useCallback((name = 'Host'): RoomActionResult => {
    const trimmedName = name.trim()
    const resolvedName = trimmedName.length > 0 ? trimmedName : 'Host'

    if (resolvedName.length > MAX_PLAYER_NAME_LENGTH) {
      return {
        ok: false,
        error: `Name must be ${MAX_PLAYER_NAME_LENGTH} characters or fewer.`,
      }
    }

    const roomCode = generateRoomCode()
    setSession({
      roomCode,
      playerId: createPlayerId(),
      name: resolvedName,
      role: 'host',
    })

    return { ok: true, roomCode }
  }, [])

  const joinRoom = useCallback(
    (rawRoomCode: string, name: string): RoomActionResult => {
      const roomCode = normalizeRoomCode(rawRoomCode)
      if (!isValidRoomCode(roomCode)) {
        return { ok: false, error: 'Room code must be exactly 6 digits.' }
      }

      const trimmedName = name.trim()
      if (trimmedName.length === 0) {
        return { ok: false, error: 'Enter a display name to join.' }
      }
      if (trimmedName.length > MAX_PLAYER_NAME_LENGTH) {
        return {
          ok: false,
          error: `Name must be ${MAX_PLAYER_NAME_LENGTH} characters or fewer.`,
        }
      }

      setSession({
        roomCode,
        playerId: createPlayerId(),
        name: trimmedName,
        role: 'player',
      })

      return { ok: true, roomCode }
    },
    [],
  )

  const leaveRoom = useCallback(() => {
    setSession(null)
  }, [])

  const subscribeClientEvents = useCallback(
    (listener: ClientEventListener) => {
      const listeners = clientEventListenersRef.current
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    [],
  )

  const subscribeHostEvents = useCallback((listener: HostEventListener) => {
    const listeners = hostEventListenersRef.current
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, [])

  const value = useMemo<GameContextValue>(
    () => ({
      role: session?.role ?? null,
      roomCode: session?.roomCode ?? null,
      playerId: session?.playerId ?? null,
      playerName: session?.name ?? '',
      connectionStatus,
      presenceMembers,
      inviteRoomCode,
      createRoom,
      joinRoom,
      leaveRoom,
      sendClientEvent: publishClientEvent,
      sendHostEvent: publishHostEvent,
      subscribeClientEvents,
      subscribeHostEvents,
    }),
    [
      session,
      connectionStatus,
      presenceMembers,
      inviteRoomCode,
      createRoom,
      joinRoom,
      leaveRoom,
      publishClientEvent,
      publishHostEvent,
      subscribeClientEvents,
      subscribeHostEvents,
    ],
  )

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

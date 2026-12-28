import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { drawUnusedPrompt } from '../data/prompts'
import { useAblyRoom } from '../hooks/useAblyRoom'
import { usePresence, type PresenceMember } from '../hooks/usePresence'
import {
  isSessionSnapshot,
  type ClientEvent,
  type GamePhase,
  type GameState,
  type HostEvent,
  type SessionSnapshot,
  type Submission,
} from '../types/game'
import { validateAnswerInput } from '../utils/answers'
import {
  QUESTION_REVEAL_MS,
  ROUND_DURATION_SECONDS,
  addSubmission,
  beginRound,
  buildPlayersFromRoster,
  createInitialGameState,
  getSubmittedPlayerIds,
  isSubmissionPhase,
  tickRoundTimer,
  toPublicGameState,
  transitionPhase,
} from '../utils/gameRound'
import {
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  parseRoomCodeFromUrl,
} from '../utils/roomCode'
import { GameContext } from './useGame'
import type {
  AnswerSubmitResult,
  ClientEventListener,
  GameContextValue,
  HostEventListener,
  RoomActionResult,
} from './useGame'

const SNAPSHOT_STORAGE_KEY = 'flock-together:session-snapshot'
const TAB_ID_STORAGE_KEY = 'flock-together:tab-id'
const MAX_PLAYER_NAME_LENGTH = 32
const EMPTY_SUBMISSIONS: Submission[] = []
const EMPTY_PLAYER_IDS: string[] = []

interface PublicRoundState {
  phase: GamePhase
  roundNumber: number
  prompt: string
  timeRemaining: number
  submittedPlayerIds: string[]
}

function createInitialPublicRoundState(): PublicRoundState {
  return {
    phase: 'LOBBY',
    roundNumber: 1,
    prompt: '',
    timeRemaining: ROUND_DURATION_SECONDS,
    submittedPlayerIds: [],
  }
}

function getNextPhase(phase: GamePhase): GamePhase {
  switch (phase) {
    case 'LOBBY':
      return 'QUESTION'
    case 'QUESTION':
      return 'SUBMISSION'
    case 'SUBMISSION':
      return 'HOST_REVIEW'
    default:
      return phase
  }
}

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
  const usedPromptsRef = useRef<Set<string>>(new Set())
  const presenceMembersRef = useRef<PresenceMember[]>([])

  const [hostState, setHostState] = useState<GameState | null>(() =>
    session?.role === 'host' && session.roomCode
      ? createInitialGameState(session.roomCode)
      : null,
  )
  const hostStateRef = useRef<GameState | null>(hostState)
  const [publicState, setPublicState] = useState<PublicRoundState>(() =>
    createInitialPublicRoundState(),
  )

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
    presenceMembersRef.current = presenceMembers
  }, [presenceMembers])

  useEffect(() => {
    writeSessionSnapshot(session)
  }, [session])

  const commitHostState = useCallback((next: GameState) => {
    hostStateRef.current = next
    setHostState(next)
  }, [])

  const initializeHostState = useCallback((roomCode: string) => {
    const initial = createInitialGameState(roomCode)
    hostStateRef.current = initial
    usedPromptsRef.current = new Set()
    setHostState(initial)
  }, [])

  const clearHostState = useCallback(() => {
    hostStateRef.current = null
    usedPromptsRef.current = new Set()
    setHostState(null)
  }, [])

  const resetPublicState = useCallback(() => {
    setPublicState(createInitialPublicRoundState())
  }, [])

  const publishRoundPhase = useCallback(
    async (state: GameState) => {
      await publishHostEvent({
        type: 'PHASE_CHANGE',
        payload: {
          phase: state.phase,
          roundNumber: state.roundNumber,
          prompt: state.prompt,
          timeRemaining: state.timeRemaining,
          submittedPlayerIds: getSubmittedPlayerIds(state),
        },
      })
    },
    [publishHostEvent],
  )

  const publishStateSync = useCallback(
    async (state: GameState) => {
      await publishHostEvent({
        type: 'STATE_SYNC',
        payload: {
          state: toPublicGameState(state),
          submittedPlayerIds: getSubmittedPlayerIds(state),
        },
      })
    },
    [publishHostEvent],
  )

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
    resetPublicState()
    initializeHostState(roomCode)
    setSession({
      roomCode,
      playerId: createPlayerId(),
      name: resolvedName,
      role: 'host',
    })

    return { ok: true, roomCode }
  }, [initializeHostState, resetPublicState])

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

      clearHostState()
      resetPublicState()
      setSession({
        roomCode,
        playerId: createPlayerId(),
        name: trimmedName,
        role: 'player',
      })

      return { ok: true, roomCode }
    },
    [clearHostState, resetPublicState],
  )

  const leaveRoom = useCallback(() => {
    clearHostState()
    resetPublicState()
    setSession(null)
  }, [clearHostState, resetPublicState])

  // Player: apply Host broadcasts to the public round state.
  useEffect(() => {
    if (session?.role !== 'player') return

    return subscribeHostEvents((event) => {
      if (event.type === 'PHASE_CHANGE') {
        const payload = event.payload
        setPublicState({
          phase: payload.phase,
          roundNumber: payload.roundNumber,
          prompt: payload.prompt,
          timeRemaining: payload.timeRemaining,
          submittedPlayerIds: payload.submittedPlayerIds,
        })
        return
      }

      if (event.type === 'STATE_SYNC') {
        const { state, submittedPlayerIds } = event.payload
        setPublicState({
          phase: state.phase,
          roundNumber: state.roundNumber,
          prompt: state.prompt,
          timeRemaining: state.timeRemaining,
          submittedPlayerIds,
        })
      }
    })
  }, [session?.role, subscribeHostEvents])

  // Player: request a fresh Host snapshot whenever the channel connects or
  // reconnects so a refreshed tab restores its Locked In state.
  useEffect(() => {
    if (
      session?.role !== 'player' ||
      !session.roomCode ||
      !channel ||
      connectionStatus !== 'connected'
    ) {
      return
    }

    let cancelled = false

    const requestSync = async () => {
      try {
        await publishClientEvent({
          type: 'REQUEST_SYNC',
          payload: { playerId: session.playerId },
        })
      } catch {
        if (!cancelled) {
          // The connection status surfaces transport failures; sync is retried
          // on the next reconnect.
        }
      }
    }

    void requestSync()

    return () => {
      cancelled = true
    }
  }, [
    session?.role,
    session?.roomCode,
    session?.playerId,
    channel,
    connectionStatus,
    publishClientEvent,
  ])

  // Host: handle player submissions and sync requests authoritatively.
  useEffect(() => {
    if (session?.role !== 'host') return

    return subscribeClientEvents((event) => {
      if (event.type === 'REQUEST_SYNC') {
        const current = hostStateRef.current
        if (current) {
          void publishStateSync(current).catch(() => {})
        }
        return
      }

      if (event.type !== 'SUBMIT_ANSWER') return

      const current = hostStateRef.current
      if (!current) return

      const result = addSubmission(
        current,
        event.payload.playerId,
        event.payload.rawAnswer,
        event.payload.submittedAt,
      )
      if (!result.accepted) return

      const submittedPlayerIds = getSubmittedPlayerIds(result.state)
      const connectedPlayerIds = presenceMembersRef.current
        .filter((member) => member.role === 'player')
        .map((member) => member.playerId)
      const allConnectedLockedIn =
        connectedPlayerIds.length > 0 &&
        connectedPlayerIds.every((playerId) =>
          submittedPlayerIds.includes(playerId),
        )

      const next = allConnectedLockedIn
        ? { ...result.state, phase: 'HOST_REVIEW' as const, timeRemaining: 0 }
        : result.state

      commitHostState(next)
      void publishRoundPhase(next).catch(() => {})
    })
  }, [
    session?.role,
    subscribeClientEvents,
    commitHostState,
    publishRoundPhase,
    publishStateSync,
  ])

  // Host: countdown timer for active rounds (QUESTION and SUBMISSION).
  const isHostRoundActive =
    session?.role === 'host' &&
    hostState !== null &&
    isSubmissionPhase(hostState.phase)

  useEffect(() => {
    if (!isHostRoundActive) return

    const interval = window.setInterval(() => {
      const current = hostStateRef.current
      if (!current || !isSubmissionPhase(current.phase)) return

      const next = tickRoundTimer(current)
      commitHostState(next)
      void publishRoundPhase(next).catch(() => {})
    }, 1000)

    return () => window.clearInterval(interval)
  }, [isHostRoundActive, commitHostState, publishRoundPhase])

  // Host: reveal the prompt briefly in QUESTION, then enter SUBMISSION.
  const isHostQuestionPhase =
    session?.role === 'host' && hostState?.phase === 'QUESTION'
  const hostRoundNumber = hostState?.roundNumber ?? 1

  useEffect(() => {
    if (!isHostQuestionPhase) return

    const timeout = window.setTimeout(() => {
      const current = hostStateRef.current
      if (!current || current.phase !== 'QUESTION') return

      const next = transitionPhase(current, 'SUBMISSION')
      commitHostState(next)
      void publishRoundPhase(next).catch(() => {})
    }, QUESTION_REVEAL_MS)

    return () => window.clearTimeout(timeout)
  }, [
    isHostQuestionPhase,
    hostRoundNumber,
    commitHostState,
    publishRoundPhase,
  ])

  const advancePhase = useCallback(
    async (requestedPhase?: GamePhase): Promise<void> => {
      if (session?.role !== 'host') {
        throw new Error('Only the host can advance the game phase')
      }

      const current = hostStateRef.current
      if (!current) {
        throw new Error('Host game state is not ready')
      }

      const targetPhase = requestedPhase ?? getNextPhase(current.phase)
      let next: GameState

      if (targetPhase === 'QUESTION') {
        const prompt = drawUnusedPrompt(usedPromptsRef.current)
        const players = buildPlayersFromRoster(
          presenceMembersRef.current,
          current.players,
          Date.now(),
        )
        next = beginRound(current, prompt, players)
      } else {
        next = transitionPhase(current, targetPhase)
      }

      commitHostState(next)
      await publishRoundPhase(next)
    },
    [session, commitHostState, publishRoundPhase],
  )

  const submitAnswer = useCallback(
    async (rawAnswer: string): Promise<AnswerSubmitResult> => {
      if (session?.role !== 'player' || !session.playerId) {
        return { ok: false, error: 'Only players can submit answers.' }
      }

      const playerId = session.playerId

      if (!isSubmissionPhase(publicState.phase)) {
        return { ok: false, error: 'Submissions are not open right now.' }
      }

      if (publicState.submittedPlayerIds.includes(playerId)) {
        return { ok: false, error: 'Your answer is already locked in.' }
      }

      const validation = validateAnswerInput(rawAnswer)
      if (!validation.ok) {
        return { ok: false, error: validation.error }
      }

      try {
        await publishClientEvent({
          type: 'SUBMIT_ANSWER',
          payload: {
            playerId,
            rawAnswer: validation.value.rawAnswer,
            submittedAt: Date.now(),
          },
        })
      } catch {
        return {
          ok: false,
          error:
            'Could not send your answer. Check your connection and try again.',
        }
      }

      setPublicState((previous) => {
        if (previous.submittedPlayerIds.includes(playerId)) {
          return previous
        }
        return {
          ...previous,
          submittedPlayerIds: [...previous.submittedPlayerIds, playerId],
        }
      })

      return { ok: true }
    },
    [
      session,
      publicState.phase,
      publicState.submittedPlayerIds,
      publishClientEvent,
    ],
  )

  const effectivePhase: GamePhase =
    session?.role === 'host'
      ? (hostState?.phase ?? 'LOBBY')
      : session?.role === 'player'
        ? publicState.phase
        : 'LOBBY'
  const effectiveRoundNumber =
    session?.role === 'host'
      ? (hostState?.roundNumber ?? 1)
      : publicState.roundNumber
  const effectivePrompt =
    session?.role === 'host'
      ? (hostState?.prompt ?? '')
      : publicState.prompt
  const effectiveTimeRemaining =
    session?.role === 'host'
      ? (hostState?.timeRemaining ?? ROUND_DURATION_SECONDS)
      : publicState.timeRemaining
  const effectiveSubmittedPlayerIds = useMemo(
    () =>
      session?.role === 'host'
        ? hostState
          ? getSubmittedPlayerIds(hostState)
          : EMPTY_PLAYER_IDS
        : session?.role === 'player'
          ? publicState.submittedPlayerIds
          : EMPTY_PLAYER_IDS,
    [session?.role, hostState, publicState.submittedPlayerIds],
  )
  const effectiveSubmissions =
    session?.role === 'host' && hostState
      ? hostState.submissions
      : EMPTY_SUBMISSIONS

  const value = useMemo<GameContextValue>(
    () => ({
      role: session?.role ?? null,
      roomCode: session?.roomCode ?? null,
      playerId: session?.playerId ?? null,
      playerName: session?.name ?? '',
      connectionStatus,
      presenceMembers,
      inviteRoomCode,
      phase: effectivePhase,
      roundNumber: effectiveRoundNumber,
      prompt: effectivePrompt,
      timeRemaining: effectiveTimeRemaining,
      submittedPlayerIds: effectiveSubmittedPlayerIds,
      submissions: effectiveSubmissions,
      createRoom,
      joinRoom,
      leaveRoom,
      advancePhase,
      submitAnswer,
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
      effectivePhase,
      effectiveRoundNumber,
      effectivePrompt,
      effectiveTimeRemaining,
      effectiveSubmittedPlayerIds,
      effectiveSubmissions,
      createRoom,
      joinRoom,
      leaveRoom,
      advancePhase,
      submitAnswer,
      publishClientEvent,
      publishHostEvent,
      subscribeClientEvents,
      subscribeHostEvents,
    ],
  )

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

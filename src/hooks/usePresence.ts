import { useEffect, useState } from 'react'
import type { PresenceMessage, RealtimeChannel } from '@ably/pubsub-device'
import { isRole, type Role } from '../types/game'

export interface PresenceMember {
  playerId: string
  name: string
  role: Role
}

export interface UsePresenceOptions {
  channel: RealtimeChannel | null
  member: PresenceMember | null
}

interface TrackedMember {
  member: PresenceMember
  connectionId: string
}

const EMPTY_MEMBERS: PresenceMember[] = []

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isPresenceMemberData(value: unknown): value is PresenceMember {
  return (
    isRecord(value) &&
    typeof value.playerId === 'string' &&
    value.playerId.length > 0 &&
    typeof value.name === 'string' &&
    value.name.length > 0 &&
    isRole(value.role)
  )
}

function decodePresenceData(value: unknown): unknown {
  if (typeof value !== 'string') return value

  try {
    return JSON.parse(value) as unknown
  } catch {
    return null
  }
}

/**
 * Binds the local session to Ably presence on the active room channel and
 * exposes validated presence members. All subscriptions and `presence.leave`
 * cleanup are handled here to stay Strict Mode safe.
 */
export function usePresence({
  channel,
  member,
}: UsePresenceOptions): PresenceMember[] {
  const [members, setMembers] = useState<PresenceMember[]>([])

  const playerId = member?.playerId ?? null
  const name = member?.name ?? null
  const role = member?.role ?? null

  const isActive = Boolean(channel && playerId && name && role)

  useEffect(() => {
    if (!channel || !playerId || !name || !role) {
      return
    }

    let disposed = false
    let hasEntered = false
    const tracked = new Map<string, TrackedMember>()
    const localMember: PresenceMember = { playerId, name, role }

    const publishMembers = () => {
      if (disposed) return
      setMembers(Array.from(tracked.values(), (entry) => entry.member))
    }

    const handlePresenceMessage = (message: PresenceMessage) => {
      if (disposed) return

      const data: unknown = decodePresenceData(message.data)
      const validData = isPresenceMemberData(data) ? data : null

      switch (message.action) {
        case 'enter':
        case 'update':
        case 'present': {
          if (!validData) return
          tracked.set(validData.playerId, {
            member: validData,
            connectionId: message.connectionId,
          })
          publishMembers()
          return
        }
        case 'leave':
        case 'absent': {
          const leavingId = validData?.playerId ?? message.clientId
          const existing = tracked.get(leavingId)
          if (
            existing &&
            (!existing.connectionId ||
              existing.connectionId === message.connectionId)
          ) {
            tracked.delete(leavingId)
            publishMembers()
          }
          return
        }
      }
    }

    const startPresence = async () => {
      try {
        await channel.presence.subscribe(handlePresenceMessage)
        if (disposed) {
          channel.presence.unsubscribe(handlePresenceMessage)
          return
        }

        await channel.presence.enter(localMember)
        hasEntered = true
        if (disposed) {
          hasEntered = false
          await channel.presence.leave().catch(() => {})
          return
        }

        const existing = await channel.presence.get()
        if (disposed) return

        for (const presenceMessage of existing) {
          const data: unknown = decodePresenceData(presenceMessage.data)
          if (!isPresenceMemberData(data)) continue
          tracked.set(data.playerId, {
            member: data,
            connectionId: presenceMessage.connectionId,
          })
        }
        tracked.set(localMember.playerId, {
          member: localMember,
          connectionId:
            tracked.get(localMember.playerId)?.connectionId ?? 'local',
        })
        publishMembers()
      } catch {
        // Presence failures are non-fatal; the connection status surfaces
        // transport errors while the room message flow can keep working.
      }
    }

    void startPresence()

    return () => {
      disposed = true
      channel.presence.unsubscribe(handlePresenceMessage)
      if (hasEntered) {
        hasEntered = false
        void channel.presence.leave().catch(() => {})
      }
      setMembers([])
    }
  }, [channel, playerId, name, role])

  return isActive ? members : EMPTY_MEMBERS
}

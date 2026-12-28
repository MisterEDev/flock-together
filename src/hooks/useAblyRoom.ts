import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@ably/pubsub-device'
import type {
  ClientOptions,
  ConnectionState,
  ConnectionStateChange,
  InboundMessage,
  RealtimeChannel,
} from '@ably/pubsub-device'
import {
  isClientEvent,
  isHostEvent,
  type ClientEvent,
  type HostEvent,
  type Role,
} from '../types/game'
import { isValidRoomCode } from '../utils/roomCode'

export type ConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'failed'

export interface AblyRoomOptions {
  roomCode: string | null
  role: Role | null
  clientId: string | null
  onClientEvent?: (event: ClientEvent) => void
  onHostEvent?: (event: HostEvent) => void
}

export interface AblyRoomApi {
  channel: RealtimeChannel | null
  connectionStatus: ConnectionStatus
  publishClientEvent: (event: ClientEvent) => Promise<void>
  publishHostEvent: (event: HostEvent) => Promise<void>
}

const ROOM_CHANNEL_PREFIX = 'room-'

export function getRoomChannelName(roomCode: string): string {
  return `${ROOM_CHANNEL_PREFIX}${roomCode}`
}

function mapConnectionState(state: ConnectionState): ConnectionStatus {
  switch (state) {
    case 'initialized':
      return 'idle'
    case 'connecting':
      return 'connecting'
    case 'connected':
      return 'connected'
    case 'disconnected':
    case 'suspended':
      return 'reconnecting'
    case 'closing':
    case 'closed':
      return 'disconnected'
    case 'failed':
      return 'failed'
  }
}

function decodeMessageData(value: unknown): unknown {
  if (typeof value !== 'string') return value

  try {
    return JSON.parse(value) as unknown
  } catch {
    return null
  }
}

function buildClientOptions(
  clientId: string,
  roomCode: string,
): ClientOptions {
  return {
    authUrl: '/api/ably-token',
    authMethod: 'GET',
    authParams: { clientId, roomCode },
    clientId,
    echoMessages: false,
  }
}

/**
 * Isolated Ably transport adapter for a single `room-<code>` channel.
 *
 * Host clients only receive validated ClientEvents and only publish HostEvents;
 * Player clients only receive validated HostEvents and only publish ClientEvents.
 * That keeps Host authority enforced at the transport boundary.
 */
export function useAblyRoom({
  roomCode,
  role,
  clientId,
  onClientEvent,
  onHostEvent,
}: AblyRoomOptions): AblyRoomApi {
  const [channel, setChannel] = useState<RealtimeChannel | null>(null)
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('idle')

  const channelRef = useRef<RealtimeChannel | null>(null)
  const handlersRef = useRef({ onClientEvent, onHostEvent })

  useEffect(() => {
    handlersRef.current = { onClientEvent, onHostEvent }
  }, [onClientEvent, onHostEvent])

  const isActive = Boolean(
    roomCode && role && clientId && isValidRoomCode(roomCode),
  )

  useEffect(() => {
    if (!roomCode || !role || !clientId || !isValidRoomCode(roomCode)) {
      channelRef.current = null
      return
    }

    let disposed = false
    const client = createClient(buildClientOptions(clientId, roomCode))
    const nextChannel = client.channels.get(getRoomChannelName(roomCode))

    channelRef.current = nextChannel

    const handleConnectionChange = (change: ConnectionStateChange) => {
      if (!disposed) setConnectionStatus(mapConnectionState(change.current))
    }

    const handleMessage = (message: InboundMessage) => {
      if (disposed) return

      const data: unknown = decodeMessageData(message.data)

      if (role === 'host') {
        if (isClientEvent(data)) {
          handlersRef.current.onClientEvent?.(data)
        }
        return
      }

      if (isHostEvent(data)) {
        handlersRef.current.onHostEvent?.(data)
      }
    }

    client.connection.on(handleConnectionChange)

    void nextChannel
      .subscribe(handleMessage)
      .then(() => {
        if (disposed) {
          nextChannel.unsubscribe(handleMessage)
          return
        }
        setChannel(nextChannel)
        setConnectionStatus(mapConnectionState(client.connection.state))
      })
      .catch(() => {
        if (!disposed) setConnectionStatus('failed')
      })

    return () => {
      disposed = true
      client.connection.off(handleConnectionChange)
      nextChannel.unsubscribe(handleMessage)
      channelRef.current = null
      setChannel(null)
      setConnectionStatus('idle')
      client.close()
    }
  }, [roomCode, role, clientId])

  const publishClientEvent = useCallback(
    async (event: ClientEvent) => {
      if (role !== 'player') {
        throw new Error('Only a player client can publish client events')
      }
      if (!isClientEvent(event)) {
        throw new Error('Invalid client event payload')
      }

      const activeChannel = channelRef.current
      if (!activeChannel) {
        throw new Error('Room channel is not connected')
      }

      await activeChannel.publish(event.type, event)
    },
    [role],
  )

  const publishHostEvent = useCallback(
    async (event: HostEvent) => {
      if (role !== 'host') {
        throw new Error('Only a host client can publish host events')
      }
      if (!isHostEvent(event)) {
        throw new Error('Invalid host event payload')
      }

      const activeChannel = channelRef.current
      if (!activeChannel) {
        throw new Error('Room channel is not connected')
      }

      await activeChannel.publish(event.type, event)
    },
    [role],
  )

  const effectiveStatus: ConnectionStatus = isActive
    ? connectionStatus === 'idle'
      ? 'connecting'
      : connectionStatus
    : 'idle'

  return {
    channel: isActive ? channel : null,
    connectionStatus: effectiveStatus,
    publishClientEvent,
    publishHostEvent,
  }
}

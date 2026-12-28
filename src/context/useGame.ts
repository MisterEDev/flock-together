import { createContext, useContext } from 'react'
import type { ConnectionStatus } from '../hooks/useAblyRoom'
import type { PresenceMember } from '../hooks/usePresence'
import type {
  ClientEvent,
  GamePhase,
  HostEvent,
  Role,
  Submission,
} from '../types/game'

export type RoomActionResult =
  | { ok: true; roomCode: string }
  | { ok: false; error: string }

export type AnswerSubmitResult = { ok: true } | { ok: false; error: string }

export type ClientEventListener = (event: ClientEvent) => void
export type HostEventListener = (event: HostEvent) => void

export interface GameContextValue {
  role: Role | null
  roomCode: string | null
  playerId: string | null
  playerName: string
  connectionStatus: ConnectionStatus
  presenceMembers: PresenceMember[]
  inviteRoomCode: string | null
  phase: GamePhase
  roundNumber: number
  prompt: string
  timeRemaining: number
  submittedPlayerIds: string[]
  submissions: Submission[]
  createRoom: (name?: string) => RoomActionResult
  joinRoom: (roomCode: string, name: string) => RoomActionResult
  leaveRoom: () => void
  advancePhase: (nextPhase?: GamePhase) => Promise<void>
  submitAnswer: (rawAnswer: string) => Promise<AnswerSubmitResult>
  sendClientEvent: (event: ClientEvent) => Promise<void>
  sendHostEvent: (event: HostEvent) => Promise<void>
  subscribeClientEvents: (listener: ClientEventListener) => () => void
  subscribeHostEvents: (listener: HostEventListener) => () => void
}

export const GameContext = createContext<GameContextValue | null>(null)

export function useGame(): GameContextValue {
  const context = useContext(GameContext)
  if (!context) {
    throw new Error('useGame must be used inside a GameProvider')
  }
  return context
}

export type GamePhase =
  | 'MAIN_MENU'
  | 'LOBBY'
  | 'QUESTION'
  | 'SUBMISSION'
  | 'HOST_REVIEW'
  | 'SCORES'
  | 'TIE_BREAKER'
  | 'GAME_OVER'

export type Role = 'host' | 'player'

export interface Player {
  id: string
  name: string
  score: number
  hasGoose: boolean
  connected: boolean
  joinedAt: number
}

export interface Submission {
  id: string
  playerId: string
  rawAnswer: string
  normalizedAnswer: string
  submittedAt: number
}

export interface AnswerCluster {
  id: string
  canonicalLabel: string
  submissionIds: string[]
  playerIds: string[]
  isMajority: boolean
  isGooseCandidate: boolean
}

export interface TieBreakerState {
  active: boolean
  contenderIds: string[]
  round: number
  maxRounds: number
  winnerId: string | null
}

export interface GameState {
  roomCode: string
  phase: GamePhase
  targetScore: number
  roundNumber: number
  prompt: string
  timeRemaining: number
  players: Player[]
  submissions: Submission[]
  clusters: AnswerCluster[]
  gooseHolderId: string | null
  tieBreaker: TieBreakerState
  winnerIds: string[]
}

/** Lightweight reconnect metadata persisted to session/local storage. */
export interface SessionSnapshot {
  roomCode: string
  playerId: string
  name: string
  role: Role
}

// ---------------------------------------------------------------------------
// Ably event contracts (discriminated unions)
// ---------------------------------------------------------------------------

export interface JoinRoomPayload {
  playerId: string
  name: string
}

export interface SubmitAnswerPayload {
  playerId: string
  rawAnswer: string
  submittedAt: number
}

export interface RequestSyncPayload {
  playerId: string
}

export type ClientEvent =
  | { type: 'JOIN_ROOM'; payload: JoinRoomPayload }
  | { type: 'SUBMIT_ANSWER'; payload: SubmitAnswerPayload }
  | { type: 'REQUEST_SYNC'; payload: RequestSyncPayload }

export interface StateSyncPayload {
  state: GameState
  submittedPlayerIds: string[]
}

export interface PhaseChangePayload {
  phase: GamePhase
  roundNumber: number
  prompt: string
  timeRemaining: number
  submittedPlayerIds: string[]
}

export interface ClustersUpdatedPayload {
  clusters: AnswerCluster[]
}

export interface PlayerKickedPayload {
  playerId: string
}

export interface GameOverPayload {
  winnerIds: string[]
}

export type HostEvent =
  | { type: 'STATE_SYNC'; payload: StateSyncPayload }
  | { type: 'PHASE_CHANGE'; payload: PhaseChangePayload }
  | { type: 'CLUSTERS_UPDATED'; payload: ClustersUpdatedPayload }
  | { type: 'PLAYER_KICKED'; payload: PlayerKickedPayload }
  | { type: 'GAME_OVER'; payload: GameOverPayload }

// ---------------------------------------------------------------------------
// Boundary validation helpers
// ---------------------------------------------------------------------------

const GAME_PHASES: readonly GamePhase[] = [
  'MAIN_MENU',
  'LOBBY',
  'QUESTION',
  'SUBMISSION',
  'HOST_REVIEW',
  'SCORES',
  'TIE_BREAKER',
  'GAME_OVER',
]

const ROLES: readonly Role[] = ['host', 'player']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString)
}

export function isGamePhase(value: unknown): value is GamePhase {
  return isString(value) && GAME_PHASES.includes(value as GamePhase)
}

export function isRole(value: unknown): value is Role {
  return isString(value) && ROLES.includes(value as Role)
}

export function isPlayer(value: unknown): value is Player {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isNumber(value.score) &&
    isBoolean(value.hasGoose) &&
    isBoolean(value.connected) &&
    isNumber(value.joinedAt)
  )
}

export function isSubmission(value: unknown): value is Submission {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.playerId) &&
    isString(value.rawAnswer) &&
    isString(value.normalizedAnswer) &&
    isNumber(value.submittedAt)
  )
}

export function isAnswerCluster(value: unknown): value is AnswerCluster {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.canonicalLabel) &&
    isStringArray(value.submissionIds) &&
    isStringArray(value.playerIds) &&
    isBoolean(value.isMajority) &&
    isBoolean(value.isGooseCandidate)
  )
}

export function isTieBreakerState(value: unknown): value is TieBreakerState {
  return (
    isRecord(value) &&
    isBoolean(value.active) &&
    isStringArray(value.contenderIds) &&
    isNumber(value.round) &&
    isNumber(value.maxRounds) &&
    (value.winnerId === null || isString(value.winnerId))
  )
}

export function isGameState(value: unknown): value is GameState {
  return (
    isRecord(value) &&
    isString(value.roomCode) &&
    isGamePhase(value.phase) &&
    isNumber(value.targetScore) &&
    isNumber(value.roundNumber) &&
    isString(value.prompt) &&
    isNumber(value.timeRemaining) &&
    Array.isArray(value.players) &&
    value.players.every(isPlayer) &&
    Array.isArray(value.submissions) &&
    value.submissions.every(isSubmission) &&
    Array.isArray(value.clusters) &&
    value.clusters.every(isAnswerCluster) &&
    (value.gooseHolderId === null || isString(value.gooseHolderId)) &&
    isTieBreakerState(value.tieBreaker) &&
    isStringArray(value.winnerIds)
  )
}

export function isSessionSnapshot(value: unknown): value is SessionSnapshot {
  return (
    isRecord(value) &&
    isString(value.roomCode) &&
    isString(value.playerId) &&
    isString(value.name) &&
    isRole(value.role)
  )
}

export function isClientEvent(value: unknown): value is ClientEvent {
  if (!isRecord(value) || !isRecord(value.payload)) return false
  const { type, payload } = value

  switch (type) {
    case 'JOIN_ROOM':
      return isString(payload.playerId) && isString(payload.name)
    case 'SUBMIT_ANSWER':
      return (
        isString(payload.playerId) &&
        isString(payload.rawAnswer) &&
        isNumber(payload.submittedAt)
      )
    case 'REQUEST_SYNC':
      return isString(payload.playerId)
    default:
      return false
  }
}

export function isHostEvent(value: unknown): value is HostEvent {
  if (!isRecord(value) || !isRecord(value.payload)) return false
  const { type, payload } = value

  switch (type) {
    case 'STATE_SYNC':
      return (
        isGameState(payload.state) && isStringArray(payload.submittedPlayerIds)
      )
    case 'PHASE_CHANGE':
      return (
        isGamePhase(payload.phase) &&
        isNumber(payload.roundNumber) &&
        isString(payload.prompt) &&
        isNumber(payload.timeRemaining) &&
        isStringArray(payload.submittedPlayerIds)
      )
    case 'CLUSTERS_UPDATED':
      return (
        Array.isArray(payload.clusters) &&
        payload.clusters.every(isAnswerCluster)
      )
    case 'PLAYER_KICKED':
      return isString(payload.playerId)
    case 'GAME_OVER':
      return isStringArray(payload.winnerIds)
    default:
      return false
  }
}

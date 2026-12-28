import type { GamePhase, GameState, Player, Role, Submission } from '../types/game'
import { sanitizeAnswer } from './answers'

export const ROUND_DURATION_SECONDS = 60
export const QUESTION_REVEAL_MS = 1500
export const DEFAULT_TARGET_SCORE = 5

export function isSubmissionPhase(phase: GamePhase): boolean {
  return phase === 'QUESTION' || phase === 'SUBMISSION'
}

export function createInitialGameState(roomCode: string): GameState {
  return {
    roomCode,
    phase: 'LOBBY',
    targetScore: DEFAULT_TARGET_SCORE,
    roundNumber: 1,
    prompt: '',
    timeRemaining: ROUND_DURATION_SECONDS,
    players: [],
    submissions: [],
    clusters: [],
    gooseHolderId: null,
    tieBreaker: {
      active: false,
      contenderIds: [],
      round: 0,
      maxRounds: 3,
      winnerId: null,
    },
    winnerIds: [],
  }
}

export function getSubmittedPlayerIds(
  state: Pick<GameState, 'submissions'>,
): string[] {
  const seen = new Set<string>()
  const submittedPlayerIds: string[] = []

  for (const submission of state.submissions) {
    if (seen.has(submission.playerId)) continue
    seen.add(submission.playerId)
    submittedPlayerIds.push(submission.playerId)
  }

  return submittedPlayerIds
}

export function addSubmission(
  state: GameState,
  playerId: string,
  rawAnswer: string,
  submittedAt: number,
): { state: GameState; accepted: boolean } {
  if (!isSubmissionPhase(state.phase)) {
    return { state, accepted: false }
  }

  if (playerId.trim().length === 0) {
    return { state, accepted: false }
  }

  if (state.submissions.some((submission) => submission.playerId === playerId)) {
    return { state, accepted: false }
  }

  const sanitized = sanitizeAnswer(rawAnswer)
  if (!sanitized) {
    return { state, accepted: false }
  }

  const submission: Submission = {
    id: `r${state.roundNumber}-${playerId}`,
    playerId,
    rawAnswer: sanitized.rawAnswer,
    normalizedAnswer: sanitized.normalizedAnswer,
    submittedAt: Number.isFinite(submittedAt) ? submittedAt : Date.now(),
  }

  return {
    state: {
      ...state,
      submissions: [...state.submissions, submission],
    },
    accepted: true,
  }
}

export interface RosterMemberLike {
  playerId: string
  name: string
  role: Role
}

export function buildPlayersFromRoster(
  members: readonly RosterMemberLike[],
  previousPlayers: readonly Player[],
  now: number,
): Player[] {
  const previousById = new Map(
    previousPlayers.map((player) => [player.id, player]),
  )
  const seen = new Set<string>()
  const players: Player[] = []

  for (const member of members) {
    if (member.role !== 'player' || seen.has(member.playerId)) continue
    seen.add(member.playerId)
    const existing = previousById.get(member.playerId)
    if (existing) {
      players.push({ ...existing, name: member.name, connected: true })
    } else {
      players.push({
        id: member.playerId,
        name: member.name,
        score: 0,
        hasGoose: false,
        connected: true,
        joinedAt: now,
      })
    }
  }

  for (const previous of previousPlayers) {
    if (seen.has(previous.id)) continue
    players.push({ ...previous, connected: false })
  }

  return players
}

export function beginRound(
  state: GameState,
  prompt: string,
  players: Player[],
): GameState {
  return {
    ...state,
    phase: 'QUESTION',
    roundNumber:
      state.phase === 'LOBBY'
        ? Math.max(1, state.roundNumber)
        : state.roundNumber + 1,
    prompt,
    timeRemaining: ROUND_DURATION_SECONDS,
    players,
    submissions: [],
    clusters: [],
    winnerIds: [],
  }
}

export function transitionPhase(
  state: GameState,
  phase: GamePhase,
): GameState {
  if (state.phase === phase) return state

  return {
    ...state,
    phase,
    ...(phase === 'HOST_REVIEW' ? { timeRemaining: 0 } : {}),
  }
}

export function tickRoundTimer(state: GameState): GameState {
  if (!isSubmissionPhase(state.phase)) return state

  const nextTime = Math.max(0, state.timeRemaining - 1)
  if (nextTime === 0) {
    return { ...state, phase: 'HOST_REVIEW', timeRemaining: 0 }
  }

  return { ...state, timeRemaining: nextTime }
}

/** Host -> Room state snapshot with answer-bearing fields stripped. */
export function toPublicGameState(state: GameState): GameState {
  return {
    ...state,
    submissions: [],
    clusters: [],
  }
}

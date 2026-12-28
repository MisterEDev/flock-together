import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useGame } from '../context/useGame'
import type { PresenceMember } from '../hooks/usePresence'
import type { ConnectionStatus } from '../hooks/useAblyRoom'
import {
  buildQuickJoinUrl,
  isValidRoomCode,
  normalizeRoomCode,
} from '../utils/roomCode'
import ConfirmDialog from './shared/ConfirmDialog'
import PlayerChip from './shared/PlayerChip'
import RoomCodeBadge from './shared/RoomCodeBadge'

export const MIN_PLAYERS_TO_START = 2
const MAX_NAME_LENGTH = 32

const CONNECTION_LABELS: Record<
  ConnectionStatus,
  { label: string; dotClassName: string }
> = {
  idle: { label: 'Not connected', dotClassName: 'bg-muted' },
  connecting: { label: 'Connecting…', dotClassName: 'bg-gold' },
  connected: { label: 'Connected', dotClassName: 'bg-success' },
  reconnecting: { label: 'Reconnecting…', dotClassName: 'bg-gold' },
  disconnected: { label: 'Disconnected', dotClassName: 'bg-muted' },
  failed: { label: 'Connection failed', dotClassName: 'bg-error' },
}

interface FormErrors {
  roomCode?: string
  name?: string
  form?: string
}

export interface LobbyProps {
  view: 'host' | 'player'
  onExit?: () => void
  onStartGame?: () => void
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall through to the legacy copy path for non-secure contexts.
    }
  }

  if (typeof document === 'undefined') return false

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()

  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    document.body.removeChild(textarea)
  }
}

function ConnectionIndicator({ status }: { status: ConnectionStatus }) {
  const config = CONNECTION_LABELS[status]

  return (
    <span
      role="status"
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-muted"
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${config.dotClassName}`}
      />
      {config.label}
    </span>
  )
}

function LobbyBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-header/25" />
      <div className="absolute -left-20 top-10 h-56 w-56 rounded-full border border-line/30 sm:h-72 sm:w-72" />
      <div className="absolute -right-24 top-1/3 h-64 w-64 rounded-full border border-line/30 sm:h-80 sm:w-80" />
      <div className="absolute left-[8%] top-[20%] h-14 w-14 rounded-full bg-highlight/70 sm:h-20 sm:w-20" />
      <div className="absolute right-[12%] top-[18%] h-10 w-10 rounded-full bg-header/60 sm:h-14 sm:w-14" />
      <div className="absolute bottom-[14%] right-[18%] h-12 w-12 rounded-full bg-gold/40 sm:h-16 sm:w-16" />
    </div>
  )
}

export function Lobby({ view, onExit, onStartGame }: LobbyProps) {
  const {
    role,
    roomCode,
    playerId,
    playerName,
    connectionStatus,
    presenceMembers,
    inviteRoomCode,
    joinRoom,
    leaveRoom,
    sendHostEvent,
    subscribeHostEvents,
  } = useGame()

  const [roomCodeInput, setRoomCodeInput] = useState(
    () => inviteRoomCode ?? '',
  )
  const [nameInput, setNameInput] = useState('')
  const [formErrors, setFormErrors] = useState<FormErrors>({})
  const [kickedNotice, setKickedNotice] = useState<string | null>(null)
  const [duplicateNameNotice, setDuplicateNameNotice] = useState(false)
  const [kickedPlayerIds, setKickedPlayerIds] = useState<Set<string>>(
    () => new Set(),
  )
  const [kickTarget, setKickTarget] = useState<PresenceMember | null>(null)
  const [kickBusy, setKickBusy] = useState(false)
  const [kickError, setKickError] = useState<string | null>(null)
  const [startBusy, setStartBusy] = useState(false)
  const [startError, setStartError] = useState<string | null>(null)
  const [copied, setCopied] = useState<'code' | 'link' | 'error' | null>(null)

  const isHost = view === 'host' && role === 'host' && Boolean(roomCode)

  const hasDuplicateNameConflict = useMemo(() => {
    if (
      view !== 'player' ||
      role !== 'player' ||
      !playerId ||
      !playerName.trim()
    ) {
      return false
    }

    const normalizedName = playerName.trim().toLowerCase()
    return presenceMembers.some(
      (member) =>
        member.playerId !== playerId &&
        (member.role === 'host' || member.playerId < playerId) &&
        member.name.trim().toLowerCase() === normalizedName,
    )
  }, [view, role, playerId, playerName, presenceMembers])

  if (hasDuplicateNameConflict && !duplicateNameNotice) {
    setDuplicateNameNotice(true)
  }

  useEffect(() => {
    if (hasDuplicateNameConflict) leaveRoom()
  }, [hasDuplicateNameConflict, leaveRoom])

  const isJoinedPlayer =
    view === 'player' &&
    role === 'player' &&
    Boolean(roomCode) &&
    Boolean(playerId) &&
    !hasDuplicateNameConflict &&
    !duplicateNameNotice

  const activeRoomCode =
    roomCode && isValidRoomCode(roomCode) ? roomCode : ''

  useEffect(() => {
    if (!copied) return

    const timer = window.setTimeout(() => setCopied(null), 2200)
    return () => window.clearTimeout(timer)
  }, [copied])

  useEffect(() => {
    if (view !== 'player' || role !== 'player' || !playerId) return

    return subscribeHostEvents((event) => {
      if (
        event.type === 'PLAYER_KICKED' &&
        event.payload.playerId === playerId
      ) {
        leaveRoom()
        setKickedNotice('You were removed from the room by the host.')
      }
    })
  }, [view, role, playerId, leaveRoom, subscribeHostEvents])

  const sessionMember = useMemo<PresenceMember | null>(() => {
    if (!role || !playerId || !playerName) return null
    return { playerId, name: playerName, role }
  }, [role, playerId, playerName])

  const roster = useMemo(() => {
    const membersById = new Map<string, PresenceMember>()
    for (const member of presenceMembers) {
      membersById.set(member.playerId, member)
    }
    if (sessionMember && !membersById.has(sessionMember.playerId)) {
      membersById.set(sessionMember.playerId, sessionMember)
    }

    return Array.from(membersById.values()).sort((first, second) => {
      if (first.role !== second.role) {
        return first.role === 'host' ? -1 : 1
      }
      const byName = first.name.localeCompare(second.name)
      return byName !== 0
        ? byName
        : first.playerId.localeCompare(second.playerId)
    })
  }, [presenceMembers, sessionMember])

  const visibleRoster = useMemo(
    () =>
      roster.filter(
        (member) => !(isHost && kickedPlayerIds.has(member.playerId)),
      ),
    [roster, isHost, kickedPlayerIds],
  )

  const playerMembers = useMemo(
    () => visibleRoster.filter((member) => member.role === 'player'),
    [visibleRoster],
  )
  const playerCount = playerMembers.length

  const inviteLink = useMemo(() => {
    if (!activeRoomCode) return ''
    try {
      return buildQuickJoinUrl(activeRoomCode)
    } catch {
      return ''
    }
  }, [activeRoomCode])

  const handleExit = useCallback(() => {
    leaveRoom()
    onExit?.()
  }, [leaveRoom, onExit])

  const handleCopy = useCallback(
    async (value: string, kind: 'code' | 'link') => {
      const didCopy = await copyTextToClipboard(value)
      setCopied(didCopy ? kind : 'error')
    },
    [],
  )

  const nameError =
    formErrors.name ??
    (duplicateNameNotice
      ? 'That display name is already in this room. Pick another.'
      : undefined)

  function handleJoinSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setKickedNotice(null)
    setDuplicateNameNotice(false)

    const normalizedCode = normalizeRoomCode(roomCodeInput)
    const trimmedName = nameInput.trim()
    const errors: FormErrors = {}

    if (!isValidRoomCode(normalizedCode)) {
      errors.roomCode = 'Enter the 6-digit room code.'
    }

    if (trimmedName.length === 0) {
      errors.name = 'Enter a display name.'
    } else if (trimmedName.length > MAX_NAME_LENGTH) {
      errors.name = `Use ${MAX_NAME_LENGTH} characters or fewer.`
    } else {
      const duplicateName = presenceMembers.some(
        (member) =>
          member.name.trim().toLowerCase() === trimmedName.toLowerCase(),
      )
      if (duplicateName) {
        errors.name = 'That display name is already in this room. Pick another.'
      }
    }

    if (errors.roomCode || errors.name) {
      setFormErrors(errors)
      return
    }

    const result = joinRoom(normalizedCode, trimmedName)
    if (!result.ok) {
      const lowerError = result.error.toLowerCase()
      if (lowerError.includes('room code')) {
        setFormErrors({ roomCode: result.error })
      } else if (lowerError.includes('name')) {
        setFormErrors({ name: result.error })
      } else {
        setFormErrors({ form: result.error })
      }
      return
    }

    setFormErrors({})
  }

  const handleKickRequest = useCallback(
    (member: PresenceMember) => {
      if (!isHost || member.role !== 'player' || member.playerId === playerId) {
        return
      }
      setKickError(null)
      setKickTarget(member)
    },
    [isHost, playerId],
  )

  const handleKickCancel = useCallback(() => {
    if (kickBusy) return
    setKickTarget(null)
    setKickError(null)
  }, [kickBusy])

  async function handleKickConfirm() {
    if (!isHost || !kickTarget || kickTarget.role !== 'player') return

    const targetId = kickTarget.playerId
    setKickBusy(true)
    setKickError(null)

    try {
      await sendHostEvent({
        type: 'PLAYER_KICKED',
        payload: { playerId: targetId },
      })
      setKickedPlayerIds((previous) => {
        const next = new Set(previous)
        next.add(targetId)
        return next
      })
      setKickTarget(null)
    } catch {
      setKickError(
        'Could not kick that player. Check your connection and try again.',
      )
    } finally {
      setKickBusy(false)
    }
  }

  async function handleStartGame() {
    if (!isHost) return

    if (playerCount < MIN_PLAYERS_TO_START) {
      setStartError(
        `At least ${MIN_PLAYERS_TO_START} players are needed to start.`,
      )
      return
    }

    setStartBusy(true)
    setStartError(null)

    try {
      await sendHostEvent({
        type: 'PHASE_CHANGE',
        payload: {
          phase: 'QUESTION',
          roundNumber: 1,
          prompt: '',
          timeRemaining: 0,
        },
      })
      onStartGame?.()
    } catch {
      setStartError(
        'Could not start the game. Check your connection and try again.',
      )
    } finally {
      setStartBusy(false)
    }
  }

  if (view === 'host') {
    if (!isHost || !roomCode) {
      return (
        <div className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-base px-4 py-10 font-display text-ink">
          <LobbyBackdrop />
          <main className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 text-center shadow-xl sm:p-8">
            <h1 className="text-2xl font-extrabold text-ink">
              Host session unavailable
            </h1>
            <p className="mt-2 text-sm text-muted">
              Create a new room from the main menu to open the host lobby.
            </p>
            <button
              type="button"
              onClick={handleExit}
              className="mt-6 min-h-11 rounded-2xl border border-line bg-accent px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
            >
              Back to Menu
            </button>
          </main>
        </div>
      )
    }

    const canStart = isHost && playerCount >= MIN_PLAYERS_TO_START

    return (
      <div className="relative isolate min-h-svh overflow-hidden bg-base px-4 py-6 font-display text-ink sm:px-6 sm:py-8">
        <LobbyBackdrop />
        <main className="mx-auto w-full max-w-5xl">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                Host lobby
              </p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                Gather the flock
              </h1>
              <p className="mt-2 max-w-xl text-sm text-muted">
                Share the room code, watch the roster fill in, then start the
                first question.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <ConnectionIndicator status={connectionStatus} />
                <span className="text-xs font-semibold text-muted">
                  Hosting as {playerName || 'Host'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleExit}
              className="min-h-10 rounded-2xl border border-line bg-surface px-4 py-2 text-sm font-bold text-ink transition hover:bg-highlight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
            >
              Back to Menu
            </button>
          </header>

          <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <section
              aria-labelledby="room-code-heading"
              className="rounded-3xl border border-line bg-surface p-5 shadow-xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                    Room code
                  </p>
                  <h2
                    id="room-code-heading"
                    className="mt-1 text-xl font-extrabold text-ink"
                  >
                    Invite your flock
                  </h2>
                </div>
                <span className="rounded-full border border-line bg-highlight px-2.5 py-1 text-xs font-bold text-ink">
                  {playerCount} joined
                </span>
              </div>

              <div className="mt-4">
                <RoomCodeBadge
                  roomCode={roomCode}
                  size="lg"
                  copied={copied === 'code'}
                  onCopy={() => void handleCopy(roomCode, 'code')}
                />
              </div>

              {inviteLink && (
                <div className="mt-4">
                  <label
                    htmlFor="lobby-invite-link"
                    className="text-xs font-bold uppercase tracking-wide text-muted"
                  >
                    Quick-join link
                  </label>
                  <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="lobby-invite-link"
                      readOnly
                      value={inviteLink}
                      onFocus={(event) => event.currentTarget.select()}
                      className="min-h-10 min-w-0 flex-1 rounded-xl border border-line bg-base/60 px-3 py-2 font-code text-xs text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopy(inviteLink, 'link')}
                      className="min-h-10 shrink-0 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-bold text-ink transition hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
                    >
                      {copied === 'link' ? 'Link copied' : 'Copy link'}
                    </button>
                  </div>
                </div>
              )}

              {copied === 'link' && (
                <p
                  role="status"
                  className="mt-2 text-xs font-semibold text-success"
                >
                  Quick-join link copied.
                </p>
              )}
              {copied === 'error' && (
                <p
                  role="alert"
                  className="mt-2 text-xs font-semibold text-error"
                >
                  Copy failed — select the code or link manually.
                </p>
              )}

              <p className="mt-3 text-xs leading-relaxed text-muted">
                Players enter the 6-digit code on their phone or open the
                quick-join link.
              </p>
            </section>

            <section
              aria-labelledby="roster-heading"
              className="flex flex-col rounded-3xl border border-line bg-surface p-5 shadow-xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                    Live roster
                  </p>
                  <h2
                    id="roster-heading"
                    className="mt-1 text-xl font-extrabold text-ink"
                  >
                    Players ({playerCount})
                  </h2>
                </div>
                <span className="rounded-full border border-line bg-base/70 px-2.5 py-1 text-xs font-bold text-muted">
                  {connectionStatus === 'connected' ? 'Live' : 'Syncing'}
                </span>
              </div>

              <ul
                aria-label="Player roster"
                className="mt-4 grid gap-2 sm:grid-cols-2"
              >
                {visibleRoster.map((member) => (
                  <li key={member.playerId}>
                    <PlayerChip
                      name={member.name}
                      role={member.role}
                      isCurrentPlayer={member.playerId === playerId}
                      canKick={isHost}
                      kickDisabled={kickBusy}
                      onKick={
                        member.role === 'player'
                          ? () => handleKickRequest(member)
                          : undefined
                      }
                    />
                  </li>
                ))}
              </ul>

              {playerCount === 0 && (
                <p className="mt-3 rounded-2xl border border-dashed border-line/50 bg-base/40 px-3 py-3 text-xs font-medium text-muted">
                  No players yet. Share the room code above to get the flock
                  together.
                </p>
              )}

              <div className="mt-auto pt-5">
                {startError && (
                  <p
                    role="alert"
                    className="mb-3 rounded-xl border border-error/40 bg-error/10 px-3 py-2 text-sm font-medium text-error"
                  >
                    {startError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void handleStartGame()}
                  disabled={!canStart || startBusy}
                  className="min-h-12 w-full rounded-2xl border border-line bg-accent px-5 py-3 text-base font-extrabold text-ink shadow-sm transition hover:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {startBusy
                    ? 'Starting…'
                    : canStart
                      ? 'Start Game'
                      : 'Waiting for players'}
                </button>
                <p className="mt-2 text-center text-xs font-medium text-muted">
                  {playerCount < MIN_PLAYERS_TO_START
                    ? `At least ${MIN_PLAYERS_TO_START} players are needed to start (${playerCount} joined).`
                    : `${playerCount} players ready. The first prompt will appear for everyone.`}
                </p>
              </div>
            </section>
          </div>
        </main>

        <ConfirmDialog
          open={kickTarget !== null}
          title={`Kick ${kickTarget?.name ?? 'player'}?`}
          description="They will be removed from this lobby and their presence will leave the room."
          confirmLabel="Kick player"
          busy={kickBusy}
          error={kickError}
          onConfirm={() => void handleKickConfirm()}
          onCancel={handleKickCancel}
        />
      </div>
    )
  }

  if (!isJoinedPlayer) {
    return (
      <div className="relative isolate min-h-svh overflow-hidden bg-base font-display text-ink">
        <LobbyBackdrop />
        <main className="relative mx-auto flex min-h-svh w-full max-w-md flex-col justify-center px-4 py-8 sm:px-0">
          <section
            aria-labelledby="join-heading"
            className="rounded-3xl border border-line bg-surface p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                  Player lobby
                </p>
                <h1
                  id="join-heading"
                  className="mt-1 text-3xl font-extrabold tracking-tight text-ink"
                >
                  Join the flock
                </h1>
              </div>
              <button
                type="button"
                onClick={handleExit}
                className="min-h-10 shrink-0 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-highlight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
              >
                Back
              </button>
            </div>

            <p className="mt-3 text-sm text-muted">
              Enter the room code from the shared screen and pick a display
              name.
            </p>

            {inviteRoomCode && !kickedNotice && (
              <p className="mt-4 rounded-2xl border border-line bg-highlight/60 px-3 py-2 text-xs font-semibold text-ink">
                Invited to room{' '}
                <code className="font-code tracking-widest">
                  {inviteRoomCode}
                </code>
              </p>
            )}

            {kickedNotice && (
              <p
                role="alert"
                className="mt-4 rounded-2xl border border-error/40 bg-error/10 px-3 py-2.5 text-sm font-medium text-error"
              >
                {kickedNotice}
              </p>
            )}

            <form
              noValidate
              onSubmit={handleJoinSubmit}
              className="mt-5 space-y-4"
            >
              <div>
                <label
                  htmlFor="lobby-room-code"
                  className="text-sm font-bold text-ink"
                >
                  Room code
                </label>
                <input
                  id="lobby-room-code"
                  name="roomCode"
                  value={roomCodeInput}
                  onChange={(event) => {
                    setRoomCodeInput(event.target.value)
                    if (formErrors.roomCode || formErrors.form) {
                      setFormErrors((previous) => ({
                        ...previous,
                        roomCode: undefined,
                        form: undefined,
                      }))
                    }
                  }}
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="016525"
                  maxLength={12}
                  aria-invalid={Boolean(formErrors.roomCode)}
                  aria-describedby={
                    formErrors.roomCode
                      ? 'lobby-room-code-error'
                      : 'lobby-room-code-hint'
                  }
                  className="mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-base/50 px-4 py-3 font-code text-lg tracking-[0.2em] text-ink placeholder:text-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
                />
                {formErrors.roomCode ? (
                  <p
                    id="lobby-room-code-error"
                    role="alert"
                    className="mt-1.5 text-xs font-semibold text-error"
                  >
                    {formErrors.roomCode}
                  </p>
                ) : (
                  <p
                    id="lobby-room-code-hint"
                    className="mt-1.5 text-xs text-muted"
                  >
                    6 digits — leading zeroes matter.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="lobby-display-name"
                  className="text-sm font-bold text-ink"
                >
                  Display name
                </label>
                <input
                  id="lobby-display-name"
                  name="name"
                  value={nameInput}
                  onChange={(event) => {
                    setNameInput(event.target.value)
                    setDuplicateNameNotice(false)
                    if (formErrors.name || formErrors.form) {
                      setFormErrors((previous) => ({
                        ...previous,
                        name: undefined,
                        form: undefined,
                      }))
                    }
                  }}
                  autoComplete="nickname"
                  placeholder="e.g. Sam"
                  maxLength={MAX_NAME_LENGTH}
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={
                    nameError ? 'lobby-name-error' : undefined
                  }
                  className="mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-base/50 px-4 py-3 text-base text-ink placeholder:text-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
                />
                {nameError && (
                  <p
                    id="lobby-name-error"
                    role="alert"
                    className="mt-1.5 text-xs font-semibold text-error"
                  >
                    {nameError}
                  </p>
                )}
              </div>

              {formErrors.form && (
                <p
                  role="alert"
                  className="rounded-xl border border-error/40 bg-error/10 px-3 py-2 text-sm font-medium text-error"
                >
                  {formErrors.form}
                </p>
              )}

              <button
                type="submit"
                className="min-h-12 w-full rounded-2xl border border-line bg-accent px-5 py-3 text-base font-extrabold text-ink shadow-sm transition hover:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
              >
                Join Room
              </button>
            </form>

            <p className="mt-4 text-center text-xs leading-relaxed text-muted">
              No account needed. Your room code and name stay on this device so
              a refresh keeps your seat.
            </p>
          </section>
        </main>
      </div>
    )
  }

  return (
    <div className="relative isolate min-h-svh overflow-hidden bg-base font-display text-ink">
      <LobbyBackdrop />
      <main className="relative mx-auto flex min-h-svh w-full max-w-md flex-col justify-center px-4 py-8 sm:px-0">
        <section
          aria-labelledby="player-lobby-heading"
          className="rounded-3xl border border-line bg-surface p-5 shadow-2xl sm:p-7"
        >
          <header className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                Player lobby
              </p>
              <h1
                id="player-lobby-heading"
                className="mt-1 text-2xl font-extrabold tracking-tight text-ink"
              >
                Waiting for the flock
              </h1>
            </div>
            <button
              type="button"
              onClick={handleExit}
              className="min-h-10 shrink-0 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-highlight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
            >
              Leave
            </button>
          </header>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <RoomCodeBadge roomCode={roomCode ?? ''} size="sm" />
            <ConnectionIndicator status={connectionStatus} />
          </div>

          <p className="mt-3 text-sm leading-relaxed text-muted">
            You&apos;re in as{' '}
            <span className="font-bold text-ink">{playerName}</span>. Keep this
            tab open — you&apos;ll reconnect automatically if your screen
            sleeps.
          </p>

          <div className="mt-5 rounded-2xl border border-line bg-highlight/50 p-4 text-center">
            <p className="text-sm font-bold text-ink">
              Waiting for the host to start the game…
            </p>
            <p className="mt-1 text-xs text-muted">
              The first question will appear once everyone is ready.
            </p>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold uppercase tracking-wide text-muted">
                Players ({playerCount})
              </h2>
              <span className="text-xs font-semibold text-muted">
                Live roster
              </span>
            </div>

            <ul aria-label="Room roster" className="mt-3 grid gap-2">
              {visibleRoster.map((member) => (
                <li key={member.playerId}>
                  <PlayerChip
                    name={member.name}
                    role={member.role}
                    isCurrentPlayer={member.playerId === playerId}
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  )
}

export default Lobby

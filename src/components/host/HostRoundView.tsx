import { useMemo, useState } from 'react'
import { useGame } from '../../context/useGame'
import { ROUND_DURATION_SECONDS } from '../../utils/gameRound'
import RoomCodeBadge from '../shared/RoomCodeBadge'
import TimerBadge from '../shared/TimerBadge'

export interface HostRoundViewProps {
  onExit?: () => void
}

export function HostRoundView({ onExit }: HostRoundViewProps) {
  const {
    roomCode,
    phase,
    roundNumber,
    prompt,
    timeRemaining,
    submittedPlayerIds,
    presenceMembers,
    connectionStatus,
    advancePhase,
  } = useGame()

  const [closing, setClosing] = useState(false)
  const [closeError, setCloseError] = useState<string | null>(null)

  const submittedSet = useMemo(
    () => new Set(submittedPlayerIds),
    [submittedPlayerIds],
  )

  const players = useMemo(() => {
    const seen = new Set<string>()
    const roster: { playerId: string; name: string }[] = []

    for (const member of presenceMembers) {
      if (member.role !== 'player' || seen.has(member.playerId)) continue
      seen.add(member.playerId)
      roster.push({ playerId: member.playerId, name: member.name })
    }

    return roster.sort((first, second) =>
      first.name.localeCompare(second.name),
    )
  }, [presenceMembers])

  const lockedInCount = players.filter((player) =>
    submittedSet.has(player.playerId),
  ).length
  const totalPlayers = players.length

  async function handleCloseEarly() {
    if (closing) return

    setClosing(true)
    setCloseError(null)

    try {
      await advancePhase('HOST_REVIEW')
    } catch {
      setCloseError(
        'Could not close submissions. Check your connection and try again.',
      )
    } finally {
      setClosing(false)
    }
  }

  return (
    <div
      data-phase={phase}
      className="min-h-svh bg-base px-4 py-6 font-display text-ink sm:px-6 sm:py-8"
    >
      <main className="mx-auto w-full max-w-5xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              Host round · Round {roundNumber}
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {phase === 'QUESTION' ? 'Question revealed' : 'Answers are open'}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {roomCode && <RoomCodeBadge roomCode={roomCode} size="sm" />}
              <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                {connectionStatus === 'connected' ? 'Live' : 'Syncing'}
              </span>
            </div>
          </div>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="min-h-10 rounded-2xl border border-line bg-surface px-4 py-2 text-sm font-bold text-ink transition hover:bg-highlight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
            >
              Back to Menu
            </button>
          )}
        </header>

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <section
            aria-labelledby="host-prompt-heading"
            className="rounded-3xl border border-line bg-surface p-6 shadow-xl sm:p-8"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              Prompt
            </p>
            <h2
              id="host-prompt-heading"
              className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-5xl"
            >
              {prompt || 'Loading prompt…'}
            </h2>

            <div className="mt-6">
              <TimerBadge
                timeRemaining={timeRemaining}
                totalTime={ROUND_DURATION_SECONDS}
              />
            </div>

            <p className="mt-4 rounded-2xl border border-line bg-highlight/60 px-4 py-3 text-sm font-semibold text-ink">
              Players can submit during the reveal and while answers are open.
              Answers stay hidden until review.
            </p>
          </section>

          <section
            aria-labelledby="locked-progress-heading"
            className="flex flex-col rounded-3xl border border-line bg-surface p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                  Live progress
                </p>
                <h2
                  id="locked-progress-heading"
                  className="mt-1 text-xl font-extrabold text-ink"
                >
                  Locked In
                </h2>
              </div>
              <span className="rounded-full border border-line bg-highlight px-3 py-1 text-xs font-extrabold text-ink">
                {lockedInCount} / {totalPlayers} Locked In
              </span>
            </div>

            <ul aria-label="Player lock-in status" className="mt-4 grid gap-2">
              {players.map((player) => {
                const isLockedIn = submittedSet.has(player.playerId)
                const initial = player.name.trim().charAt(0).toUpperCase() || '?'

                return (
                  <li
                    key={player.playerId}
                    className={`flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-line px-3.5 py-2.5 ${
                      isLockedIn ? 'bg-highlight' : 'bg-base/50'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-sm font-extrabold ${
                          isLockedIn
                            ? 'bg-success text-surface'
                            : 'bg-surface text-ink'
                        }`}
                      >
                        {isLockedIn ? (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4"
                          >
                            <path d="M4 12l5 5L20 6" />
                          </svg>
                        ) : (
                          initial
                        )}
                      </span>
                      <p className="truncate text-sm font-bold text-ink">
                        {player.name}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold uppercase tracking-wide ${
                        isLockedIn ? 'text-success' : 'text-muted'
                      }`}
                    >
                      {isLockedIn ? 'Locked In' : 'Thinking…'}
                    </span>
                  </li>
                )
              })}
            </ul>

            {players.length === 0 && (
              <p className="mt-4 rounded-2xl border border-dashed border-line/50 bg-base/40 px-3 py-3 text-xs font-medium text-muted">
                No connected players yet. Waiting for the flock to appear.
              </p>
            )}

            <div className="mt-auto pt-5">
              {closeError && (
                <p
                  role="alert"
                  className="mb-3 rounded-xl border border-error/40 bg-error/10 px-3 py-2 text-sm font-medium text-error"
                >
                  {closeError}
                </p>
              )}
              <button
                type="button"
                onClick={() => void handleCloseEarly()}
                disabled={closing}
                className="min-h-12 w-full rounded-2xl border border-line bg-accent px-5 py-3 text-base font-extrabold text-ink shadow-sm transition hover:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line disabled:cursor-not-allowed disabled:opacity-50"
              >
                {closing ? 'Closing…' : 'Close Submissions Early'}
              </button>
              <p className="mt-2 text-center text-xs font-medium text-muted">
                Closes automatically when everyone locks in or time runs out.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}

export default HostRoundView

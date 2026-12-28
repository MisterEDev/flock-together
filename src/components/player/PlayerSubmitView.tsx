import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useGame } from '../../context/useGame'
import { MAX_ANSWER_LENGTH, validateAnswerInput } from '../../utils/answers'
import { ROUND_DURATION_SECONDS } from '../../utils/gameRound'
import RoomCodeBadge from '../shared/RoomCodeBadge'
import TimerBadge from '../shared/TimerBadge'

export interface PlayerSubmitViewProps {
  onExit?: () => void
}

export function PlayerSubmitView({ onExit }: PlayerSubmitViewProps) {
  const {
    roomCode,
    playerId,
    phase,
    roundNumber,
    prompt,
    timeRemaining,
    submittedPlayerIds,
    presenceMembers,
    submitAnswer,
  } = useGame()

  const [answer, setAnswer] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const isLockedIn = Boolean(
    playerId && submittedPlayerIds.includes(playerId),
  )

  const totalPlayers = useMemo(
    () => presenceMembers.filter((member) => member.role === 'player').length,
    [presenceMembers],
  )
  const lockedInCount = Math.min(submittedPlayerIds.length, totalPlayers)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (submitting || isLockedIn) return

    const validation = validateAnswerInput(answer)
    if (!validation.ok) {
      setError(validation.error)
      return
    }

    setSubmitting(true)
    setError(null)

    const result = await submitAnswer(answer)
    setSubmitting(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    setAnswer('')
  }

  if (isLockedIn) {
    return (
      <div
        data-phase={phase}
        className="flex min-h-svh w-full flex-col bg-bar px-5 py-6 font-display text-surface sm:px-8"
      >
        <header className="flex items-center justify-between gap-3">
          <span className="font-code text-sm font-bold tracking-[0.2em]">
            Room {roomCode ?? '------'}
          </span>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="min-h-9 rounded-xl border border-surface/30 bg-surface/10 px-3 py-1.5 text-xs font-bold text-surface transition hover:bg-surface/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-surface"
            >
              Leave
            </button>
          )}
        </header>

        <main className="flex flex-1 flex-col items-center justify-center py-10 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-surface/40 bg-success text-surface shadow-lg">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-10 w-10"
              aria-hidden="true"
            >
              <path d="M4 12l5 5L20 6" />
            </svg>
          </div>

          <p className="mt-6 text-xs font-bold uppercase tracking-[0.24em] text-surface/70">
            Round {roundNumber}
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-surface sm:text-5xl">
            Locked In
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-surface/80">
            Your answer is sealed. Sit tight while the rest of the flock locks
            in.
          </p>

          <p className="mt-6 w-full max-w-md rounded-2xl border border-surface/25 bg-surface/10 px-4 py-3 text-base font-bold text-surface">
            {prompt || 'Waiting for the prompt…'}
          </p>

          <div className="mt-5 w-full max-w-md">
            <TimerBadge
              timeRemaining={timeRemaining}
              totalTime={ROUND_DURATION_SECONDS}
              tone="inverse"
            />
          </div>

          {totalPlayers > 0 && (
            <p className="mt-4 text-sm font-semibold text-surface/80">
              {lockedInCount} / {totalPlayers} Locked In
            </p>
          )}
        </main>
      </div>
    )
  }

  return (
    <div
      data-phase={phase}
      className="min-h-svh bg-base px-4 py-6 font-display text-ink sm:px-6"
    >
      <main className="mx-auto flex w-full max-w-md flex-col gap-4">
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              Round {roundNumber} · {phase === 'QUESTION' ? 'Get ready' : 'Answer'}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
              What&apos;s the flock thinking?
            </h1>
          </div>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="min-h-9 shrink-0 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-highlight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
            >
              Leave
            </button>
          )}
        </header>

        <div className="flex flex-wrap items-center gap-2">
          {roomCode && <RoomCodeBadge roomCode={roomCode} size="sm" />}
        </div>

        <TimerBadge
          timeRemaining={timeRemaining}
          totalTime={ROUND_DURATION_SECONDS}
        />

        <section
          aria-labelledby="player-prompt-heading"
          className="rounded-3xl border border-line bg-surface p-5 shadow-xl sm:p-6"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
            Prompt
          </p>
          <h2
            id="player-prompt-heading"
            className="mt-2 text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-3xl"
          >
            {prompt || 'Waiting for the prompt…'}
          </h2>
        </section>

        <form
          noValidate
          onSubmit={(event) => void handleSubmit(event)}
          className="rounded-3xl border border-line bg-surface p-5 shadow-xl sm:p-6"
        >
          <label
            htmlFor="player-answer"
            className="text-sm font-bold text-ink"
          >
            Your answer
          </label>
          <input
            id="player-answer"
            name="answer"
            type="text"
            value={answer}
            onChange={(event) => {
              setAnswer(event.target.value)
              if (error) setError(null)
            }}
            maxLength={MAX_ANSWER_LENGTH}
            autoComplete="off"
            autoFocus
            enterKeyHint="send"
            placeholder="Type one answer…"
            aria-invalid={Boolean(error)}
            aria-describedby={
              error ? 'player-answer-error' : 'player-answer-hint'
            }
            disabled={submitting}
            className="mt-2 min-h-12 w-full rounded-2xl border border-line bg-base/50 px-4 py-3 text-base text-ink placeholder:text-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line disabled:cursor-not-allowed disabled:opacity-60"
          />

          <div className="mt-1.5 flex items-start justify-between gap-3">
            {error ? (
              <p
                id="player-answer-error"
                role="alert"
                className="text-xs font-semibold text-error"
              >
                {error}
              </p>
            ) : (
              <p id="player-answer-hint" className="text-xs text-muted">
                One answer per round. You can&apos;t edit after locking in.
              </p>
            )}
            <span className="shrink-0 font-code text-xs font-semibold text-muted">
              {answer.length}/{MAX_ANSWER_LENGTH}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting || isLockedIn}
            className="mt-4 min-h-12 w-full rounded-2xl border border-line bg-accent px-5 py-3 text-base font-extrabold text-ink shadow-sm transition hover:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Locking in…' : 'Lock In Answer'}
          </button>
        </form>
      </main>
    </div>
  )
}

export default PlayerSubmitView

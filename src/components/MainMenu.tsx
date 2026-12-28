import { useEffect, useState } from 'react'

interface MainMenuProps {
  onHostGame: () => void
  onJoinGame: () => void
}

function LilyPad({
  className,
  notchClassName,
}: {
  className: string
  notchClassName: string
}) {
  return (
    <div className={`absolute rounded-full ${className}`}>
      <div
        className={`absolute h-1/2 w-2/3 -translate-y-1/2 rounded-full ${notchClassName}`}
      />
    </div>
  )
}

function MainMenu({ onHostGame, onJoinGame }: MainMenuProps) {
  const [showHowToPlay, setShowHowToPlay] = useState(false)

  useEffect(() => {
    if (!showHowToPlay) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setShowHowToPlay(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showHowToPlay])

  return (
    <div className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-base px-4 py-10 font-display text-ink transition-colors">
      {/* Shoreline / pondside decoration */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-header/25" />
        <div className="absolute -left-16 top-12 h-44 w-44 rounded-full border border-line/40 sm:h-64 sm:w-64" />
        <div className="absolute -right-20 top-1/4 h-56 w-56 rounded-full border border-line/40 sm:h-72 sm:w-72" />
        <LilyPad
          className="left-[8%] top-[22%] h-16 w-16 bg-header sm:h-24 sm:w-24"
          notchClassName="-right-2 top-1/2 bg-base"
        />
        <LilyPad
          className="right-[10%] top-[30%] h-12 w-12 bg-highlight sm:h-16 sm:w-16"
          notchClassName="-left-2 top-1/2 bg-base"
        />
        <LilyPad
          className="bottom-[16%] left-[16%] h-14 w-14 bg-highlight sm:h-20 sm:w-20"
          notchClassName="-right-2 top-1/2 bg-base"
        />
        <LilyPad
          className="bottom-[22%] right-[18%] h-10 w-10 bg-header sm:h-14 sm:w-14"
          notchClassName="-left-2 top-1/2 bg-base"
        />
        <div className="absolute left-[30%] top-[12%] h-3 w-3 rounded-full bg-gold/60" />
        <div className="absolute right-[26%] top-[16%] h-2 w-2 rounded-full bg-gold/60" />
      </div>

      <main className="w-full max-w-lg rounded-3xl border border-line bg-surface p-6 text-center shadow-xl sm:p-10">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-line bg-highlight text-line">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-7 w-7"
            aria-hidden="true"
          >
            <path d="M3 13c2.5-4 5.5-6 9-6 3 0 5.5 1.5 7.5 4.5" />
            <path d="M8 7c0-1.5 1-2.5 2.5-2.5" />
            <path d="M15 9c1-1 2.5-1 3.5 0" />
            <path d="M2 17c2 1 4 1 6 0s4-1 6 0 4 1 6 0" />
          </svg>
        </div>

        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
          Pondside party game
        </p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          Flock Together
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-base text-muted">
          Think like the flock. Match the most popular answer, dodge the Goose,
          and win with your friends.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            onClick={onHostGame}
            className="min-h-12 rounded-2xl border border-line bg-accent px-6 py-3 text-base font-bold text-ink shadow-sm transition hover:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
          >
            Host Game
          </button>
          <button
            type="button"
            onClick={onJoinGame}
            className="min-h-12 rounded-2xl border border-line bg-bar px-6 py-3 text-base font-bold text-surface transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
          >
            Join Game
          </button>
          <button
            type="button"
            onClick={() => setShowHowToPlay(true)}
            className="min-h-11 rounded-2xl px-6 py-2.5 text-sm font-semibold text-bar underline decoration-gold underline-offset-4 transition hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
          >
            How to Play
          </button>
        </div>
      </main>

      {showHowToPlay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-bar/60 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowHowToPlay(false)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="how-to-play-title"
            className="max-h-[85svh] w-full max-w-md overflow-y-auto rounded-3xl border border-line bg-surface p-6 text-left shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                  Quick rules
                </p>
                <h2
                  id="how-to-play-title"
                  className="mt-1 text-2xl font-extrabold text-ink"
                >
                  How to Play
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowHowToPlay(false)}
                autoFocus
                aria-label="Close How to Play"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-base text-muted transition hover:bg-highlight hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <ul className="mt-5 space-y-4 text-sm leading-relaxed text-muted">
              <li className="rounded-2xl border border-line bg-highlight/50 p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-success/15 text-success">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    >
                      <path d="M4 12l5 5L20 6" />
                    </svg>
                  </span>
                  Flock majority
                </h3>
                <p className="mt-2">
                  Everyone secretly answers each prompt. Match the flock&apos;s
                  most popular answer to earn +1 point. If the top answers tie,
                  every tied flock scores the point.
                </p>
              </li>

              <li className="rounded-2xl border border-line bg-highlight/50 p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-error/15 text-error">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    >
                      <path d="M12 9v4M12 17h.01" />
                      <path d="M10.3 3.9L2.5 18a1.7 1.7 0 001.5 2.5h16a1.7 1.7 0 001.5-2.5L13.7 3.9a1.7 1.7 0 00-3.4 0z" />
                    </svg>
                  </span>
                  The Goose penalty
                </h3>
                <p className="mt-2">
                  Be the lone odd-one-out and the Goose lands on you. While you
                  hold it, you can&apos;t claim victory — match the flock to
                  pass it on. Tied minority answers earn no Goose.
                </p>
              </li>

              <li className="rounded-2xl border border-line bg-highlight/50 p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold/20 text-gold">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    >
                      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                    </svg>
                  </span>
                  Tie-breaker color shift
                </h3>
                <p className="mt-2">
                  If the game ends in a tie for first place, every player enters
                  a sudden-death tie-breaker and the whole screen shifts color.
                  No points are awarded — the first contender in the largest
                  flock wins.
                </p>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}

export default MainMenu

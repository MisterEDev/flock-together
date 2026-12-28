export interface PlayerChipProps {
  name: string
  role?: 'host' | 'player'
  isCurrentPlayer?: boolean
  canKick?: boolean
  kickDisabled?: boolean
  onKick?: () => void
}

export function PlayerChip({
  name,
  role = 'player',
  isCurrentPlayer = false,
  canKick = false,
  kickDisabled = false,
  onKick,
}: PlayerChipProps) {
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  const showKick =
    canKick && role === 'player' && !isCurrentPlayer && typeof onKick === 'function'

  return (
    <div
      className={`flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-line px-3.5 py-2.5 shadow-sm ${
        role === 'host' ? 'bg-highlight' : 'bg-surface'
      }`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-sm font-extrabold ${
            role === 'host'
              ? 'bg-header text-surface'
              : isCurrentPlayer
                ? 'bg-accent text-ink'
                : 'bg-base text-ink'
          }`}
        >
          {role === 'host' ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M4 8l4 4 4-6 4 6 4-4v9a2 2 0 01-2 2H6a2 2 0 01-2-2V8z" />
            </svg>
          ) : (
            initial
          )}
        </span>

        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-ink">{name}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
            {role === 'host' && <span>Host</span>}
            {role === 'player' && !isCurrentPlayer && <span>Player</span>}
            {isCurrentPlayer && (
              <span className="rounded-full bg-accent/60 px-1.5 py-0.5 text-[10px] text-ink">
                You
              </span>
            )}
          </div>
        </div>
      </div>

      {showKick && (
        <button
          type="button"
          onClick={onKick}
          disabled={kickDisabled}
          aria-label={`Kick ${name}`}
          title={`Kick ${name}`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-muted transition hover:border-error hover:bg-error/10 hover:text-error focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M16 17l5-5-5-5" />
            <path d="M21 12H9" />
            <path d="M9 4H6a2 2 0 00-2 2v12a2 2 0 002 2h3" />
          </svg>
        </button>
      )}
    </div>
  )
}

export default PlayerChip

export interface RoomCodeBadgeProps {
  roomCode: string
  size?: 'sm' | 'lg'
  onCopy?: () => void
  copied?: boolean
}

export function RoomCodeBadge({
  roomCode,
  size = 'lg',
  onCopy,
  copied = false,
}: RoomCodeBadgeProps) {
  const isLarge = size === 'lg'

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-2xl border border-line bg-base/70 ${
        isLarge ? 'px-4 py-3' : 'px-3 py-2'
      }`}
    >
      <code
        className={`font-code font-extrabold tracking-[0.28em] text-ink ${
          isLarge ? 'text-2xl sm:text-3xl' : 'text-base'
        }`}
      >
        {roomCode}
      </code>

      {onCopy && (
        <button
          type="button"
          onClick={onCopy}
          aria-label={copied ? 'Room code copied' : 'Copy room code'}
          className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 py-1.5 text-xs font-bold text-ink transition hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
        >
          {copied ? (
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
          ) : (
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
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
            </svg>
          )}
          {copied ? 'Copied' : 'Copy'}
        </button>
      )}
    </div>
  )
}

export default RoomCodeBadge

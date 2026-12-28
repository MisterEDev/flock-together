export interface TimerBadgeProps {
  timeRemaining: number
  totalTime?: number
  label?: string
  tone?: 'default' | 'inverse'
  className?: string
}

export function TimerBadge({
  timeRemaining,
  totalTime = 60,
  label = 'Time left',
  tone = 'default',
  className = '',
}: TimerBadgeProps) {
  const safeRemaining = Math.max(0, Math.ceil(timeRemaining))
  const safeTotal = Math.max(1, totalTime)
  const minutes = Math.floor(safeRemaining / 60)
  const seconds = safeRemaining % 60
  const timeLabel = `${minutes}:${String(seconds).padStart(2, '0')}`
  const percent = Math.min(100, Math.max(0, (safeRemaining / safeTotal) * 100))
  const isLow = safeRemaining <= 10
  const isInverse = tone === 'inverse'

  return (
    <div
      className={`rounded-2xl border px-3.5 py-2.5 ${
        isInverse
          ? 'border-surface/30 bg-surface/10'
          : 'border-line bg-surface'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className={`text-xs font-bold uppercase tracking-wide ${
            isInverse ? 'text-surface/80' : 'text-muted'
          }`}
        >
          {label}
        </span>
        <span
          role="timer"
          aria-label={`${label}: ${timeLabel}`}
          className={`font-code text-lg font-extrabold tabular-nums ${
            isLow
              ? 'text-error'
              : isInverse
                ? 'text-surface'
                : 'text-ink'
          }`}
        >
          {timeLabel}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Time remaining"
        aria-valuemin={0}
        aria-valuemax={safeTotal}
        aria-valuenow={safeRemaining}
        className={`mt-2 h-2.5 w-full overflow-hidden rounded-full ${
          isInverse ? 'bg-surface/20' : 'bg-base/70'
        }`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-linear ${
            isLow ? 'bg-error' : isInverse ? 'bg-accent' : 'bg-header'
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}

export default TimerBadge

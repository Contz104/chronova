import { Sparkles } from 'lucide-react'
import { useCountdown } from '../hooks/useCountdown'
import { DEFAULT_THEME_COLOR } from '../types/countdown'
import { formatTargetDateTime, hexToRgba, padTimeUnit } from '../utils/time'

interface CountdownTimerProps {
  targetDate: string
  targetTime: string
  themeColor?: string
  size?: 'md' | 'lg'
  showStartedTimestamp?: boolean
}

export function CountdownTimer({
  targetDate,
  targetTime,
  themeColor = DEFAULT_THEME_COLOR,
  size = 'lg',
  showStartedTimestamp = true,
}: CountdownTimerProps) {
  const { days, hours, minutes, seconds, isExpired } = useCountdown(targetDate, targetTime)

  const accent = themeColor || DEFAULT_THEME_COLOR
  const accentGlow = hexToRgba(accent, 0.35)
  const accentBorder = hexToRgba(accent, 0.55)
  const accentBgTop = hexToRgba(accent, 0.24)
  const accentBgBottom = hexToRgba(accent, 0.06)

  if (isExpired) {
    return (
      <div
        className="glass-timer-shell relative overflow-hidden rounded-3xl px-6 py-10 text-center sm:px-10 sm:py-12"
        style={{
          borderColor: accentBorder,
          boxShadow: `0 25px 60px -20px rgba(0, 0, 0, 0.9), 0 0 55px -18px ${accentGlow}`,
        }}
        role="status"
        aria-live="polite"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background: `radial-gradient(circle at 50% 0%, ${hexToRgba(accent, 0.4)}, transparent 68%)`,
          }}
          aria-hidden="true"
        />
        <div className="relative flex flex-col items-center">
          <div
            className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border"
            style={{
              borderColor: accentBorder,
              backgroundColor: hexToRgba(accent, 0.18),
              boxShadow: `0 0 28px ${accentGlow}`,
            }}
          >
            <Sparkles className="h-7 w-7" style={{ color: accent }} />
          </div>
          <p
            className="text-2xl font-bold tracking-tight text-[#F5F3FA] sm:text-4xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Event Has Started!
          </p>
          <p className="mt-2.5 max-w-md text-sm text-[#A79BBF] sm:text-base">
            The countdown has reached zero — the moment you have been waiting for is here.
          </p>
          {showStartedTimestamp && (
            <span
              className="mt-5 inline-flex items-center rounded-full border px-4 py-1.5 text-xs font-medium text-[#F5F3FA]/90"
              style={{
                borderColor: hexToRgba(accent, 0.35),
                backgroundColor: hexToRgba(accent, 0.12),
              }}
            >
              Reached on {formatTargetDateTime(targetDate, targetTime)}
            </span>
          )}
        </div>
      </div>
    )
  }

  const units = [
    { label: 'Days', value: padTimeUnit(days), highlight: false },
    { label: 'Hours', value: padTimeUnit(hours), highlight: false },
    { label: 'Minutes', value: padTimeUnit(minutes), highlight: false },
    { label: 'Seconds', value: padTimeUnit(seconds), highlight: true },
  ]

  const numberTextClass =
    size === 'lg'
      ? 'text-4xl sm:text-6xl md:text-7xl'
      : 'text-3xl sm:text-4xl md:text-5xl'

  const blockPaddingClass =
    size === 'lg' ? 'px-3 py-6 sm:px-5 sm:py-8 md:py-10' : 'px-3 py-4 sm:px-4 sm:py-6'

  return (
    <div
      className="glass-timer-shell relative overflow-hidden rounded-3xl p-4 sm:p-6 md:p-8"
      style={{
        borderColor: hexToRgba(accent, 0.32),
        boxShadow: `0 30px 70px -20px rgba(0, 0, 0, 0.9), 0 0 65px -24px ${accentGlow}`,
      }}
      aria-label={`Time remaining: ${days} days, ${hours} hours, ${minutes} minutes, ${seconds} seconds`}
    >
      {/* Subtle top sheen line */}
      <div
        className="pointer-events-none absolute inset-x-10 top-0 h-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${hexToRgba(accent, 0.85)}, transparent)`,
        }}
        aria-hidden="true"
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 md:gap-6">
        {units.map((unit) => (
          <div
            key={unit.label}
            className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl transition-colors duration-300 ${blockPaddingClass} ${
              unit.highlight ? '' : 'glass-digit-block'
            }`}
            style={
              unit.highlight
                ? {
                    background: `linear-gradient(180deg, ${accentBgTop} 0%, ${accentBgBottom} 100%)`,
                    border: `1px solid ${accentBorder}`,
                    boxShadow: `0 0 32px -8px ${accentGlow}, inset 0 1px 0 0 rgba(245, 243, 250, 0.14)`,
                  }
                : undefined
            }
          >
            {/* Ambient radial glow on the seconds block */}
            {unit.highlight && (
              <div
                className="pointer-events-none absolute -top-10 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full blur-2xl"
                style={{ backgroundColor: hexToRgba(accent, 0.45) }}
                aria-hidden="true"
              />
            )}

            <span
              key={`${unit.label}-${unit.value}`}
              className={`animate-digit-tick relative font-bold tracking-tight tabular-nums ${numberTextClass}`}
              style={{
                fontFamily: 'var(--font-mono)',
                color: unit.highlight ? accent : '#F5F3FA',
                textShadow: unit.highlight
                  ? `0 0 24px ${hexToRgba(accent, 0.6)}`
                  : '0 2px 16px rgba(0, 0, 0, 0.5)',
              }}
            >
              {unit.value}
            </span>

            <span
              className="mt-2.5 text-[11px] font-semibold tracking-[0.22em] uppercase sm:mt-3 sm:text-xs"
              style={{
                color: unit.highlight ? '#F5F3FA' : '#A79BBF',
              }}
            >
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

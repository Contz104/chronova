import { Calendar, Eye, Pencil, Sparkles, Star, Trash2 } from 'lucide-react'
import { useCountdown } from '../hooks/useCountdown'
import type { CountdownEvent } from '../types/countdown'
import { formatTargetDateTime, hexToRgba, padTimeUnit } from '../utils/time'

interface EventCardProps {
  event: CountdownEvent
  isFeatured: boolean
  onView: (id: string) => void
  onEdit: (id: string) => void
  onDelete: (event: CountdownEvent) => void
  onFeature: (id: string) => void
}

export function EventCard({
  event,
  isFeatured,
  onView,
  onEdit,
  onDelete,
  onFeature,
}: EventCardProps) {
  const { days, hours, minutes, seconds, isExpired } = useCountdown(
    event.targetDate,
    event.targetTime,
  )

  const accent = event.themeColor

  return (
    <article
      className="glass-card group relative flex flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1"
      style={{
        borderColor: isFeatured ? hexToRgba(accent, 0.5) : hexToRgba(accent, 0.18),
        boxShadow: isFeatured
          ? `0 16px 38px -14px rgba(0, 0, 0, 0.85), 0 0 28px -12px ${hexToRgba(accent, 0.4)}`
          : undefined,
      }}
    >
      {/* Top Banner / Event Image */}
      <div
        className="relative h-36 w-full cursor-pointer overflow-hidden"
        onClick={() => onView(event.id)}
      >
        {event.imageUrl ? (
          <>
            <img
              src={event.imageUrl}
              alt={event.title}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E0918] via-[#0E0918]/35 to-transparent" />
          </>
        ) : (
          <div
            className="relative flex h-full w-full items-center justify-center overflow-hidden"
            style={{
              background: `radial-gradient(circle at 25% 20%, ${hexToRgba(accent, 0.36)} 0%, rgba(25, 11, 46, 0.9) 55%, rgba(11, 11, 11, 0.95) 100%)`,
            }}
          >
            <svg
              viewBox="0 0 200 120"
              fill="none"
              className="h-full w-full opacity-30 transition duration-500 group-hover:scale-110"
              aria-hidden="true"
            >
              <circle
                cx="100"
                cy="60"
                r="46"
                stroke={accent}
                strokeWidth="1"
                strokeDasharray="5 6"
              />
              <circle
                cx="100"
                cy="60"
                r="30"
                stroke="#F5F3FA"
                strokeOpacity="0.4"
                strokeWidth="0.75"
              />
            </svg>
          </div>
        )}

        {/* Featured Badge / Pin Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onFeature(event.id)
          }}
          title={isFeatured ? 'Featured on Homepage' : 'Set as Featured on Homepage'}
          aria-label={isFeatured ? 'Featured on Homepage' : 'Set as Featured on Homepage'}
          className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition ${
            isFeatured
              ? 'text-[#F5F3FA]'
              : 'border-white/15 bg-black/50 text-[#A79BBF] hover:border-white/35 hover:text-[#F5F3FA]'
          }`}
          style={
            isFeatured
              ? {
                  borderColor: hexToRgba(accent, 0.7),
                  backgroundColor: hexToRgba(accent, 0.3),
                }
              : undefined
          }
        >
          <Star
            className="h-3 w-3"
            style={{
              color: isFeatured ? accent : undefined,
              fill: isFeatured ? accent : 'none',
            }}
          />
          {isFeatured ? 'Featured' : 'Feature'}
        </button>

        {/* Accent Color Dot */}
        <div
          className="absolute bottom-3 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/55 px-2.5 py-1 text-[11px] text-[#DDD6FE] backdrop-blur-md"
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
          />
          <span>{isExpired ? 'Started' : 'Live'}</span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <button
          type="button"
          onClick={() => onView(event.id)}
          className="text-left focus:outline-none"
        >
          <h3
            className="line-clamp-1 text-lg font-semibold text-[#F5F3FA] transition group-hover:text-[#DDD6FE]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {event.title}
          </h3>
        </button>

        {event.description ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#A79BBF]">
            {event.description}
          </p>
        ) : (
          <p className="mt-1.5 text-xs italic text-[#A79BBF]/55">
            No event description provided.
          </p>
        )}

        <div className="mt-3.5 flex items-center gap-1.5 text-xs text-[#A79BBF]">
          <Calendar className="h-3.5 w-3.5 flex-shrink-0" style={{ color: accent }} />
          <span className="truncate">
            {formatTargetDateTime(event.targetDate, event.targetTime)}
          </span>
        </div>

        {/* Mini Live Countdown Strip */}
        <div className="mt-4">
          {isExpired ? (
            <div
              className="flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-semibold text-[#F5F3FA]"
              style={{
                borderColor: hexToRgba(accent, 0.45),
                backgroundColor: hexToRgba(accent, 0.14),
              }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: accent }} />
              Event Has Started!
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-white/8 bg-[#0B0B0B]/70 p-2.5 text-center">
              {[
                { label: 'D', val: padTimeUnit(days), hl: false },
                { label: 'H', val: padTimeUnit(hours), hl: false },
                { label: 'M', val: padTimeUnit(minutes), hl: false },
                { label: 'S', val: padTimeUnit(seconds), hl: true },
              ].map((u) => (
                <div
                  key={u.label}
                  className="rounded-lg py-1"
                  style={
                    u.hl
                      ? { backgroundColor: hexToRgba(accent, 0.16) }
                      : { backgroundColor: 'rgba(255,255,255,0.03)' }
                  }
                >
                  <div
                    className="text-sm font-bold tabular-nums sm:text-base"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      color: u.hl ? accent : '#F5F3FA',
                    }}
                  >
                    {u.val}
                  </div>
                  <div className="text-[10px] font-medium tracking-wider uppercase text-[#A79BBF]">
                    {u.label}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions Footer */}
        <div className="mt-5 flex items-center gap-2 border-t border-white/8 pt-4">
          <button
            type="button"
            onClick={() => onView(event.id)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#8B5CF6]/30 bg-[#30105E]/55 px-3 py-2 text-xs font-semibold text-[#F5F3FA] transition hover:border-[#8B5CF6]/70 hover:bg-[#30105E]"
          >
            <Eye className="h-3.5 w-3.5 text-[#C4B5FD]" />
            View
          </button>
          <button
            type="button"
            onClick={() => onEdit(event.id)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-[#DDD6FE] transition hover:border-white/25 hover:bg-white/10"
            aria-label={`Edit ${event.title}`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(event)}
            className="inline-flex items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 p-2 text-rose-300 transition hover:border-rose-500/50 hover:bg-rose-500/20 hover:text-rose-200"
            aria-label={`Delete ${event.title}`}
            title="Delete event"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  )
}

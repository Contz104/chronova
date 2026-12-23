import {
  Calendar,
  Eye,
  Globe,
  Pencil,
  Plus,
  Sparkles,
  Wand2,
} from 'lucide-react'
import type { CountdownEvent } from '../types/countdown'
import {
  formatTargetDateTime,
  getLocalTimezoneName,
  hexToRgba,
} from '../utils/time'
import { CountdownTimer } from './CountdownTimer'

interface FeaturedCountdownSectionProps {
  events: CountdownEvent[]
  featuredEvent: CountdownEvent | null
  onSelectFeatured: (id: string) => void
  onViewDetails: (id: string) => void
  onEditEvent: (id: string) => void
  onCreateClick: () => void
  onCreateSample: () => void
}

export function FeaturedCountdownSection({
  events,
  featuredEvent,
  onSelectFeatured,
  onViewDetails,
  onEditEvent,
  onCreateClick,
  onCreateSample,
}: FeaturedCountdownSectionProps) {
  const timezone = getLocalTimezoneName()

  if (!featuredEvent) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="glass-timer-shell relative overflow-hidden rounded-3xl px-6 py-12 text-center sm:px-12 sm:py-16">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#8B5CF6]/70 to-transparent"
            aria-hidden="true"
          />

          {/* Translucent Empty Timer Preview */}
          <div
            className="mx-auto mb-8 grid max-w-xl grid-cols-4 gap-2.5 opacity-45 sm:gap-4"
            aria-hidden="true"
          >
            {['Days', 'Hours', 'Minutes', 'Seconds'].map((label, idx) => (
              <div
                key={label}
                className={`rounded-2xl border px-2 py-4 sm:py-5 ${
                  idx === 3
                    ? 'border-[#8B5CF6]/45 bg-[#8B5CF6]/10'
                    : 'border-white/10 bg-[#190B2E]/50'
                }`}
              >
                <div
                  className={`text-2xl font-bold tabular-nums sm:text-3xl ${
                    idx === 3 ? 'text-[#8B5CF6]' : 'text-[#F5F3FA]'
                  }`}
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  00
                </div>
                <div className="mt-1 text-[10px] tracking-[0.2em] uppercase text-[#A79BBF]">
                  {label}
                </div>
              </div>
            ))}
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/30 bg-[#30105E]/40 px-3.5 py-1 text-xs font-medium text-[#DDD6FE]">
            <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
            No Active Countdown Yet
          </div>

          <h2
            className="mt-4 text-2xl font-bold text-[#F5F3FA] sm:text-3xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Begin Your First Countdown
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#A79BBF] sm:text-base">
            Track launches, celebrations, trips, or celestial milestones with real-time
            precision. Every event is saved automatically in your browser.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onCreateClick}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#30105E] via-[#6D28D9] to-[#8B5CF6] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(139,92,246,0.45)] transition hover:brightness-110 sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Create Countdown
            </button>
            <button
              type="button"
              onClick={onCreateSample}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#8B5CF6]/30 bg-white/5 px-5 py-3.5 text-sm font-medium text-[#DDD6FE] transition hover:border-[#8B5CF6]/60 hover:bg-[#30105E]/40 sm:w-auto"
            >
              <Wand2 className="h-4 w-4 text-[#8B5CF6]" />
              Try Sample Countdown
            </button>
          </div>
        </div>
      </section>
    )
  }

  const accent = featuredEvent.themeColor

  return (
    <section
      id="featured-countdown"
      className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"
    >
      {/* Section Header + Switcher */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] uppercase"
            style={{ color: accent }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: accent,
                boxShadow: `0 0 12px ${accent}`,
              }}
            />
            Featured Live Countdown
          </span>
          <h2
            className="mt-1.5 text-2xl font-bold text-[#F5F3FA] sm:text-3xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {featuredEvent.title}
          </h2>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(featuredEvent.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#8B5CF6]/30 bg-[#190B2E]/75 px-3.5 py-2 text-xs font-medium text-[#F5F3FA] transition hover:border-[#8B5CF6]/70 hover:bg-[#30105E]/70"
          >
            <Eye className="h-3.5 w-3.5 text-[#8B5CF6]" />
            View Details
          </button>
          <button
            type="button"
            onClick={() => onEditEvent(featuredEvent.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#A79BBF] transition hover:border-white/25 hover:text-[#F5F3FA]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
        </div>
      </div>

      {/* Featured Event Banner / Metadata Strip */}
      <div
        className="glass-panel mb-5 overflow-hidden rounded-2xl p-4 sm:p-5"
        style={{ borderColor: hexToRgba(accent, 0.25) }}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {featuredEvent.imageUrl && (
            <button
              type="button"
              onClick={() => onViewDetails(featuredEvent.id)}
              className="group relative h-28 w-full flex-shrink-0 overflow-hidden rounded-xl border border-white/10 sm:h-22 sm:w-36"
            >
              <img
                src={featuredEvent.imageUrl}
                alt={featuredEvent.title}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            </button>
          )}
          <div className="min-w-0 flex-1">
            {featuredEvent.description && (
              <p className="line-clamp-2 text-sm leading-relaxed text-[#A79BBF]">
                {featuredEvent.description}
              </p>
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#DDD6FE]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" style={{ color: accent }} />
                {formatTargetDateTime(featuredEvent.targetDate, featuredEvent.targetTime)}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#A79BBF]">
                <Globe className="h-3.5 w-3.5" />
                {timezone}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live 4-Block Countdown Timer */}
      <CountdownTimer
        targetDate={featuredEvent.targetDate}
        targetTime={featuredEvent.targetTime}
        themeColor={featuredEvent.themeColor}
        size="lg"
      />

      {/* Quick Featured Event Switcher if multiple events exist */}
      {events.length > 1 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium text-[#A79BBF]">
            Switch featured:
          </span>
          {events.slice(0, 6).map((ev) => {
            const active = ev.id === featuredEvent.id
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => onSelectFeatured(ev.id)}
                className={`inline-flex max-w-[200px] items-center gap-2 truncate rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'text-[#F5F3FA]'
                    : 'border-white/10 bg-white/[0.03] text-[#A79BBF] hover:border-white/25 hover:text-[#F5F3FA]'
                }`}
                style={
                  active
                    ? {
                        borderColor: hexToRgba(ev.themeColor, 0.7),
                        backgroundColor: hexToRgba(ev.themeColor, 0.18),
                      }
                    : undefined
                }
              >
                <span
                  className="h-2 w-2 flex-shrink-0 rounded-full"
                  style={{ backgroundColor: ev.themeColor }}
                />
                <span className="truncate">{ev.title}</span>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}

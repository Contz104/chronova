import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Globe,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import type { CountdownEvent } from '../types/countdown'
import {
  formatTargetDateLong,
  getLocalTimezoneName,
  hexToRgba,
} from '../utils/time'
import { CountdownTimer } from './CountdownTimer'

interface EventDetailsProps {
  event: CountdownEvent
  isFeatured: boolean
  onBack: () => void
  onEdit: (id: string) => void
  onDelete: (event: CountdownEvent) => void
  onFeature: (id: string) => void
  onCopied: () => void
}

export function EventDetails({
  event,
  isFeatured,
  onBack,
  onEdit,
  onDelete,
  onFeature,
  onCopied,
}: EventDetailsProps) {
  const [copied, setCopied] = useState(false)
  const accent = event.themeColor
  const timezone = getLocalTimezoneName()

  const handleCopySummary = async () => {
    const summary = `${event.title} — ${formatTargetDateLong(event.targetDate, event.targetTime)} (${timezone})${
      event.description ? `\n${event.description}` : ''
    }\nTracked on CHRONOVA`

    try {
      await navigator.clipboard.writeText(summary)
      setCopied(true)
      onCopied()
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Action Bar */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#A79BBF] transition hover:border-[#8B5CF6]/45 hover:text-[#F5F3FA]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Countdowns
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onFeature(event.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
              isFeatured
                ? 'text-[#F5F3FA]'
                : 'border-white/12 bg-white/5 text-[#DDD6FE] hover:border-[#8B5CF6]/50 hover:bg-[#30105E]/40'
            }`}
            style={
              isFeatured
                ? {
                    borderColor: hexToRgba(accent, 0.65),
                    backgroundColor: hexToRgba(accent, 0.2),
                  }
                : undefined
            }
          >
            <Star
              className="h-3.5 w-3.5"
              style={{
                color: accent,
                fill: isFeatured ? accent : 'none',
              }}
            />
            {isFeatured ? 'Featured on Home' : 'Set as Featured'}
          </button>

          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#DDD6FE] transition hover:border-white/25 hover:bg-white/10"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Info
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onEdit(event.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#8B5CF6]/35 bg-[#30105E]/55 px-3.5 py-2 text-xs font-semibold text-[#F5F3FA] transition hover:border-[#8B5CF6]/75 hover:bg-[#30105E]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>

          <button
            type="button"
            onClick={() => onDelete(event)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 transition hover:border-rose-500/60 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Event Header Card */}
      <div
        className="glass-panel relative overflow-hidden rounded-3xl"
        style={{
          borderColor: hexToRgba(accent, 0.35),
          boxShadow: `0 25px 60px -20px rgba(0, 0, 0, 0.85), 0 0 55px -24px ${hexToRgba(accent, 0.35)}`,
        }}
      >
        {/* Optional Event Image Hero */}
        {event.imageUrl ? (
          <div className="relative h-60 w-full overflow-hidden sm:h-80">
            <img
              src={event.imageUrl}
              alt={event.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0817] via-[#0D0817]/40 to-transparent" />
          </div>
        ) : (
          <div
            className="h-2 w-full"
            style={{
              background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
            }}
          />
        )}

        <div className="p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium text-[#F5F3FA]"
              style={{
                borderColor: hexToRgba(accent, 0.45),
                backgroundColor: hexToRgba(accent, 0.16),
              }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
              />
              CHRONOVA Event
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[#A79BBF]">
              <Globe className="h-3.5 w-3.5" />
              {timezone}
            </span>
          </div>

          <h1
            className="mt-4 text-3xl font-bold tracking-tight text-[#F5F3FA] sm:text-4xl md:text-5xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {event.title}
          </h1>

          <div className="mt-4 flex items-center gap-2 text-sm text-[#DDD6FE] sm:text-base">
            <Calendar className="h-4.5 w-4.5 flex-shrink-0" style={{ color: accent }} />
            <span>{formatTargetDateLong(event.targetDate, event.targetTime)}</span>
          </div>

          {/* Dedicated Live Countdown Timer */}
          <div className="mt-8">
            <CountdownTimer
              targetDate={event.targetDate}
              targetTime={event.targetTime}
              themeColor={event.themeColor}
              size="lg"
            />
          </div>

          {/* Event Description */}
          <div className="mt-8 rounded-2xl border border-white/10 bg-[#0B0B0B]/60 p-5 sm:p-6">
            <h2
              className="text-xs font-semibold tracking-[0.2em] uppercase text-[#A79BBF]"
            >
              About This Event
            </h2>
            {event.description ? (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#F5F3FA]/90 sm:text-base">
                {event.description}
              </p>
            ) : (
              <p className="mt-3 text-sm italic text-[#A79BBF]/70">
                No additional description has been added for this event yet. Click Edit to
                add notes or details.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

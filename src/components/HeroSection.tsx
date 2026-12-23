import { ArrowRight, CalendarClock, Sparkles } from 'lucide-react'

interface HeroSectionProps {
  eventCount: number
  onCreateClick: () => void
  onExploreClick: () => void
}

export function HeroSection({
  eventCount,
  onCreateClick,
  onExploreClick,
}: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden border-b border-[#8B5CF6]/15 pt-14 pb-16 sm:pt-20 sm:pb-22 lg:pt-24 lg:pb-26">
      {/* Dark Purple Fantasy Gradient Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(ellipse 80% 70% at 50% 0%, rgba(48, 16, 94, 0.78) 0%, rgba(25, 11, 46, 0.45) 45%, rgba(11, 11, 11, 0) 80%)',
        }}
        aria-hidden="true"
      />

      {/* Subtle Mystical Astrolabe Rings */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 opacity-20 sm:h-[680px] sm:w-[680px]"
        aria-hidden="true"
      >
        <svg viewBox="0 0 600 600" fill="none" className="animate-orbit-slow h-full w-full">
          <circle
            cx="300"
            cy="300"
            r="260"
            stroke="#8B5CF6"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
          <circle
            cx="300"
            cy="300"
            r="210"
            stroke="#C4B5FD"
            strokeWidth="0.75"
            strokeOpacity="0.6"
            strokeDasharray="80 30 12 30"
          />
          <circle cx="300" cy="40" r="3.5" fill="#8B5CF6" />
          <circle cx="560" cy="300" r="2.5" fill="#DDD6FE" />
          <circle cx="300" cy="560" r="3" fill="#8B5CF6" />
        </svg>
      </div>

      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        {/* Eyebrow Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/35 bg-[#190B2E]/80 px-4 py-1.5 text-xs font-medium tracking-[0.18em] uppercase text-[#DDD6FE] shadow-[0_0_24px_rgba(139,92,246,0.25)] backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
          <span>CHRONOVA · Real-Time Event Countdowns</span>
        </div>

        {/* Hero Heading */}
        <h1
          className="mt-7 text-4xl font-bold tracking-tight text-[#F5F3FA] sm:text-5xl md:text-6xl lg:text-7xl"
          style={{ fontFamily: 'var(--font-display)', lineHeight: 1.08 }}
        >
          Every Second{' '}
          <span className="bg-gradient-to-r from-[#F5F3FA] via-[#C4B5FD] to-[#8B5CF6] bg-clip-text text-transparent">
            Brings You Closer.
          </span>
        </h1>

        {/* Hero Subtitle */}
        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#A79BBF] sm:text-lg md:text-xl">
          Create your own countdown and make every moment worth waiting for.
        </p>

        {/* CTA Buttons */}
        <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <button
            type="button"
            onClick={onCreateClick}
            className="group inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#30105E] via-[#6D28D9] to-[#8B5CF6] px-7 py-4 text-base font-semibold text-[#F5F3FA] shadow-[0_0_32px_rgba(139,92,246,0.45)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_44px_rgba(139,92,246,0.65)] sm:w-auto"
          >
            Create Countdown
            <ArrowRight className="h-4.5 w-4.5 transition-transform duration-200 group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={onExploreClick}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#8B5CF6]/30 bg-[#190B2E]/65 px-6 py-4 text-base font-medium text-[#F5F3FA] backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-[#8B5CF6]/65 hover:bg-[#30105E]/55 sm:w-auto"
          >
            <CalendarClock className="h-4.5 w-4.5 text-[#8B5CF6]" />
            {eventCount > 0 ? `My Countdowns (${eventCount})` : 'Explore Countdowns'}
          </button>
        </div>
      </div>
    </section>
  )
}

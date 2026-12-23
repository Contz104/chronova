import type { AppView } from '../types/countdown'
import { Logo } from './Logo'

interface FooterProps {
  onNavigate: (view: AppView) => void
}

const CURRENT_YEAR = new Date().getFullYear()

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-20 border-t border-[#8B5CF6]/15 bg-[#0B0B0B]/80 backdrop-blur-lg">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-md">
            <Logo size="md" />
            <p className="mt-3 text-sm leading-relaxed text-[#A79BBF]">
              Chronova is a modern live countdown platform designed to help you track
              important upcoming events and memorable moments — with timeless precision.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-[#A79BBF] transition hover:text-[#F5F3FA]"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="text-[#A79BBF] transition hover:text-[#F5F3FA]"
            >
              My Countdowns
            </button>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="text-[#A79BBF] transition hover:text-[#F5F3FA]"
            >
              Create Countdown
            </button>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/5 pt-6 text-xs text-[#A79BBF]/80 sm:flex-row sm:items-center">
          <p>&copy; {CURRENT_YEAR} CHRONOVA. All rights reserved.</p>
          <p className="tracking-wide text-[#A79BBF]/70">
            Every Second Brings You Closer.
          </p>
        </div>
      </div>
    </footer>
  )
}

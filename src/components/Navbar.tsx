import { CalendarClock, Home, Menu, Plus, X } from 'lucide-react'
import { useState } from 'react'
import type { AppView } from '../types/countdown'
import { Logo } from './Logo'

interface NavbarProps {
  activeView: AppView
  eventCount: number
  onNavigate: (view: AppView) => void
}

export function Navbar({ activeView, eventCount, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleNav = (view: AppView) => {
    setMobileOpen(false)
    onNavigate(view)
  }

  const isHomeActive = activeView === 'home'
  const isEventsActive = activeView === 'events' || activeView === 'details'
  const isCreateActive = activeView === 'create' || activeView === 'edit'

  return (
    <header className="sticky top-0 z-40 border-b border-[#8B5CF6]/15 bg-[#0B0B0B]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="group rounded-xl py-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          aria-label="Chronova Home"
        >
          <Logo size="md" className="transition-transform duration-200 group-hover:scale-[1.02]" />
        </button>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-2 md:flex" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
              isHomeActive
                ? 'bg-[#30105E]/70 text-[#F5F3FA] shadow-[inset_0_0_0_1px_rgba(139,92,246,0.4)]'
                : 'text-[#A79BBF] hover:bg-white/5 hover:text-[#F5F3FA]'
            }`}
          >
            <Home className="h-4 w-4" />
            Home
          </button>

          <button
            type="button"
            onClick={() => handleNav('events')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
              isEventsActive
                ? 'bg-[#30105E]/70 text-[#F5F3FA] shadow-[inset_0_0_0_1px_rgba(139,92,246,0.4)]'
                : 'text-[#A79BBF] hover:bg-white/5 hover:text-[#F5F3FA]'
            }`}
          >
            <CalendarClock className="h-4 w-4" />
            My Countdowns
            {eventCount > 0 && (
              <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#8B5CF6]/25 px-1.5 text-xs font-semibold text-[#DDD6FE]">
                {eventCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNav('create')}
            className={`ml-2 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              isCreateActive
                ? 'bg-[#8B5CF6] text-white shadow-[0_0_24px_rgba(139,92,246,0.55)]'
                : 'bg-gradient-to-r from-[#30105E] via-[#6D28D9] to-[#8B5CF6] text-[#F5F3FA] shadow-[0_0_20px_rgba(139,92,246,0.35)] hover:brightness-110'
            }`}
          >
            <Plus className="h-4 w-4" />
            Create Countdown
          </button>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#8B5CF6]/25 bg-[#190B2E]/70 text-[#F5F3FA] transition hover:border-[#8B5CF6]/60 md:hidden"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="animate-page-enter border-t border-[#8B5CF6]/15 bg-[#0F081B]/95 px-4 py-4 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                isHomeActive
                  ? 'bg-[#30105E]/75 text-[#F5F3FA] border border-[#8B5CF6]/40'
                  : 'text-[#A79BBF] hover:bg-white/5 hover:text-[#F5F3FA]'
              }`}
            >
              <Home className="h-4 w-4 text-[#8B5CF6]" />
              Home
            </button>

            <button
              type="button"
              onClick={() => handleNav('events')}
              className={`flex items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                isEventsActive
                  ? 'bg-[#30105E]/75 text-[#F5F3FA] border border-[#8B5CF6]/40'
                  : 'text-[#A79BBF] hover:bg-white/5 hover:text-[#F5F3FA]'
              }`}
            >
              <span className="flex items-center gap-3">
                <CalendarClock className="h-4 w-4 text-[#8B5CF6]" />
                My Countdowns
              </span>
              {eventCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#8B5CF6]/25 px-2 text-xs font-semibold text-[#DDD6FE]">
                  {eventCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav('create')}
              className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#30105E] via-[#6D28D9] to-[#8B5CF6] px-4 py-3 text-sm font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.35)]"
            >
              <Plus className="h-4 w-4" />
              Create Countdown
            </button>
          </nav>
        </div>
      )}
    </header>
  )
}

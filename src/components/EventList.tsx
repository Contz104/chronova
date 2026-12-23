import { ArrowUpDown, CalendarPlus, Search, Sparkles, Wand2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSyncedNow } from '../hooks/useCountdown'
import type { CountdownEvent } from '../types/countdown'
import { parseLocalTargetTimestamp } from '../utils/time'
import { EventCard } from './EventCard'

type FilterMode = 'all' | 'upcoming' | 'started'
type SortMode = 'soonest' | 'newest'

interface EventListProps {
  events: CountdownEvent[]
  featuredId: string | null
  title?: string
  subtitle?: string
  showControls?: boolean
  onView: (id: string) => void
  onEdit: (id: string) => void
  onDelete: (event: CountdownEvent) => void
  onFeature: (id: string) => void
  onCreateClick: () => void
  onCreateSample?: () => void
}

export function EventList({
  events,
  featuredId,
  title = 'My Events',
  subtitle = 'Manage all your saved countdowns in one place.',
  showControls = true,
  onView,
  onEdit,
  onDelete,
  onFeature,
  onCreateClick,
  onCreateSample,
}: EventListProps) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterMode>('all')
  const [sort, setSort] = useState<SortMode>('soonest')
  const nowMs = useSyncedNow()

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase()

    const list = events.filter((ev) => {
      const targetMs = parseLocalTargetTimestamp(ev.targetDate, ev.targetTime)
      const expired = Number.isNaN(targetMs) || targetMs <= nowMs

      if (filter === 'upcoming' && expired) return false
      if (filter === 'started' && !expired) return false

      if (query) {
        const matchTitle = ev.title.toLowerCase().includes(query)
        const matchDesc = ev.description.toLowerCase().includes(query)
        if (!matchTitle && !matchDesc) return false
      }

      return true
    })

    return [...list].sort((a, b) => {
      if (sort === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      }
      const aTime = parseLocalTargetTimestamp(a.targetDate, a.targetTime)
      const bTime = parseLocalTargetTimestamp(b.targetDate, b.targetTime)
      const aUpcoming = aTime > nowMs
      const bUpcoming = bTime > nowMs
      if (aUpcoming && !bUpcoming) return -1
      if (!aUpcoming && bUpcoming) return 1
      return aTime - bTime
    })
  }, [events, search, filter, sort, nowMs])

  return (
    <section id="my-events" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2
            className="text-2xl font-bold tracking-tight text-[#F5F3FA] sm:text-3xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {title}
          </h2>
          <p className="mt-1.5 text-sm text-[#A79BBF]">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onCreateClick}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-gradient-to-r from-[#30105E] via-[#6D28D9] to-[#8B5CF6] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.35)] transition hover:brightness-110 sm:self-auto"
        >
          <CalendarPlus className="h-4 w-4" />
          New Countdown
        </button>
      </div>

      {/* Filter & Search Bar */}
      {showControls && events.length > 0 && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#8B5CF6]/15 bg-[#190B2E]/45 p-3 backdrop-blur-md md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A79BBF]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search countdowns..."
              aria-label="Search countdowns"
              className="w-full rounded-xl border border-white/10 bg-[#0B0B0B]/70 py-2 pr-4 pl-10 text-sm text-[#F5F3FA] placeholder-[#A79BBF]/60 outline-none transition focus:border-[#8B5CF6]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/10 bg-[#0B0B0B]/70 p-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'upcoming', label: 'Upcoming' },
                  { id: 'started', label: 'Started' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    filter === tab.id
                      ? 'bg-[#30105E] text-[#F5F3FA] shadow-[inset_0_0_0_1px_rgba(139,92,246,0.45)]'
                      : 'text-[#A79BBF] hover:text-[#F5F3FA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSort((s) => (s === 'soonest' ? 'newest' : 'soonest'))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0B0B]/70 px-3 py-2 text-xs font-medium text-[#DDD6FE] transition hover:border-[#8B5CF6]/45"
              title="Toggle sort order"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-[#8B5CF6]" />
              {sort === 'soonest' ? 'Sort: Soonest' : 'Sort: Newest'}
            </button>
          </div>
        </div>
      )}

      {/* Empty State or Cards Grid */}
      {events.length === 0 ? (
        <div className="glass-card mt-8 flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#8B5CF6]/35 bg-[#30105E]/50 text-[#8B5CF6] shadow-[0_0_25px_rgba(139,92,246,0.3)]">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3
            className="mt-5 text-xl font-semibold text-[#F5F3FA]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            No Countdowns Saved Yet
          </h3>
          <p className="mt-2 max-w-md text-sm text-[#A79BBF]">
            Create your first event to start watching the seconds tick down in real time.
            Your events stay saved even after refreshing the page.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onCreateClick}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#30105E] via-[#6D28D9] to-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.4)] transition hover:brightness-110"
            >
              <CalendarPlus className="h-4 w-4" />
              Create Countdown
            </button>
            {onCreateSample && (
              <button
                type="button"
                onClick={onCreateSample}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#8B5CF6]/30 bg-white/5 px-5 py-2.5 text-sm font-medium text-[#DDD6FE] transition hover:border-[#8B5CF6]/60 hover:bg-[#30105E]/40"
              >
                <Wand2 className="h-4 w-4 text-[#8B5CF6]" />
                Load Sample Event
              </button>
            )}
          </div>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="glass-card mt-8 rounded-2xl px-6 py-12 text-center">
          <p className="text-base font-medium text-[#F5F3FA]">
            No countdowns match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setFilter('all')
            }}
            className="mt-4 rounded-xl border border-[#8B5CF6]/35 bg-[#30105E]/50 px-4 py-2 text-xs font-semibold text-[#F5F3FA] transition hover:bg-[#30105E]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((ev) => (
            <EventCard
              key={ev.id}
              event={ev}
              isFeatured={ev.id === featuredId}
              onView={onView}
              onEdit={onEdit}
              onDelete={onDelete}
              onFeature={onFeature}
            />
          ))}
        </div>
      )}
    </section>
  )
}

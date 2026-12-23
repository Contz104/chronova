import { useCallback, useEffect, useMemo, useState } from 'react'
import { BackgroundEffects } from './components/BackgroundEffects'
import { ConfirmDialog } from './components/ConfirmDialog'
import { CreateEventForm } from './components/CreateEventForm'
import { EventDetails } from './components/EventDetails'
import { EventList } from './components/EventList'
import { FeaturedCountdownSection } from './components/FeaturedCountdownSection'
import { Footer } from './components/Footer'
import { HeroSection } from './components/HeroSection'
import { LoadingScreen } from './components/LoadingScreen'
import { Navbar } from './components/Navbar'
import { ToastContainer } from './components/ToastContainer'
import { useEvents } from './hooks/useEvents'
import type {
  AppView,
  CountdownEvent,
  CountdownEventInput,
  ToastMessage,
} from './types/countdown'

function parseHashRoute(): { view: AppView; eventId: string | null } {
  const hash = window.location.hash.replace(/^#\/?/, '')
  if (!hash || hash === 'home') return { view: 'home', eventId: null }
  if (hash === 'events') return { view: 'events', eventId: null }
  if (hash === 'create') return { view: 'create', eventId: null }
  if (hash.startsWith('event/')) {
    return { view: 'details', eventId: decodeURIComponent(hash.slice(6)) }
  }
  if (hash.startsWith('edit/')) {
    return { view: 'edit', eventId: decodeURIComponent(hash.slice(5)) }
  }
  return { view: 'home', eventId: null }
}

function buildHash(view: AppView, eventId?: string | null): string {
  switch (view) {
    case 'events':
      return '#/events'
    case 'create':
      return '#/create'
    case 'details':
      return eventId ? `#/event/${encodeURIComponent(eventId)}` : '#/events'
    case 'edit':
      return eventId ? `#/edit/${encodeURIComponent(eventId)}` : '#/create'
    case 'home':
    default:
      return '#/home'
  }
}

export function App() {
  const {
    events,
    featuredEvent,
    featuredId,
    addEvent,
    updateEvent,
    deleteEvent,
    setFeaturedEvent,
    createSampleEvent,
  } = useEvents()

  const initialRoute = useMemo(() => parseHashRoute(), [])
  const [view, setView] = useState<AppView>(initialRoute.view)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    initialRoute.eventId,
  )
  const [previousView, setPreviousView] = useState<AppView>('home')
  const [eventToDelete, setEventToDelete] = useState<CountdownEvent | null>(null)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => [...prev, { id, type, title, description }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 4200)
    },
    [],
  )

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const navigate = useCallback(
    (nextView: AppView, eventId: string | null = null) => {
      setPreviousView(view)
      setView(nextView)
      setSelectedEventId(eventId)
      const targetHash = buildHash(nextView, eventId)
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash)
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [view],
  )

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseHashRoute()
      setView(parsed.view)
      setSelectedEventId(parsed.eventId)
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const selectedEvent = useMemo(
    () => (selectedEventId ? events.find((e) => e.id === selectedEventId) ?? null : null),
    [events, selectedEventId],
  )

  const handleCreateSubmit = (input: CountdownEventInput) => {
    const result = addEvent(input)
    if (!result.ok || !result.event) {
      pushToast('error', 'Could not save countdown', result.error)
      return
    }
    pushToast(
      'success',
      'Countdown Created',
      `"${result.event.title}" is now live and saved to your browser.`,
    )
    navigate('details', result.event.id)
  }

  const handleEditSubmit = (input: CountdownEventInput) => {
    if (!selectedEvent) return
    const result = updateEvent(selectedEvent.id, input)
    if (!result.ok || !result.event) {
      pushToast('error', 'Could not update countdown', result.error)
      return
    }
    pushToast(
      'success',
      'Countdown Updated',
      `Changes to "${result.event.title}" have been saved.`,
    )
    navigate('details', result.event.id)
  }

  const handleConfirmDelete = () => {
    if (!eventToDelete) return
    const title = eventToDelete.title
    const deletedId = eventToDelete.id
    const ok = deleteEvent(deletedId)
    setEventToDelete(null)

    if (!ok) {
      pushToast('error', 'Delete Failed', 'Unable to update browser storage.')
      return
    }

    pushToast('success', 'Countdown Deleted', `"${title}" has been removed.`)

    if ((view === 'details' || view === 'edit') && selectedEventId === deletedId) {
      navigate('events')
    }
  }

  const handleFeatureEvent = (id: string) => {
    const target = events.find((e) => e.id === id)
    if (!target) return
    setFeaturedEvent(id)
    pushToast(
      'info',
      'Featured Countdown Updated',
      `"${target.title}" is now pinned to the homepage spotlight.`,
    )
  }

  const handleCreateSample = () => {
    const result = createSampleEvent()
    if (!result.ok || !result.event) {
      pushToast('error', 'Could not create sample event', result.error)
      return
    }
    pushToast(
      'success',
      'Sample Countdown Added',
      `"${result.event.title}" is now live! Feel free to edit or replace it.`,
    )
  }

  const handleExploreFromHero = () => {
    if (events.length > 0) {
      const el = document.getElementById('featured-countdown')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    navigate('events')
  }

  // Fallback gracefully if user visits a deleted event URL
  const activeView: AppView =
    (view === 'details' || view === 'edit') && !selectedEvent ? 'events' : view

  const pageTransitionKey = `${activeView}-${selectedEventId ?? 'root'}`

  return (
    <div className="relative flex min-h-screen flex-col text-[#F5F3FA]">
      <LoadingScreen />
      <BackgroundEffects />

      <Navbar
        activeView={activeView}
        eventCount={events.length}
        onNavigate={(next) => navigate(next)}
      />

      <main key={pageTransitionKey} className="animate-page-enter flex-1">
        {activeView === 'home' && (
          <>
            <HeroSection
              eventCount={events.length}
              onCreateClick={() => navigate('create')}
              onExploreClick={handleExploreFromHero}
            />

            <FeaturedCountdownSection
              events={events}
              featuredEvent={featuredEvent}
              onSelectFeatured={handleFeatureEvent}
              onViewDetails={(id) => navigate('details', id)}
              onEditEvent={(id) => navigate('edit', id)}
              onCreateClick={() => navigate('create')}
              onCreateSample={handleCreateSample}
            />

            <EventList
              events={events}
              featuredId={featuredId}
              title="My Events"
              subtitle="All your active and completed countdowns, synced automatically to your browser."
              onView={(id) => navigate('details', id)}
              onEdit={(id) => navigate('edit', id)}
              onDelete={(ev) => setEventToDelete(ev)}
              onFeature={handleFeatureEvent}
              onCreateClick={() => navigate('create')}
              onCreateSample={handleCreateSample}
            />
          </>
        )}

        {activeView === 'events' && (
          <EventList
            events={events}
            featuredId={featuredId}
            title="My Countdowns"
            subtitle="View, edit, pin, or manage all your saved countdown events."
            onView={(id) => navigate('details', id)}
            onEdit={(id) => navigate('edit', id)}
            onDelete={(ev) => setEventToDelete(ev)}
            onFeature={handleFeatureEvent}
            onCreateClick={() => navigate('create')}
            onCreateSample={handleCreateSample}
          />
        )}

        {activeView === 'create' && (
          <CreateEventForm
            mode="create"
            onSubmit={handleCreateSubmit}
            onCancel={() =>
              navigate(previousView === 'events' ? 'events' : 'home')
            }
          />
        )}

        {activeView === 'edit' && selectedEvent && (
          <CreateEventForm
            key={selectedEvent.id}
            mode="edit"
            initialEvent={selectedEvent}
            onSubmit={handleEditSubmit}
            onCancel={() => navigate('details', selectedEvent.id)}
          />
        )}

        {activeView === 'details' && selectedEvent && (
          <EventDetails
            event={selectedEvent}
            isFeatured={selectedEvent.id === featuredId}
            onBack={() =>
              navigate(previousView === 'home' ? 'home' : 'events')
            }
            onEdit={(id) => navigate('edit', id)}
            onDelete={(ev) => setEventToDelete(ev)}
            onFeature={handleFeatureEvent}
            onCopied={() =>
              pushToast(
                'info',
                'Event Info Copied',
                'Event summary has been copied to your clipboard.',
              )
            }
          />
        )}
      </main>

      <Footer onNavigate={(next) => navigate(next)} />

      <ConfirmDialog
        isOpen={Boolean(eventToDelete)}
        title="Delete Countdown?"
        message={
          eventToDelete
            ? `Are you sure you want to permanently delete "${eventToDelete.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Countdown"
        cancelLabel="Keep Event"
        onConfirm={handleConfirmDelete}
        onCancel={() => setEventToDelete(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}

export default App

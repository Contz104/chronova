import { useCallback, useMemo, useState } from 'react'
import type { CountdownEvent, CountdownEventInput } from '../types/countdown'
import {
  loadEventsFromStorage,
  loadFeaturedIdFromStorage,
  saveEventsToStorage,
  saveFeaturedIdToStorage,
} from '../utils/storage'
import { getRelativeFutureDateTime, parseLocalTargetTimestamp } from '../utils/time'

function generateEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export interface EventActionResult {
  ok: boolean
  event?: CountdownEvent
  error?: string
}

export function useEvents() {
  const [events, setEvents] = useState<CountdownEvent[]>(() => loadEventsFromStorage())
  const [featuredId, setFeaturedIdState] = useState<string | null>(() => loadFeaturedIdFromStorage())
  const [referenceNow] = useState<number>(() => Date.now())

  const featuredEvent = useMemo<CountdownEvent | null>(() => {
    if (events.length === 0) return null

    if (featuredId) {
      const explicit = events.find((e) => e.id === featuredId)
      if (explicit) return explicit
    }

    // Prefer the soonest upcoming event; otherwise pick the most recently updated event
    const upcoming = events
      .filter((e) => parseLocalTargetTimestamp(e.targetDate, e.targetTime) > referenceNow)
      .sort(
        (a, b) =>
          parseLocalTargetTimestamp(a.targetDate, a.targetTime) -
          parseLocalTargetTimestamp(b.targetDate, b.targetTime),
      )

    if (upcoming.length > 0) return upcoming[0]
    return events[0]
  }, [events, featuredId, referenceNow])

  const setFeaturedEvent = useCallback((id: string) => {
    setFeaturedIdState(id)
    saveFeaturedIdToStorage(id)
  }, [])

  const addEvent = useCallback((input: CountdownEventInput): EventActionResult => {
    const nowIso = new Date().toISOString()
    const newEvent: CountdownEvent = {
      ...input,
      id: generateEventId(),
      createdAt: nowIso,
      updatedAt: nowIso,
    }

    const nextEvents = [newEvent, ...events]
    const saved = saveEventsToStorage(nextEvents)
    if (!saved.ok) {
      return { ok: false, error: saved.error }
    }

    setEvents(nextEvents)
    setFeaturedIdState(newEvent.id)
    saveFeaturedIdToStorage(newEvent.id)

    return { ok: true, event: newEvent }
  }, [events])

  const updateEvent = useCallback(
    (id: string, input: CountdownEventInput): EventActionResult => {
      const existing = events.find((e) => e.id === id)
      if (!existing) {
        return { ok: false, error: 'Event not found.' }
      }

      const updated: CountdownEvent = {
        ...existing,
        ...input,
        id: existing.id,
        createdAt: existing.createdAt,
        updatedAt: new Date().toISOString(),
      }

      const nextEvents = events.map((e) => (e.id === id ? updated : e))
      const saved = saveEventsToStorage(nextEvents)
      if (!saved.ok) {
        return { ok: false, error: saved.error }
      }

      setEvents(nextEvents)
      return { ok: true, event: updated }
    },
    [events],
  )

  const deleteEvent = useCallback(
    (id: string): boolean => {
      const nextEvents = events.filter((e) => e.id !== id)
      const saved = saveEventsToStorage(nextEvents)
      if (!saved.ok) return false

      setEvents(nextEvents)
      if (featuredId === id) {
        const nextFeatured = nextEvents[0]?.id ?? null
        setFeaturedIdState(nextFeatured)
        saveFeaturedIdToStorage(nextFeatured)
      }
      return true
    },
    [events, featuredId],
  )

  const createSampleEvent = useCallback((): EventActionResult => {
    const { targetDate, targetTime } = getRelativeFutureDateTime(14, 21, 0)
    return addEvent({
      title: 'Midnight Solstice Gathering',
      description:
        'A celestial convergence marking the turn of the season. Gather beneath the astral veil as the countdown reaches zero and the new chapter begins.',
      targetDate,
      targetTime,
      themeColor: '#8B5CF6',
    })
  }, [addEvent])

  return {
    events,
    featuredEvent,
    featuredId: featuredEvent?.id ?? null,
    addEvent,
    updateEvent,
    deleteEvent,
    setFeaturedEvent,
    createSampleEvent,
  }
}

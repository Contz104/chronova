import { DEFAULT_THEME_COLOR, type CountdownEvent } from '../types/countdown'

const EVENTS_STORAGE_KEY = 'chronova_events_v1'
const FEATURED_ID_STORAGE_KEY = 'chronova_featured_id_v1'

function isValidEvent(item: unknown): item is CountdownEvent {
  if (!item || typeof item !== 'object') return false
  const e = item as Record<string, unknown>
  return (
    typeof e.id === 'string' &&
    typeof e.title === 'string' &&
    typeof e.description === 'string' &&
    typeof e.targetDate === 'string' &&
    typeof e.targetTime === 'string' &&
    typeof e.themeColor === 'string' &&
    typeof e.createdAt === 'string' &&
    typeof e.updatedAt === 'string'
  )
}

export function loadEventsFromStorage(): CountdownEvent[] {
  try {
    const raw = window.localStorage.getItem(EVENTS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidEvent).map((ev) => ({
      ...ev,
      themeColor: ev.themeColor || DEFAULT_THEME_COLOR,
    }))
  } catch {
    return []
  }
}

export function saveEventsToStorage(events: CountdownEvent[]): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events))
    return { ok: true }
  } catch (err) {
    const message =
      err instanceof DOMException && err.name === 'QuotaExceededError'
        ? 'Storage limit reached. Try using a smaller event image or removing old events.'
        : 'Unable to save to browser storage.'
    return { ok: false, error: message }
  }
}

export function loadFeaturedIdFromStorage(): string | null {
  try {
    return window.localStorage.getItem(FEATURED_ID_STORAGE_KEY)
  } catch {
    return null
  }
}

export function saveFeaturedIdToStorage(id: string | null): void {
  try {
    if (id) {
      window.localStorage.setItem(FEATURED_ID_STORAGE_KEY, id)
    } else {
      window.localStorage.removeItem(FEATURED_ID_STORAGE_KEY)
    }
  } catch {
    // Ignore storage write errors for featured preference
  }
}

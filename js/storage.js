import { DEFAULT_SETTINGS, EVENT_CATEGORIES, STORAGE_KEYS } from './config.js';
import { parseLocalDateTime } from './timeEngine.js';

function sanitizeEvent(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : null;
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const description = typeof raw.description === 'string' ? raw.description.trim() : '';
  const targetDate = typeof raw.targetDate === 'string' ? raw.targetDate.trim() : '';
  const targetTime = typeof raw.targetTime === 'string' ? raw.targetTime.trim() : '';

  if (!id || !title || Number.isNaN(parseLocalDateTime(targetDate, targetTime))) {
    return null;
  }

  const category =
    typeof raw.category === 'string' && raw.category.trim()
      ? raw.category.trim()
      : EVENT_CATEGORIES[0];

  const imageUrl =
    typeof raw.imageUrl === 'string' && raw.imageUrl.trim() ? raw.imageUrl.trim() : '';

  const createdAt =
    typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
      ? raw.createdAt
      : new Date().toISOString();

  const updatedAt =
    typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
      ? raw.updatedAt
      : createdAt;

  return {
    id,
    title,
    description,
    targetDate,
    targetTime,
    category,
    imageUrl,
    createdAt,
    updatedAt,
  };
}

export function loadEvents() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.EVENTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeEvent).filter(Boolean);
  } catch {
    return [];
  }
}

export function saveEvents(events) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err && err.name === 'QuotaExceededError'
          ? 'Browser LocalStorage quota exceeded.'
          : 'Unable to persist countdowns to browser storage.',
    };
  }
}

export function clearAllEvents() {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.EVENTS);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to clear browser storage.' };
  }
}

export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS };

    const clockFormat = parsed.clockFormat === '24h' ? '24h' : '12h';
    const theme = ['obsidian', 'astral', 'eclipse'].includes(parsed.theme)
      ? parsed.theme
      : DEFAULT_SETTINGS.theme;
    const ambientGlow =
      typeof parsed.ambientGlow === 'boolean'
        ? parsed.ambientGlow
        : DEFAULT_SETTINGS.ambientGlow;

    return { clockFormat, theme, ambientGlow };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `chr_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

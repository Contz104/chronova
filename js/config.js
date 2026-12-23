export const APP_META = Object.freeze({
  name: 'CHRONOVA',
  tagline: 'Every Second Leads Somewhere.',
  developer: 'CONTZ104',
  studio: 'Starless Studio',
  githubUrl: 'https://github.com/Contz104/chronova',
});

export const STORAGE_KEYS = Object.freeze({
  EVENTS: 'chronova_events_v2',
  SETTINGS: 'chronova_settings_v2',
});

export const EVENT_CATEGORIES = Object.freeze([
  'Personal',
  'Milestone',
  'Launch',
  'Travel',
  'Celebration',
  'Career',
  'Gaming',
  'General',
]);

export const DEFAULT_SETTINGS = Object.freeze({
  clockFormat: '12h', // '12h' | '24h'
  theme: 'obsidian', // 'obsidian' | 'astral' | 'eclipse'
  ambientGlow: true,
});

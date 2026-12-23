export interface CountdownEvent {
  id: string
  title: string
  description: string
  targetDate: string // YYYY-MM-DD (local timezone)
  targetTime: string // HH:mm (local timezone)
  imageUrl?: string
  themeColor: string // Hex color string, e.g. #8B5CF6
  createdAt: string
  updatedAt: string
}

export type CountdownEventInput = Omit<CountdownEvent, 'id' | 'createdAt' | 'updatedAt'>

export interface CountdownTimeRemaining {
  days: number
  hours: number
  minutes: number
  seconds: number
  totalMs: number
  isExpired: boolean
}

export type AppView = 'home' | 'events' | 'create' | 'edit' | 'details'

export interface ToastMessage {
  id: string
  type: 'success' | 'info' | 'error'
  title: string
  description?: string
}

export interface ThemeColorPreset {
  name: string
  hex: string
}

export const THEME_COLOR_PRESETS: ThemeColorPreset[] = [
  { name: 'Neon Purple', hex: '#8B5CF6' },
  { name: 'Arcane Violet', hex: '#A855F7' },
  { name: 'Astral Cyan', hex: '#06B6D4' },
  { name: 'Crimson Eclipse', hex: '#F43F5E' },
  { name: 'Celestial Gold', hex: '#F59E0B' },
  { name: 'Emerald Rune', hex: '#10B981' },
  { name: 'Moonlit Indigo', hex: '#6366F1' },
  { name: 'Starlight Pink', hex: '#EC4899' },
]

export const DEFAULT_THEME_COLOR = '#8B5CF6'

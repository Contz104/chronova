import type { CountdownTimeRemaining } from '../types/countdown'

/**
 * Parses YYYY-MM-DD and HH:mm strictly in the user's local timezone.
 * Returns NaN if invalid.
 */
export function parseLocalTargetTimestamp(targetDate: string, targetTime: string): number {
  if (!targetDate || !targetTime) return Number.NaN

  const dateParts = targetDate.split('-').map(Number)
  const timeParts = targetTime.split(':').map(Number)

  if (dateParts.length !== 3 || timeParts.length < 2) return Number.NaN

  const [year, month, day] = dateParts
  const [hours, minutes] = timeParts

  if (
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    Number.isNaN(day) ||
    Number.isNaN(hours) ||
    Number.isNaN(minutes)
  ) {
    return Number.NaN
  }

  const localDate = new Date(year, month - 1, day, hours, minutes, 0, 0)
  return localDate.getTime()
}

export function calculateTimeRemaining(
  targetDate: string,
  targetTime: string,
  nowMs: number = Date.now(),
): CountdownTimeRemaining {
  const targetMs = parseLocalTargetTimestamp(targetDate, targetTime)

  if (Number.isNaN(targetMs)) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMs: 0,
      isExpired: true,
    }
  }

  const diff = targetMs - nowMs

  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMs: 0,
      isExpired: true,
    }
  }

  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return {
    days,
    hours,
    minutes,
    seconds,
    totalMs: diff,
    isExpired: false,
  }
}

export function padTimeUnit(value: number): string {
  return value < 10 ? `0${value}` : String(value)
}

export function formatTargetDateTime(targetDate: string, targetTime: string): string {
  const targetMs = parseLocalTargetTimestamp(targetDate, targetTime)
  if (Number.isNaN(targetMs)) return `${targetDate} ${targetTime}`

  const date = new Date(targetMs)
  const datePart = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)

  const timePart = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)

  return `${datePart} · ${timePart}`
}

export function formatTargetDateLong(targetDate: string, targetTime: string): string {
  const targetMs = parseLocalTargetTimestamp(targetDate, targetTime)
  if (Number.isNaN(targetMs)) return `${targetDate} ${targetTime}`

  const date = new Date(targetMs)
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function getLocalTimezoneName(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time'
  } catch {
    return 'Local Time'
  }
}

export function getRelativeFutureDateTime(
  daysAhead = 7,
  hours = 20,
  minutes = 0,
): { targetDate: string; targetTime: string } {
  const d = new Date()
  d.setDate(d.getDate() + daysAhead)
  d.setHours(hours, minutes, 0, 0)

  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')

  return {
    targetDate: `${year}-${month}-${day}`,
    targetTime: `${hh}:${mm}`,
  }
}

export function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '').trim()
  const expanded =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned

  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    return `rgba(139, 92, 246, ${alpha})`
  }

  const r = Number.parseInt(expanded.slice(0, 2), 16)
  const g = Number.parseInt(expanded.slice(2, 4), 16)
  const b = Number.parseInt(expanded.slice(4, 6), 16)

  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

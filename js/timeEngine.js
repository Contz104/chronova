/**
 * CHRONOVA Live Countdown Time Engine
 * Always computes remaining time strictly from the real current timestamp (Date.now())
 * and parses target dates in the user's local timezone for leap-year & month-length accuracy.
 */

export function parseLocalDateTime(targetDate, targetTime) {
  if (typeof targetDate !== 'string' || typeof targetTime !== 'string') {
    return Number.NaN;
  }

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(targetDate.trim());
  const timeMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(targetTime.trim());

  if (!dateMatch || !timeMatch) {
    return Number.NaN;
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  const seconds = timeMatch[3] ? Number(timeMatch[3]) : 0;

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59 ||
    seconds < 0 ||
    seconds > 59
  ) {
    return Number.NaN;
  }

  const localDate = new Date(year, month - 1, day, hours, minutes, seconds, 0);

  // Guard against calendar rollover (e.g., 2026-02-30 rolling to March)
  if (
    localDate.getFullYear() !== year ||
    localDate.getMonth() !== month - 1 ||
    localDate.getDate() !== day
  ) {
    return Number.NaN;
  }

  return localDate.getTime();
}

export function getCountdownBreakdown(targetDate, targetTime, nowMs = Date.now()) {
  const targetMs = parseLocalDateTime(targetDate, targetTime);

  if (Number.isNaN(targetMs)) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      remainingMs: 0,
      isCompleted: true,
      isValid: false,
    };
  }

  const diff = targetMs - nowMs;

  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      remainingMs: 0,
      isCompleted: true,
      isValid: true,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    remainingMs: diff,
    isCompleted: false,
    isValid: true,
  };
}

export function padUnit(value) {
  return value < 10 ? `0${value}` : String(value);
}

export function formatLiveClock(dateObj = new Date(), clockFormat = '12h') {
  const hour12 = clockFormat !== '24h';

  const timeText = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12,
  }).format(dateObj);

  const dateText = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dateObj);

  return { timeText, dateText };
}

export function formatTargetDate(targetDate, targetTime) {
  const ts = parseLocalDateTime(targetDate, targetTime);
  if (Number.isNaN(ts)) return targetDate || 'Invalid date';

  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ts));
}

export function formatTargetTime(targetDate, targetTime, clockFormat = '12h') {
  const ts = parseLocalDateTime(targetDate, targetTime);
  if (Number.isNaN(ts)) return targetTime || 'Invalid time';

  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: clockFormat !== '24h',
  }).format(new Date(ts));
}

export function formatCreatedAt(isoString, clockFormat = '12h') {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return 'Unknown';

  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: clockFormat !== '24h',
  }).format(d);
}

export function getLocalTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
  } catch {
    return 'Local Time';
  }
}

export function getDefaultFutureInputs(daysAhead = 14) {
  const future = new Date();
  future.setDate(future.getDate() + daysAhead);
  future.setHours(20, 0, 0, 0);

  const year = future.getFullYear();
  const month = String(future.getMonth() + 1).padStart(2, '0');
  const day = String(future.getDate()).padStart(2, '0');

  return {
    targetDate: `${year}-${month}-${day}`,
    targetTime: '20:00',
  };
}

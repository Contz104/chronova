/**
 * CHRONOVA v2 — Safe LocalStorage -> Cloud Firestore Migration Service
 *
 * Guarantees:
 * - Detects existing chronova_events_v2 records after successful user sign-in.
 * - Prevents duplicate imports by matching normalized title + targetMs against cloud records.
 * - Preserves original LocalStorage records until every write is verified AND user confirms cleanup.
 * - Never silently deletes existing user countdowns.
 */

import { parseLocalDateTime } from './timeEngine.js';

function fingerprintEvent(title, targetMs) {
  const normTitle = String(title || '').trim().toLowerCase();
  const roundedMinute = Math.floor(Number(targetMs) / 60000);
  return `${normTitle}::${roundedMinute}`;
}

export function analyzeLocalMigration(localEvents = [], cloudEvents = [], nowMs = Date.now()) {
  const cloudFingerprints = new Set();
  cloudEvents.forEach((ev) => {
    const ms =
      typeof ev.targetMs === 'number'
        ? ev.targetMs
        : parseLocalDateTime(ev.targetDate, ev.targetTime);
    if (Number.isFinite(ms)) {
      cloudFingerprints.add(fingerprintEvent(ev.title, ms));
    }
  });

  const seenLocalFingerprints = new Set();
  const toImport = [];
  const duplicates = [];
  const expired = [];

  for (const ev of localEvents) {
    const targetMs = parseLocalDateTime(ev.targetDate, ev.targetTime);
    if (Number.isNaN(targetMs)) continue;

    if (targetMs <= nowMs) {
      expired.push(ev);
      continue;
    }

    const fp = fingerprintEvent(ev.title, targetMs);
    if (cloudFingerprints.has(fp) || seenLocalFingerprints.has(fp)) {
      duplicates.push(ev);
      continue;
    }

    seenLocalFingerprints.add(fp);
    toImport.push({
      ...ev,
      targetMs,
    });
  }

  return {
    totalLocal: localEvents.length,
    toImport,
    duplicates,
    expired,
    hasMigratable: toImport.length > 0,
  };
}

/**
 * Safely imports eligible LocalStorage countdowns to Firestore one by one,
 * verifying each write before reporting success.
 */
export async function executeLocalMigration({
  uid,
  eventsToImport,
  createCountdownFn,
  onProgress,
}) {
  if (!uid) {
    return { ok: false, importedCount: 0, failedCount: eventsToImport.length, errors: ['Not authenticated.'] };
  }

  let importedCount = 0;
  let failedCount = 0;
  const errors = [];

  for (let i = 0; i < eventsToImport.length; i += 1) {
    const ev = eventsToImport[i];
    const result = await createCountdownFn(uid, {
      title: ev.title,
      description: ev.description || 'Migrated from local CHRONOVA storage.',
      targetDate: ev.targetDate,
      targetTime: ev.targetTime,
      targetMs: ev.targetMs,
      category: ev.category || 'Personal',
      imageUrl: ev.imageUrl || '',
    });

    if (result && result.ok) {
      importedCount += 1;
    } else {
      failedCount += 1;
      errors.push(`${ev.title}: ${result?.error || 'Import failed'}`);
    }

    if (typeof onProgress === 'function') {
      onProgress(i + 1, eventsToImport.length);
    }
  }

  return {
    ok: failedCount === 0,
    importedCount,
    failedCount,
    errors,
  };
}

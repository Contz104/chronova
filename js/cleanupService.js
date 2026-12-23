/**
 * CHRONOVA v2 — Client-Side Automatic Expired Countdown Cleanup Service
 * 100% Spark Plan Free (no Cloud Functions, no Firestore TTL, no paid schedulers).
 *
 * Behaviour:
 * - Detects expired countdowns (targetMs <= Date.now()).
 * - Immediately removes them from active UI via local pending-cleanup tracking.
 * - Deletes expired Firestore documents using the signed-in user's permissions.
 * - Deduplicates concurrent delete requests via an in-flight Set.
 * - Persists pending deletions per UID in LocalStorage when offline or on failure.
 * - Retries automatically on dashboard init, tab focus/visibility, online reconnect,
 *   and lightweight periodic checks.
 */

const PENDING_PREFIX = 'chronova_pending_cleanup_v2_';

function storageKeyForUid(uid) {
  return `${PENDING_PREFIX}${uid}`;
}

export class ExpiredCleanupService {
  constructor({ deleteDocFn, storage = window.localStorage, isOnlineFn = null }) {
    this.deleteDocFn = deleteDocFn;
    this.storage = storage;
    this.isOnlineFn =
      isOnlineFn ||
      (() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
    this.inFlightKeys = new Set();
  }

  getPendingIds(uid) {
    if (!uid) return [];
    try {
      const raw = this.storage.getItem(storageKeyForUid(uid));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return Array.from(
        new Set(parsed.filter((id) => typeof id === 'string' && id.trim().length > 0)),
      );
    } catch {
      return [];
    }
  }

  savePendingIds(uid, ids) {
    if (!uid) return;
    try {
      const unique = Array.from(new Set(ids));
      if (unique.length === 0) {
        this.storage.removeItem(storageKeyForUid(uid));
      } else {
        this.storage.setItem(storageKeyForUid(uid), JSON.stringify(unique));
      }
    } catch {
      // Never break countdown UI on localStorage quota errors
    }
  }

  addPendingIds(uid, idsToAdd) {
    if (!uid || !Array.isArray(idsToAdd) || idsToAdd.length === 0) return;
    const current = this.getPendingIds(uid);
    const merged = Array.from(new Set([...current, ...idsToAdd]));
    this.savePendingIds(uid, merged);
  }

  removePendingId(uid, id) {
    if (!uid || !id) return;
    const next = this.getPendingIds(uid).filter((item) => item !== id);
    this.savePendingIds(uid, next);
  }

  isPendingOrInFlight(uid, countdownId) {
    if (!uid || !countdownId) return false;
    if (this.inFlightKeys.has(`${uid}:${countdownId}`)) return true;
    return this.getPendingIds(uid).includes(countdownId);
  }

  filterActiveDisplayEvents(uid, events) {
    if (!uid) return events;
    const pendingSet = new Set(this.getPendingIds(uid));
    return events.filter(
      (ev) => !pendingSet.has(ev.id) && !this.inFlightKeys.has(`${uid}:${ev.id}`),
    );
  }

  /**
   * Detects expired countdowns from an in-memory event array without querying Firestore.
   */
  findExpiredEvents(events, nowMs = Date.now()) {
    return events.filter((ev) => {
      const targetMs =
        typeof ev.targetMs === 'number' && Number.isFinite(ev.targetMs)
          ? ev.targetMs
          : Date.parse(`${ev.targetDate}T${ev.targetTime}`);
      return Number.isFinite(targetMs) && targetMs <= nowMs;
    });
  }

  /**
   * Processes newly expired events: queues them locally per UID and immediately
   * attempts Firestore cleanup if online. Safe against failures and duplicate calls.
   */
  async cleanupExpiredEvents(uid, expiredEvents, callbacks = {}) {
    if (!uid || !Array.isArray(expiredEvents) || expiredEvents.length === 0) {
      return { deletedIds: [], pendingIds: this.getPendingIds(uid) };
    }

    const ids = expiredEvents.map((ev) => ev.id).filter(Boolean);
    this.addPendingIds(uid, ids);

    return this.flushPendingQueue(uid, callbacks);
  }

  /**
   * Retries deleting all locally queued expired document IDs for the authenticated user.
   */
  async flushPendingQueue(uid, callbacks = {}) {
    if (!uid) return { deletedIds: [], pendingIds: [] };

    const pending = this.getPendingIds(uid);
    if (pending.length === 0) {
      return { deletedIds: [], pendingIds: [] };
    }

    if (!this.isOnlineFn()) {
      if (typeof callbacks.onOfflineQueued === 'function') {
        callbacks.onOfflineQueued(pending);
      }
      return { deletedIds: [], pendingIds: pending };
    }

    const deletedIds = [];

    for (const countdownId of pending) {
      const key = `${uid}:${countdownId}`;
      if (this.inFlightKeys.has(key)) continue;

      this.inFlightKeys.add(key);
      try {
        const result = await this.deleteDocFn(uid, countdownId);
        if (result && result.ok) {
          this.removePendingId(uid, countdownId);
          deletedIds.push(countdownId);
        } else if (typeof callbacks.onError === 'function') {
          callbacks.onError(countdownId, result?.error || 'Delete retry scheduled.');
        }
      } catch (err) {
        if (typeof callbacks.onError === 'function') {
          callbacks.onError(
            countdownId,
            err instanceof Error ? err.message : 'Delete retry scheduled.',
          );
        }
      } finally {
        this.inFlightKeys.delete(key);
      }
    }

    const remaining = this.getPendingIds(uid);
    if (deletedIds.length > 0 && typeof callbacks.onDeleted === 'function') {
      callbacks.onDeleted(deletedIds, remaining);
    }

    return { deletedIds, pendingIds: remaining };
  }
}

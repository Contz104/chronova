/**
 * CHRONOVA v2 — Cloud Firestore Database & Real-Time Sync Service
 * Collection Path: users/{uid}/countdowns/{countdownId}
 *
 * Strict Document Schema (7 fields only):
 * - title: string
 * - description: string
 * - targetDateTime: Timestamp
 * - category: string
 * - imageUrl: string | null
 * - createdAt: Timestamp
 * - status: 'active' | 'completed'
 *
 * IMPORTANT: Never writes countdown timer ticks to Firestore.
 * Remaining time is always computed locally in js/timeEngine.js.
 */

import { EVENT_CATEGORIES } from './config.js';
import { padUnit, parseLocalDateTime } from './timeEngine.js';

const MAX_TITLE_LEN = 80;
const MAX_DESC_LEN = 400;
const MAX_CATEGORY_LEN = 40;
const MAX_IMAGE_URL_LEN = 500;

export function isValidImageUrl(url) {
  if (url === null || url === undefined || url === '') return true;
  if (typeof url !== 'string' || url.length > MAX_IMAGE_URL_LEN) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateCountdownInput(input) {
  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Invalid countdown data.' };
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const category =
    typeof input.category === 'string' && input.category.trim()
      ? input.category.trim()
      : EVENT_CATEGORIES[0];
  const rawImage = typeof input.imageUrl === 'string' ? input.imageUrl.trim() : '';
  const imageUrl = rawImage ? rawImage : null;

  if (title.length < 2 || title.length > MAX_TITLE_LEN) {
    return {
      valid: false,
      error: `Event title must be between 2 and ${MAX_TITLE_LEN} characters.`,
    };
  }

  if (description.length < 1 || description.length > MAX_DESC_LEN) {
    return {
      valid: false,
      error: `Description must be between 1 and ${MAX_DESC_LEN} characters.`,
    };
  }

  if (category.length < 1 || category.length > MAX_CATEGORY_LEN) {
    return { valid: false, error: 'Invalid category.' };
  }

  if (!isValidImageUrl(imageUrl)) {
    return {
      valid: false,
      error: 'Image URL must be a valid http:// or https:// URL (max 500 chars).',
    };
  }

  const targetMs =
    typeof input.targetMs === 'number' && Number.isFinite(input.targetMs)
      ? input.targetMs
      : parseLocalDateTime(input.targetDate, input.targetTime);

  if (Number.isNaN(targetMs)) {
    return { valid: false, error: 'Please choose a valid target date and time.' };
  }

  const status = targetMs <= Date.now() ? 'completed' : 'active';

  return {
    valid: true,
    cleaned: {
      title,
      description,
      targetMs,
      category,
      imageUrl,
      status,
    },
  };
}

function timestampToDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value.toDate === 'function') return value.toDate();
  if (typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000 + Math.floor((value.nanoseconds || 0) / 1e6));
  }
  if (typeof value === 'number' || typeof value === 'string') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function dateToLocalParts(dateObj) {
  const year = dateObj.getFullYear();
  const month = padUnit(dateObj.getMonth() + 1);
  const day = padUnit(dateObj.getDate());
  const hours = padUnit(dateObj.getHours());
  const minutes = padUnit(dateObj.getMinutes());
  return {
    targetDate: `${year}-${month}-${day}`,
    targetTime: `${hours}:${minutes}`,
  };
}

export function firestoreDocToAppEvent(docId, data) {
  if (!docId || !data || typeof data !== 'object') return null;

  const targetDateObj = timestampToDate(data.targetDateTime);
  if (!targetDateObj || Number.isNaN(targetDateObj.getTime())) return null;

  const createdDateObj = timestampToDate(data.createdAt) || new Date();
  const { targetDate, targetTime } = dateToLocalParts(targetDateObj);

  return {
    id: docId,
    title: typeof data.title === 'string' ? data.title : 'Untitled Event',
    description: typeof data.description === 'string' ? data.description : '',
    targetDate,
    targetTime,
    targetMs: targetDateObj.getTime(),
    category:
      typeof data.category === 'string' && data.category.trim()
        ? data.category.trim()
        : EVENT_CATEGORIES[0],
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    createdAt: createdDateObj.toISOString(),
    status: data.status === 'completed' ? 'completed' : 'active',
  };
}

export function mapFirestoreError(error) {
  const code = error && typeof error.code === 'string' ? error.code : '';
  switch (code) {
    case 'permission-denied':
      return 'Permission denied. Ensure Firestore Security Rules are published and your account is signed in.';
    case 'unavailable':
      return 'Cloud Firestore is temporarily unreachable. Changes will sync when reconnected.';
    case 'resource-exhausted':
      return 'Firebase Spark daily quota reached. Please try again after quota reset.';
    case 'unauthenticated':
      return 'Your session has expired. Please sign in again.';
    default:
      return (error && error.message) || 'Database operation failed. Please try again.';
  }
}

export class FirestoreCountdownService {
  constructor({ db, firestoreSdk }) {
    this.db = db;
    this.sdk = firestoreSdk;
    this.activeUnsubscribe = null;
    this.activeUid = null;
  }

  getCollectionRef(uid) {
    return this.sdk.collection(this.db, 'users', uid, 'countdowns');
  }

  getDocRef(uid, countdownId) {
    return this.sdk.doc(this.db, 'users', uid, 'countdowns', countdownId);
  }

  unsubscribe() {
    if (typeof this.activeUnsubscribe === 'function') {
      try {
        this.activeUnsubscribe();
      } catch {
        // Ignore cleanup errors on already closed listener
      }
    }
    this.activeUnsubscribe = null;
    this.activeUid = null;
  }

  /**
   * Attaches ONE real-time listener for users/{uid}/countdowns.
   * Prevents duplicate listeners and reports live sync states.
   */
  subscribe(uid, { onData, onSyncState, onError }) {
    if (!uid) return () => {};

    // Always tear down any previous listener before attaching a new one
    this.unsubscribe();
    this.activeUid = uid;

    if (typeof onSyncState === 'function') {
      onSyncState('syncing');
    }

    const colRef = this.getCollectionRef(uid);
    const q = this.sdk.query(colRef, this.sdk.orderBy('targetDateTime', 'asc'));

    this.activeUnsubscribe = this.sdk.onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snapshot) => {
        if (this.activeUid !== uid) return;

        const events = [];
        snapshot.forEach((docSnap) => {
          const mapped = firestoreDocToAppEvent(docSnap.id, docSnap.data());
          if (mapped) events.push(mapped);
        });

        const isPending = Boolean(snapshot.metadata && snapshot.metadata.hasPendingWrites);
        const fromCache = Boolean(snapshot.metadata && snapshot.metadata.fromCache);

        if (typeof onSyncState === 'function') {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            onSyncState('offline');
          } else if (isPending) {
            onSyncState('syncing');
          } else if (fromCache) {
            onSyncState('cached');
          } else {
            onSyncState('synced');
          }
        }

        if (typeof onData === 'function') {
          onData(events, { fromCache, isPending });
        }
      },
      (error) => {
        if (this.activeUid !== uid) return;
        if (typeof onSyncState === 'function') {
          onSyncState('error');
        }
        if (typeof onError === 'function') {
          onError(mapFirestoreError(error), error);
        }
      },
    );

    return () => this.unsubscribe();
  }

  async createCountdown(uid, input) {
    if (!uid) return { ok: false, error: 'You must be signed in to create a countdown.' };

    const check = validateCountdownInput(input);
    if (!check.valid) return { ok: false, error: check.error };

    const { title, description, targetMs, category, imageUrl, status } = check.cleaned;

    const payload = {
      title,
      description,
      targetDateTime: this.sdk.Timestamp.fromDate(new Date(targetMs)),
      category,
      imageUrl,
      createdAt: this.sdk.serverTimestamp(),
      status,
    };

    try {
      const docRef = await this.sdk.addDoc(this.getCollectionRef(uid), payload);
      return { ok: true, id: docRef.id };
    } catch (error) {
      return { ok: false, error: mapFirestoreError(error), code: error?.code || '' };
    }
  }

  async updateCountdown(uid, countdownId, input) {
    if (!uid || !countdownId) {
      return { ok: false, error: 'Missing user or countdown identifier.' };
    }

    const check = validateCountdownInput(input);
    if (!check.valid) return { ok: false, error: check.error };

    const { title, description, targetMs, category, imageUrl, status } = check.cleaned;

    const patch = {
      title,
      description,
      targetDateTime: this.sdk.Timestamp.fromDate(new Date(targetMs)),
      category,
      imageUrl,
      status,
    };

    try {
      await this.sdk.updateDoc(this.getDocRef(uid, countdownId), patch);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mapFirestoreError(error), code: error?.code || '' };
    }
  }

  async deleteCountdown(uid, countdownId) {
    if (!uid || !countdownId) {
      return { ok: false, error: 'Missing user or countdown identifier.' };
    }
    try {
      await this.sdk.deleteDoc(this.getDocRef(uid, countdownId));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mapFirestoreError(error), code: error?.code || '' };
    }
  }

  async deleteAllCountdowns(uid, countdownIds = []) {
    if (!uid) return { ok: false, error: 'Not authenticated.' };
    if (!Array.isArray(countdownIds) || countdownIds.length === 0) {
      return { ok: true, deletedCount: 0 };
    }

    try {
      let deletedCount = 0;
      const chunkSize = 400;
      for (let i = 0; i < countdownIds.length; i += chunkSize) {
        const chunk = countdownIds.slice(i, i + chunkSize);
        const batch = this.sdk.writeBatch(this.db);
        chunk.forEach((id) => {
          batch.delete(this.getDocRef(uid, id));
        });
        await batch.commit();
        deletedCount += chunk.length;
      }
      return { ok: true, deletedCount };
    } catch (error) {
      return { ok: false, error: mapFirestoreError(error) };
    }
  }
}

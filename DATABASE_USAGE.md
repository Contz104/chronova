# CHRONOVA v2 — Database Usage & Spark Free-Tier Optimization Guide

**Developer:** CONTZ104  
**Studio:** Starless Studio  
**Target Plan:** Firebase Spark Plan (100% Free — No Billing Account)

---

## Firebase Spark Plan Free Quotas

| Resource | Free Spark Quota | CHRONOVA Usage Pattern |
| --- | --- | --- |
| **Cloud Firestore Reads** | 50,000 / day | 1 read per countdown on initial session load + 1 read per remote change |
| **Cloud Firestore Writes** | 20,000 / day | 1 write only when user creates or edits a countdown |
| **Cloud Firestore Deletes** | 20,000 / day | 1 delete when user deletes or when an expired countdown auto-cleans |
| **Cloud Firestore Storage** | 1 GiB total | ~350–600 bytes per countdown document; expired docs auto-deleted |
| **Network Egress** | 10 GiB / month | Minimal JSON payloads; no binary image uploads to Firebase |
| **Firebase Auth (Email/Pass)** | Unlimited free sign-ins | Lightweight email/password session persisted locally |

---

## How CHRONOVA Minimizes Firebase Usage

### 1. Zero Per-Second Database Writes
- CHRONOVA **never** writes remaining days, hours, minutes, or seconds to Firestore.
- Firestore stores only the immutable target `targetDateTime` timestamp and metadata.
- All live second-by-second countdown calculations run **100% locally** in the browser (`js/timeEngine.js`).

### 2. Single Real-Time Listener Per Session
- Upon sign-in, `FirestoreCountdownService` attaches **one** `onSnapshot` listener to `users/{uid}/countdowns`.
- Any previous listener is guaranteed to unsubscribe before a new listener attaches (on logout or account switch), preventing duplicate listener leaks.
- All dashboard views (`Dashboard`, `Upcoming`, `Completed`), search queries, category filters, sorting, and Event Details modals read from the **in-memory snapshot** — causing **zero** extra Firestore queries!

### 3. Strictly Minimal 7-Field Documents
Each document under `users/{uid}/countdowns/{countdownId}` stores only:
- `title` (≤ 80 chars)
- `description` (≤ 400 chars)
- `targetDateTime` (Timestamp)
- `category` (≤ 40 chars)
- `imageUrl` (`null` or URL string ≤ 500 chars — no base64 blobs)
- `createdAt` (Timestamp)
- `status` (`"active"` or `"completed"`)

### 4. Client-Side Automatic Expired Cleanup (Free, No Cloud Functions / TTL)
- When a countdown expires locally, CHRONOVA immediately removes it from active displays and deletes its Firestore document using the authenticated user's client permissions.
- An in-flight `Set` prevents duplicate delete calls across concurrent triggers (`online`, `visibilitychange`, 60-second check, and live tick).
- Expired documents never pile up in Firestore storage.

### 5. LocalStorage for UI Settings & Offline Retry Queue
- Preferences (`12h`/`24h` clock format, theme preset, ambient glow) are stored in browser `localStorage` (`chronova_settings_v2`) — **0 Firestore reads/writes**.
- Offline pending cleanup IDs are stored per UID in `localStorage` (`chronova_pending_cleanup_v2_{uid}`) and retried automatically once connectivity returns.

---

## Estimated Daily Usage (Typical Personal User)

Assuming a user maintains **15 active countdowns**, opens CHRONOVA **5 times per day** across laptop and mobile, creates **2** events, edits **1**, and **1** expires:

- **Reads:** ~75 reads / day (**0.15%** of 50,000 daily Spark quota)
- **Writes:** 3 writes / day (**0.015%** of 20,000 daily Spark quota)
- **Deletes:** 1 delete / day (**0.005%** of 20,000 daily Spark quota)
- **Storage:** ~8 KB (**0.0008%** of 1 GiB Spark storage)

Even with hundreds of active personal users, CHRONOVA stays comfortably inside the free Spark tier.

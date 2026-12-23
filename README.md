# CHRONOVA v2

### Live Countdown Experience Platform — Cloud Sync Edition

> **"Every Second Leads Somewhere."**

**Developer:** [CONTZ104](https://github.com/Contz104)  
**Studio:** Starless Studio  
**Live Website:** https://contz104.github.io/chronova/

---

## Overview

**CHRONOVA v2** is a modern, responsive, dark-futuristic personal countdown platform built with **HTML5, CSS3, and Vanilla JavaScript**, upgraded with **Firebase Authentication** and **Cloud Firestore** (100% Free Spark Plan) for real-time cross-device synchronization across desktop, laptop, tablet, and mobile.

Countdowns always calculate remaining time locally from the real current timestamp — never writing per-second ticks to the database — while syncing event creation, edits, deletions, and automatic expired cleanup across all logged-in devices.

---

## Screenshots

![CHRONOVA Dashboard Preview](./assets/chronova-preview.svg)

| View | Highlights |
| --- | --- |
| **Authentication (Login / Register / Reset / Verify)** | Clean Email + Password auth with password visibility toggles, friendly errors, email verification gate, and persistent sessions. |
| **Main Dashboard** | Live system clock, account email menu, real-time Cloud Sync & Offline indicators, stats overview, nearest upcoming spotlight, search/filter/sort, and glassmorphic countdown cards. |
| **Custom Futuristic Date & Clock Pickers** | Custom dark-purple Calendar Date Picker with month/year quick-jump and interactive glowing Analog Clock Time Picker (12h & 24h). |
| **Event Details & Migration Modals** | Detailed countdown view with full description, target date/time, creation date, status, and safe LocalStorage → Firestore migration dialog. |

---

## Main Features

- **Firebase Email + Password Authentication** — Register (Email, Password, Confirm Password), Sign In, Sign Out, Forgot Password reset emails, Email Verification status & resend, persistent browser sessions, and protected dashboard access.
- **Real-Time Cross-Device Cloud Sync** — One efficient `onSnapshot` listener per authenticated user (`users/{uid}/countdowns/{countdownId}`), automatically unsubscribed on logout/account switch, with live `Cloud Synced` / `Syncing…` / `Offline` status indicators.
- **Local Real-Time Countdown Engine** — Computes `DAYS | HOURS | MINUTES | SECONDS` every second using real `Date.now()` timestamps, accurate leap years & month lengths, and zero per-second Firestore writes.
- **Automatic Free Client-Side Expired Cleanup** — Detects expired countdowns locally, removes them immediately from active displays with an **EVENT COMPLETED** notification, deletes expired Firestore documents using the user's own permissions, and queues per-UID pending deletions in `localStorage` when offline to retry upon reconnection (zero Cloud Functions or Firestore TTL required).
- **Safe LocalStorage Migration** — Automatically detects existing `chronova_events_v2` records on sign-in, deduplicates against cloud records, prompts for confirmation, and preserves original local records safely as backup.
- **Strict Firestore Security Rules** — UID-isolated access control validating exact fields, types, string lengths, URLs, and immutable `createdAt` timestamps (`firestore.rules`).
- **Interactive Futuristic Pickers & Settings** — Custom Analog Clock Time Picker, Custom Calendar Date Picker, `12h` / `24h` clock switch, 3 dark themes (`Obsidian Mystic`, `Astral Indigo`, `Eclipse Charcoal`), and Ambient Glow toggle.

---

## Technology Stack

- **Frontend:** HTML5, CSS3 (Custom Properties + Glassmorphism), Vanilla ES6 JavaScript Modules
- **Authentication:** Firebase Authentication (Email/Password via official modular ESM CDN)
- **Cloud Database:** Firebase Cloud Firestore (Spark Free Plan)
- **Hosting:** GitHub Pages (Automated via GitHub Actions)

---

## Firebase Architecture (Spark Free Tier)

```text
users/
  └── {uid}/
        └── countdowns/
              └── {countdownId}
                    ├── title          (string, 2–80 chars)
                    ├── description    (string, 1–400 chars)
                    ├── targetDateTime (Firestore Timestamp)
                    ├── category       (string, 1–40 chars)
                    ├── imageUrl       (string | null, <= 500 chars)
                    ├── createdAt      (Firestore Server Timestamp)
                    └── status         ('active' | 'completed')
```

### Related Documentation

- **[FIREBASE_SETUP.md](./FIREBASE_SETUP.md)** — Beginner step-by-step guide to create your Firebase Spark project, enable Email/Password Auth, create Cloud Firestore, add config, and test cross-device sync.
- **[FIRESTORE_RULES.md](./FIRESTORE_RULES.md)** & **[firestore.rules](./firestore.rules)** — Production-ready Firestore Security Rules and explanation.
- **[DATABASE_USAGE.md](./DATABASE_USAGE.md)** — Firebase Spark Plan free quotas and optimization strategy.

---

## Project Architecture

```text
├── .github/workflows/deploy.yml   # Automated GitHub Pages deployment
├── assets/
│   ├── chronova-preview.svg       # README dashboard preview
│   └── favicon.svg                # CHRONOVA emblem
├── css/
│   ├── reset.css                  # Base reset & accessibility helpers
│   ├── variables.css              # Palette tokens & theme presets
│   ├── layout.css                 # Dashboard shell, sidebar, topbar & grids
│   └── components.css             # Auth screens, cards, pickers, modals & toasts
├── js/
│   ├── firebaseConfig.js          # Firebase Web App config placeholders & guard
│   ├── firebaseClient.js          # Official Firebase ESM SDK initialization
│   ├── authService.js             # Email/Password auth, verification & error mapper
│   ├── firestoreService.js        # Firestore CRUD, validation & real-time sync
│   ├── cleanupService.js          # Free client-side expired cleanup & offline retry
│   ├── migrationService.js        # Safe LocalStorage -> Firestore migration
│   ├── timeEngine.js              # Local real-time Date math & formatters
│   ├── clockPicker.js             # Interactive futuristic analog clock picker
│   ├── datePicker.js              # Interactive futuristic calendar date picker
│   ├── storage.js                 # LocalStorage settings & legacy countdown loader
│   ├── config.js                  # App metadata, categories & defaults
│   ├── ui.js                      # Reusable HTML builders & XSS escaping
│   └── app.js                     # Main controller & protected dashboard flow
├── .env.example                   # Example Firebase config reference
├── .nojekyll                      # Clean GitHub Pages static serving
├── firestore.rules                # Deployable Firestore Security Rules
├── FIREBASE_SETUP.md              # Step-by-step Firebase setup tutorial
├── FIRESTORE_RULES.md             # Security rules documentation
├── DATABASE_USAGE.md              # Spark Plan quota optimization guide
├── index.html                     # Semantic HTML5 & SEO metadata
└── README.md
```

---

## Installation & Running Locally

```bash
# 1. Clone the repository
git clone https://github.com/Contz104/chronova.git
cd chronova

# 2. Configure Firebase (see FIREBASE_SETUP.md)
# Paste your Firebase Web App config into js/firebaseConfig.js

# 3. Serve locally with any static HTTP server
npx serve .
# or:
python -m http.server 8000
```

Open the local URL in your browser (e.g., `http://localhost:8000`).

---

## GitHub Pages Deployment

1. Complete your Firebase Console setup in [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) and add `contz104.github.io` to **Authentication → Settings → Authorized domains**.
2. Paste your Firebase Web App config into `js/firebaseConfig.js`.
3. Push to `main`:
   ```bash
   git add .
   git commit -m "chore: configure Firebase for CHRONOVA v2"
   git push origin main
   ```
4. `.github/workflows/deploy.yml` automatically deploys the static bundle to https://contz104.github.io/chronova/.

---

## Credits

- **Developer:** CONTZ104 ([github.com/Contz104](https://github.com/Contz104))
- **Studio:** Starless Studio
- **Project:** CHRONOVA v2 — *Every Second Leads Somewhere.*

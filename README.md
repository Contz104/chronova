# CHRONOVA

### Live Countdown Experience Platform

> **"Every Second Leads Somewhere."**

**Developer:** [CONTZ104](https://github.com/Contz104)  
**Studio:** Starless Studio  
**Live Website:** https://contz104.github.io/chronova/

---

## Overview

**CHRONOVA** is a modern, responsive, dark-futuristic personal countdown platform built with **HTML5, CSS3, and Vanilla JavaScript** — zero frameworks, zero paid APIs, and 100% compatible with GitHub Pages.

Create countdown events with a title, description (*What Will Happen?*), target date, target time, category, and optional cover image URL. CHRONOVA always calculates remaining time dynamically from the real current local date and time, handling leap years, varying month lengths, and multiple simultaneous countdowns smoothly every second.

---

## Screenshots

![CHRONOVA Dashboard Preview](./assets/chronova-preview.svg)

| View | Highlights |
| --- | --- |
| **Main Dashboard** | Live system clock, stats summary (`Total`, `Active`, `Next Upcoming`, `Completed`), nearest upcoming spotlight, search & filters, and glassmorphic countdown cards. |
| **Create / Edit Modal** | Validated form with Event Title, What Will Happen?, Target Date, Target Time, Category, and optional Image URL with live preview. |
| **Event Details Modal** | Full description, target date & time, local timezone, creation date, live `DAYS \| HOURS \| MINUTES \| SECONDS` countdown, status badge, and quick Edit/Delete actions. |
| **Settings** | 12-hour / 24-hour clock format switch, dark theme presets (`Obsidian Mystic`, `Astral Indigo`, `Eclipse Charcoal`), Ambient Glow toggle, Clear All Data confirmation, and developer credits. |

---

## Features

- **Real-Time Live Countdown Engine**
  - Displays `DAYS | HOURS | MINUTES | SECONDS` updating every second without page refresh.
  - Strictly uses the real current timestamp (`Date.now()`) and local `Date` objects — accurately handling month lengths, leap years, and local timezones.
  - Prevents negative values; when target time is reached, stops the timer, marks the event **COMPLETED**, plays a subtle completion highlight, and displays **EVENT COMPLETED**.
- **Dashboard & Event Management**
  - Create, edit, view full details, and delete multiple countdowns simultaneously.
  - Live current date & time displayed in both the top bar and sidebar.
  - Confirmation dialogs before deleting individual events or clearing all storage data.
- **Search, Filter & Sort**
  - Instant search across titles, descriptions, and categories.
  - Toggle between **All**, **Active**, and **Completed** events.
  - Filter by category and sort by **Nearest Target Date**, **Recently Created**, or **Title (A–Z)**.
- **Settings & Personalization**
  - Switch between **12-hour** and **24-hour** clock display.
  - Choose between 3 dark-futuristic theme variants and toggle ambient glow.
  - Clear all saved countdown data safely with confirmation.
- **Browser LocalStorage Persistence**
  - Automatic save and load across page refreshes with safe empty-state and corrupted-data handling.

---

## Design System

| Token | Colour | Hex |
| --- | --- | --- |
| Obsidian Black | Primary Background | `#0B0B0B` |
| Mystic Purple | Primary Accent | `#30105E` |
| Dark Charcoal | Secondary Surface | `#171717` |
| Deep Purple | Glass Surface Accent | `#1A0B2E` |
| Silver Mist | Primary Text | `#E6E6E6` |
| Soft Purple Glow | Highlight & Interactive Glow | `#8B5CF6` |

---

## Project Architecture

```text
├── .github/
│   └── workflows/
│       └── deploy.yml          # Automated GitHub Pages deployment
├── assets/
│   ├── chronova-preview.svg    # README preview visual
│   └── favicon.svg             # CHRONOVA emblem
├── css/
│   ├── reset.css               # Base CSS reset & accessibility defaults
│   ├── variables.css           # Design tokens & theme presets
│   ├── layout.css              # Dashboard shell, sidebar, topbar & responsive grids
│   └── components.css          # Cards, timer blocks, modals, forms, settings & toasts
├── js/
│   ├── config.js               # App metadata, categories, default settings & storage keys
│   ├── timeEngine.js           # Real-time Date engine, leap-year validation & 12h/24h formatters
│   ├── storage.js              # LocalStorage CRUD & settings persistence
│   ├── ui.js                   # Reusable DOM templates, XSS escaping & toast helper
│   └── app.js                  # Application controller, live ticker, filters & modals
├── .nojekyll                   # Clean static serving on GitHub Pages
├── index.html                  # Semantic HTML5 markup & SEO metadata
└── README.md
```

---

## Running Locally

Because CHRONOVA uses native ES modules (`<script type="module">`), serve the folder using any lightweight static server:

```bash
# Clone the repository
git clone https://github.com/Contz104/chronova.git
cd chronova

# Option 1: Using Node (npx serve)
npx serve .

# Option 2: Using Python 3
python -m http.server 8000

# Option 3: VS Code Live Server extension
# Right-click index.html -> "Open with Live Server"
```

Then open the local URL in your browser (e.g., `http://localhost:8000`).

---

## GitHub Pages Deployment

CHRONOVA is configured for automatic deployment via `.github/workflows/deploy.yml`:

1. Push the repository to GitHub (`main` branch).
2. Open **Repository Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Every push to `main` automatically deploys the static site to:
   `https://<your-username>.github.io/chronova/`

---

## Credits

- **Developer:** CONTZ104 ([github.com/Contz104](https://github.com/Contz104))
- **Studio:** Starless Studio
- **Project:** CHRONOVA — *Every Second Leads Somewhere.*

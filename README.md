# CHRONOVA

> **Every Second Brings You Closer.**

Chronova is a modern, responsive, and interactive live countdown timer web application crafted with a **Mystic Dark Fantasy** aesthetic. Create, customize, pin, and manage multiple real-time event countdowns with automatic browser persistence.

---

## Features

- **Mystic Dark Fantasy Aesthetic** — Obsidian Black (`#0B0B0B`), Deep Purple (`#190B2E`), Mystic Purple (`#30105E`), Soft White (`#F5F3FA`), and Neon Purple (`#8B5CF6`) palette with subtle glassmorphism, radial cosmic glows, and smooth animations.
- **Create & Customize Countdowns** — Add an event title, description, target date, target time, optional cover image (auto-optimized for fast loading and storage), and custom accent theme color (8 curated presets + full custom color picker), accompanied by a live real-time preview.
- **Real-Time Live Countdown Engine** — Automatically calculates **Days, Hours, Minutes, and Seconds** from the current local time with a synchronized 1-second tick, subtle digit-change animations, Neon Purple / custom accent highlights on seconds, and an attractive **"Event Has Started!"** state once a target time passes.
- **Multiple Countdowns & Dedicated Details View** — Manage unlimited countdowns with search, status filtering (`All`, `Upcoming`, `Started`), sorting (`Soonest`, `Newest`), featured homepage spotlight pinning, inline edit, delete confirmation dialogs, and a dedicated full-screen Event Details view.
- **Automatic LocalStorage Persistence** — Every event and featured spotlight preference is saved automatically in `localStorage` and restored across page refreshes.
- **Polished UX & Full Responsiveness** — Form validation, toast notifications, friendly empty states with a one-click sample event generator, branded loading intro, and responsive desktop, tablet, and mobile navigation.

---

## Tech Stack

- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS v4
- **Icons:** Lucide React
- **Persistence:** Browser `localStorage`

---

## Project Structure

```text
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── BackgroundEffects.tsx
│   │   ├── ConfirmDialog.tsx
│   │   ├── CountdownTimer.tsx
│   │   ├── CreateEventForm.tsx
│   │   ├── EventCard.tsx
│   │   ├── EventDetails.tsx
│   │   ├── EventList.tsx
│   │   ├── FeaturedCountdownSection.tsx
│   │   ├── Footer.tsx
│   │   ├── HeroSection.tsx
│   │   ├── LoadingScreen.tsx
│   │   ├── Logo.tsx
│   │   ├── Navbar.tsx
│   │   └── ToastContainer.tsx
│   ├── hooks/
│   │   ├── useCountdown.ts
│   │   └── useEvents.ts
│   ├── types/
│   │   └── countdown.ts
│   ├── utils/
│   │   ├── image.ts
│   │   ├── storage.ts
│   │   └── time.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+ and **npm** installed on your machine.

### Installation

```bash
# Install dependencies
npm install
```

### Run in Development Mode

```bash
npm run dev
```

Open the local URL printed in the terminal (default: `http://localhost:5173`).

### Build for Production

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

### Lint Code

```bash
npm run lint
```

---

## Pushing to GitHub

To connect your local repository to GitHub (e.g., under `https://github.com/Contz104`):

```bash
git remote add origin <YOUR_GITHUB_REPOSITORY_URL>
git branch -M main
git push -u origin main
```

---

## License

&copy; CHRONOVA. All rights reserved.

# Podomo App — Pomodoro Focus Timer

A productivity-focused Pomodoro timer built with **Vue 3** and **IndexedDB**. Deep navy + warm amber design. No account, no server, no tracking — all data lives in your browser.

---

## Getting started

```bash
npm install
npm run dev        # http://localhost:5198
npm run build      # production build → dist/
```

---

## Features

### Core timer
- **Three modes** — Focus (25 min), Short break (5 min), Long break (15 min)
- **Drift-free countdown** — uses a wall-clock anchor (`Date.now()`) with `requestAnimationFrame` so pausing and resuming never loses time
- **Start / Pause / Reset / Skip** controls
- **Animated progress ring** — SVG arc with 60 tick marks, gradient fill, and a moving head dot
- **Tab title sync** — browser tab shows live countdown (`23:41 · Focus — Tomato`)

### Session flow
- **Cycle tracking** — dot indicators show progress toward the next long break (e.g. 2 / 4)
- **Auto-switch mode** — automatically moves to break / focus after a session completes
- **Auto-start next** — optionally starts the next session without any click
- **Task label** — name what you're working on; saved with each focus session

### Stats (live, from IndexedDB)
| Stat | What it shows |
|---|---|
| Today | Focus sessions completed today |
| Streak | Consecutive days with at least one focus session |
| Focus time | Today's total focus minutes |
| Last 14 days | Bar chart of daily focus session counts |

All numbers are computed in real time from stored session data — nothing is hardcoded or estimated.

### Session log
- Scrollable list of every session completed today
- Shows time, mode tag (Focus / Short break / Long break), and task name
- **Export CSV** — downloads today's sessions as a `.csv` file with timestamp, mode, and task columns

### Alerts
- **Audio chime** on session completion — four options: Bell, Digital, Soft, Silent
- Uses the Web Audio API (no audio files required)
- **Browser notifications** — click the bell icon to grant permission; fires a notification when a session ends even if the tab is in the background

### Settings (persisted to IndexedDB)
All settings survive page reloads.

| Setting | Options | Default |
|---|---|---|
| Dark mode | On / Off | On |
| Focus duration | 5 – 90 min (5-min steps) | 25 min |
| Short break duration | 1 – 30 min | 5 min |
| Long break duration | 5 – 60 min (5-min steps) | 15 min |
| Long break every N pomos | 2 – 8 | 4 |
| Auto-switch mode | On / Off | On |
| Auto-start next | On / Off | Off |
| Alert sound | Bell / Digital / Soft / Silent | Bell |
| Browser notifications | On / Off | On |

### Theme
- **Dark mode** — deep navy `#0F1B2D` base, warm amber `#E8A020` accent
- **Light mode** — warm parchment `#F4ECDD` base, muted amber `#B8771A` accent
- Switching is instant via CSS custom properties; no page reload

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Vue 3 (Composition API, `<script setup>`) |
| Build tool | Vite 6 |
| Persistence | IndexedDB (browser-native, no wrapper library) |
| Audio | Web Audio API (browser-native, no files) |
| Fonts | IBM Plex Sans + IBM Plex Mono (Google Fonts) |
| Styling | Scoped component CSS + global CSS custom properties |

---

## Project structure

```
src/
├── main.js                      # App entry point
├── App.vue                      # Root component, layout, event wiring
├── db.js                        # IndexedDB open/read/write primitives
├── audio.js                     # Web Audio chime engine
├── styles/
│   └── global.css               # CSS custom properties, body reset
├── composables/
│   ├── useSettings.js           # Settings state + DB persistence + theme
│   ├── useTimer.js              # Drift-free timer logic
│   └── useSessions.js          # Session CRUD + streak/stats computed values
└── components/
    ├── TimerRing.vue            # SVG progress ring
    └── SettingsPanel.vue        # Slide-in settings drawer
```

For the IndexedDB schema, see [DB_DIAGRAM.md](./DB_DIAGRAM.md).  
For codebase notes for Claude Code, see [CLAUDE.md](./CLAUDE.md).

---

## Data & privacy

- All data is stored locally in your browser's IndexedDB under the database `tomato_db`
- Nothing is sent to any server
- Clearing browser site data will erase your session history and settings
- Sessions from the last 60 days are loaded on startup; older entries remain in the database but are not currently displayed

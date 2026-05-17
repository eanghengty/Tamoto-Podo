# CLAUDE.md — Podomo App

## Project overview
Pomodoro focus timer built with Vue 3 (Composition API) + Vite. All session and settings data is persisted in IndexedDB — no backend, no localStorage, no hardcoded seed data.

## Commands
```bash
npm run dev      # dev server on http://localhost:5198
npm run build    # production build → dist/
npm run preview  # preview the production build
```

## Architecture

### Entry points
- `index.html` — root HTML, mounts `#app`
- `src/main.js` — creates Vue app, imports global CSS, mounts to `#app`

### Key files
| File | Responsibility |
|---|---|
| `src/db.js` | Raw IndexedDB primitives (`openDB`, `getSetting`, `putSetting`, `addSession`, `getSessionsSince`) |
| `src/audio.js` | Web Audio chime engine (`playChime`, `resumeAudio`) — no external deps |
| `src/composables/useSettings.js` | Settings reactive ref, IndexedDB persistence watcher, CSS custom property theme switching |
| `src/composables/useTimer.js` | Drift-free RAF countdown, mode/remaining/filled computed values, tab title sync |
| `src/composables/useStats.js` | Session CRUD, today's log, streak, 14-day bars, focus minutes — all computed from real DB data |
| `src/components/TimerRing.vue` | SVG progress ring (track, 60 tick marks, gradient arc, head dot) — pure props, no side effects |
| `src/components/SettingsPanel.vue` | Slide-in settings drawer, v-model bound to settings object |
| `src/App.vue` | Layout, top bar, hero timer, stat rail, wires all composables together |
| `src/styles/global.css` | CSS custom properties (theme vars), body reset |

### Data flow
```
IndexedDB
  ↓ openDB() on mount
useSettings  →  settings ref  →  App.vue  →  SettingsPanel (v-model)
useSessions  →  allSessions ref  →  computed stats (todaySessions, streak, bars)
useTimer     →  remaining/filled  →  TimerRing, time display
```

### Timer design
The timer uses a wall-clock anchor (`endAt = Date.now() + remaining * 1000`) with `requestAnimationFrame` ticks. This prevents drift — pausing and resuming preserves the exact remaining time. The `onComplete` callback in `App.vue` handles: playing the chime, sending browser notification, saving the session to IndexedDB, then advancing to the next mode.

### IndexedDB schema
See `DB_DIAGRAM.md` for the full schema diagram.

### Theme
CSS custom properties (`--bg`, `--surf`, `--ink`, `--mute`, `--accent`, `--accent-ink`) are set by `useSettings.js` via `document.documentElement.style.setProperty`. Dark mode = navy/amber palette, light mode = warm parchment/amber. No CSS classes toggled — only var values change.

## Conventions
- Composables return plain reactive refs and computed values — no internal side effects beyond what is documented
- `db.js` functions are stateless except for the singleton `_db` handle (re-used after first open)
- Settings are persisted individually (one `putSetting` per key) on every deep change via `watch`
- Sessions are never deleted — the app queries the last 60 days on load and appends new entries
- `pomosInCycle` is stored as a settings key so it survives page reloads

# IndexedDB Schema — Podomo App

Database name: `tomato_db`  
Version: `1`

---

## Object Stores

### `sessions`

Stores every completed Pomodoro session (focus blocks and breaks).

| Field | Type | Description |
|---|---|---|
| `id` | `number` (auto-increment) | Primary key |
| `mode` | `"focus" \| "short" \| "long"` | Session type |
| `task` | `string` | Task label (focus sessions only; empty string for breaks) |
| `at` | `number` | Unix timestamp (ms) when the session completed |
| `duration` | `number` | Duration in seconds (e.g. 1500 for a 25-min focus block) |

**Indexes:**

| Index name | Key path | Unique |
|---|---|---|
| `at` | `at` | No |

The `at` index enables efficient range queries when loading the last 60 days or computing 14-day bar chart data without a full table scan.

---

### `settings`

Key-value store for all user preferences and persistent timer state.

| Field | Type | Description |
|---|---|---|
| `key` | `string` | Primary key — setting name |
| `value` | `any` | Setting value (boolean, number, or string) |

**Stored keys:**

| Key | Type | Default | Description |
|---|---|---|---|
| `focusMin` | `number` | `25` | Focus session duration in minutes |
| `shortMin` | `number` | `5` | Short break duration in minutes |
| `longMin` | `number` | `15` | Long break duration in minutes |
| `longEvery` | `number` | `4` | Number of focus sessions before a long break |
| `autoSwitch` | `boolean` | `true` | Automatically advance to next mode on completion |
| `autoStart` | `boolean` | `false` | Automatically start the next session |
| `sound` | `string` | `"bell"` | Alert sound: `bell`, `digital`, `soft`, or `silent` |
| `notify` | `boolean` | `true` | Enable browser notifications |
| `dark` | `boolean` | `true` | Dark mode (`true`) or light mode (`false`) |
| `pomosInCycle` | `number` | `0` | Focus sessions completed since last long break (persists across reloads) |

---

## Entity Diagram

```
┌─────────────────────────────────────────┐
│              sessions                   │
├──────────┬──────────────────────────────┤
│ id  (PK) │ autoIncrement integer        │
│ mode     │ "focus" | "short" | "long"  │
│ task     │ string                       │
│ at   (IX)│ timestamp ms                 │
│ duration │ seconds                      │
└──────────┴──────────────────────────────┘

┌─────────────────────────────────────────┐
│              settings                   │
├──────────┬──────────────────────────────┤
│ key (PK) │ string                       │
│ value    │ boolean | number | string    │
└──────────┴──────────────────────────────┘
```

---

## Query patterns

| Purpose | Store | Method |
|---|---|---|
| Load all settings on startup | `settings` | `get(key)` per key |
| Save a single setting | `settings` | `put({ key, value })` |
| Append a completed session | `sessions` | `add(session)` |
| Load last 60 days (stats + log) | `sessions` via `at` index | `getAll(IDBKeyRange.lowerBound(since))` |

---

## Notes

- Sessions are **append-only** — nothing is ever deleted or updated.
- The app loads the last **60 days** of sessions on mount. This is enough to compute:
  - Today's log and totals
  - 14-day bar chart
  - Streak (up to 60 consecutive days; edge cases beyond that are rare)
- All stats (streak, today count, focus minutes, bar heights) are **derived computed values** from `allSessions` — no denormalized counters stored in DB.

<script setup>
import { ref, computed, onMounted } from 'vue'
import TimerRing from './components/TimerRing.vue'
import SettingsPanel from './components/SettingsPanel.vue'
import { useSettings } from './composables/useSettings.js'
import { useTimer } from './composables/useTimer.js'
import { useSessions, formatHHMM, MODE_LABELS } from './composables/useSessions.js'
import { playChime, resumeAudio } from './audio.js'

// ── State ─────────────────────────────────────────────────────────────────────
const ready = ref(false)
const showSettings = ref(false)
const notifState = ref(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported')

const { settings, load: loadSettings } = useSettings()

// Sessions — pass focusMin as a computed ref for reactive focusMinsToday
const focusMinRef = computed(() => settings.value.focusMin)
const {
  todaySessions, totalToday, focusMinsToday, streak, streakBars, avgPerDay,
  load: loadSessions, save: saveSession, exportCSV,
} = useSessions(focusMinRef)

// Timer — callback fires when a session completes
async function onComplete(mode, task, durations) {
  playChime(settings.value.sound)

  if (settings.value.notify && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification(
        mode === 'focus' ? 'Focus block complete' : 'Break over',
        { body: mode === 'focus' ? 'Time for a break.' : 'Back to work?', silent: true }
      )
    } catch (_) {}
  }

  await saveSession({
    mode,
    task: mode === 'focus' ? task : '',
    at: Date.now(),
    duration: durations[mode],
  })

  if (!settings.value.autoSwitch) {
    timer.running.value = false
    timer.remaining.value = 0
    return
  }
  doAdvance(true)
}

const timer = useTimer(settings, onComplete)
const { mode, running, task, remaining, durations, filled, formattedTime, modeLabel, statusLabel } = timer

// ── Cycle tracking ────────────────────────────────────────────────────────────
const pomosInCycle = ref(settings.value.pomosInCycle ?? 0)

const cycleProgress = computed(() => {
  const c = pomosInCycle.value % settings.value.longEvery
  return c === 0 && pomosInCycle.value > 0 ? settings.value.longEvery : c
})

function doAdvance(didFinish) {
  let nextMode = 'focus'

  if (mode.value === 'focus') {
    if (didFinish) {
      pomosInCycle.value++
      settings.value.pomosInCycle = pomosInCycle.value
    }
    nextMode = pomosInCycle.value % settings.value.longEvery === 0 ? 'long' : 'short'
  } else {
    nextMode = 'focus'
    if (mode.value === 'long' && didFinish) {
      pomosInCycle.value = 0
      settings.value.pomosInCycle = 0
    }
  }

  timer.applyAdvance(nextMode)
  timer.scheduleAutoStart(nextMode)
}

// ── Notification ──────────────────────────────────────────────────────────────
const notifGranted = computed(() => notifState.value === 'granted')

function requestNotif() {
  if (typeof Notification === 'undefined') return
  Notification.requestPermission().then(p => { notifState.value = p })
}

// ── Mode switch / controls ─────────────────────────────────────────────────────
function switchMode(m) { timer.switchMode(m) }
function start() { resumeAudio(); timer.start() }
function pause() { timer.pause() }
function reset() { timer.reset() }
function skip() { timer.skip(doAdvance) }

// ── Init ──────────────────────────────────────────────────────────────────────
onMounted(async () => {
  await loadSettings()
  pomosInCycle.value = settings.value.pomosInCycle ?? 0
  timer.remaining.value = settings.value.focusMin * 60
  await loadSessions()
  ready.value = true

  setInterval(() => {
    if (typeof Notification !== 'undefined') notifState.value = Notification.permission
  }, 2000)
})
</script>

<template>
  <div v-if="ready" class="page">
    <!-- ── Top bar ── -->
    <header class="top">
      <div class="brand">
        <div class="brand-mark" />
        <div class="brand-text">
          <div class="brand-name">Tomato</div>
          <div class="brand-sub">Focus timer</div>
        </div>
      </div>

      <nav class="top-nav">
        <button :class="['pill', mode === 'focus' ? 'is-on' : '']" @click="switchMode('focus')">
          Focus <span class="pill-time">{{ settings.focusMin }}m</span>
        </button>
        <button :class="['pill', mode === 'short' ? 'is-on' : '']" @click="switchMode('short')">
          Short break <span class="pill-time">{{ settings.shortMin }}m</span>
        </button>
        <button :class="['pill', mode === 'long' ? 'is-on' : '']" @click="switchMode('long')">
          Long break <span class="pill-time">{{ settings.longMin }}m</span>
        </button>
      </nav>

      <div class="top-right">
        <button class="icon-btn" :class="{ 'is-active': notifGranted }"
                :title="`Notifications: ${notifState}`" @click="requestNotif">
          <svg width="16" height="16" viewBox="0 0 24 24"
               :fill="notifGranted ? 'currentColor' : 'none'"
               stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/>
            <path d="M10 20a2 2 0 0 0 4 0"/>
          </svg>
        </button>
        <button class="icon-btn" title="Toggle dark mode" @click="settings.dark = !settings.dark">
          <svg v-if="settings.dark" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <circle cx="12" cy="12" r="4"/>
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
          </svg>
          <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>
          </svg>
        </button>
        <button class="icon-btn" :class="{ 'is-active': showSettings }"
                title="Settings" @click="showSettings = !showSettings">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </button>
      </div>
    </header>

    <!-- ── Main grid ── -->
    <main class="main">
      <!-- Left: timer hero -->
      <section class="hero">
        <div class="task-row">
          <span class="task-prefix">Working on</span>
          <input
            class="task-input"
            v-model="task"
            :disabled="mode !== 'focus'"
            placeholder="What are you focusing on?"
          />
        </div>

        <div class="ring-wrap">
          <TimerRing :filled="filled" />
          <div class="ring-center">
            <div class="time">{{ formattedTime }}</div>
            <div class="time-sub">{{ statusLabel }} · {{ modeLabel.toLowerCase() }}</div>
          </div>
        </div>

        <div class="controls">
          <button class="ctl ctl-ghost" title="Reset" @click="reset">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>
            </svg>
          </button>
          <button v-if="!running" class="ctl ctl-primary" @click="start">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5v11l10-5.5z"/></svg>
            <span>Start</span>
          </button>
          <button v-else class="ctl ctl-primary is-running" @click="pause">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
              <rect x="3.5" y="2.5" width="3.5" height="11" rx="0.5"/>
              <rect x="9" y="2.5" width="3.5" height="11" rx="0.5"/>
            </svg>
            <span>Pause</span>
          </button>
          <button class="ctl ctl-ghost" title="Skip to next" @click="skip">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M5 4l10 8-10 8V4zM17 4h2v16h-2z"/>
            </svg>
          </button>
        </div>

        <div class="cycle">
          <span
            v-for="n in settings.longEvery" :key="n"
            :class="['cyc-dot', n <= cycleProgress ? 'on' : '']"
          />
          <span class="cyc-label">{{ cycleProgress }} / {{ settings.longEvery }} until long break</span>
        </div>
      </section>

      <!-- Right: stats + log -->
      <aside class="rail">
        <!-- Stat cards -->
        <div class="stat-row">
          <div class="stat stat-accent">
            <div class="stat-label">Today</div>
            <div class="stat-value">
              <span class="stat-num">{{ totalToday }}</span>
              <span class="stat-unit">pomos</span>
            </div>
          </div>
          <div class="stat">
            <div class="stat-label">Streak</div>
            <div class="stat-value">
              <span class="stat-num">{{ streak }}</span>
              <span class="stat-unit">days</span>
            </div>
          </div>
          <div class="stat">
            <div class="stat-label">Focus time</div>
            <div class="stat-value">
              <span class="stat-num">{{ focusMinsToday }}</span>
              <span class="stat-unit">min</span>
            </div>
          </div>
        </div>

        <!-- Session log -->
        <div class="card">
          <header class="card-h">
            <span>Today's sessions</span>
            <button class="link" @click="exportCSV(todaySessions)">Export CSV</button>
          </header>
          <ul class="log">
            <li v-if="todaySessions.length === 0" class="log-empty">
              No sessions yet — hit start.
            </li>
            <li v-for="s in todaySessions" :key="s.id" :class="['log-row', `mode-${s.mode}`]">
              <span class="log-dot" />
              <span class="log-time">{{ formatHHMM(s.at) }}</span>
              <span class="log-label">{{ MODE_LABELS[s.mode] }}</span>
              <span class="log-task">{{ s.task || (s.mode === 'long' ? 'Long break' : 'Break') }}</span>
            </li>
          </ul>
        </div>

        <!-- 14-day streak bars -->
        <div class="card mini-streak">
          <header class="card-h">
            <span>Last 14 days</span>
            <span class="card-h-sub">avg {{ avgPerDay }}/day</span>
          </header>
          <div class="streak-grid">
            <div v-for="(n, i) in streakBars" :key="i" class="bar-wrap" :title="`${n} pomos`">
              <div class="bar" :style="{ height: `${Math.min(100, n * 11)}%` }" />
              <div class="bar-lbl">{{ i === 13 ? 'T' : i === 12 ? 'Y' : '' }}</div>
            </div>
          </div>
        </div>
      </aside>
    </main>

    <!-- Settings panel -->
    <SettingsPanel
      v-if="showSettings"
      v-model="settings"
      @close="showSettings = false"
    />
  </div>

  <!-- Loading -->
  <div v-else class="loading">Loading…</div>
</template>

<style scoped>
/* Ambient background glow */
.page {
  position: relative; z-index: 1;
  min-height: 100vh;
  display: grid;
  grid-template-rows: auto 1fr;
  padding: 22px 28px;
  gap: 24px;
}
.page::before {
  content: "";
  position: fixed; inset: 0;
  background:
    radial-gradient(800px 500px at 18% 12%, color-mix(in oklab, var(--accent) 8%, transparent), transparent 60%),
    radial-gradient(900px 600px at 90% 100%, color-mix(in oklab, var(--accent) 5%, transparent), transparent 65%);
  pointer-events: none;
  z-index: -1;
}

/* ── Top bar ── */
.top {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 24px;
}
.brand { display: flex; align-items: center; gap: 12px; }
.brand-mark {
  width: 32px; height: 32px; border-radius: 9px; flex-shrink: 0;
  background: radial-gradient(circle at 30% 30%, color-mix(in oklab, var(--accent) 85%, white), var(--accent) 70%);
  box-shadow:
    inset 0 -8px 12px color-mix(in oklab, black 25%, transparent),
    0 0 0 1px color-mix(in oklab, var(--accent) 40%, transparent);
  position: relative;
}
.brand-mark::after {
  content: "";
  position: absolute; top: -3px; right: 7px;
  width: 10px; height: 6px;
  border-radius: 50% 50% 30% 30% / 80% 80% 20% 20%;
  background: color-mix(in oklab, green 40%, var(--ink));
  transform: rotate(-20deg);
}
.brand-text { line-height: 1.1; }
.brand-name { font-weight: 700; font-size: 15px; letter-spacing: -0.01em; }
.brand-sub { font-size: 11px; color: var(--mute); margin-top: 1px; }

.top-nav {
  display: flex; gap: 6px;
  background: color-mix(in oklab, var(--surf) 70%, transparent);
  padding: 5px; border-radius: 999px;
  border: 1px solid color-mix(in oklab, var(--ink) 8%, transparent);
}
.pill {
  appearance: none; border: 0; background: transparent;
  color: color-mix(in oklab, var(--ink) 72%, transparent);
  padding: 8px 16px; border-radius: 999px;
  font-size: 13px; font-weight: 500; cursor: pointer;
  display: inline-flex; align-items: baseline; gap: 7px;
  transition: background .15s, color .15s;
}
.pill:hover { color: var(--ink); }
.pill.is-on { background: var(--accent); color: var(--accent-ink); font-weight: 600; }
.pill-time {
  font-family: "IBM Plex Mono", monospace;
  font-size: 11px; opacity: .7; font-weight: 400;
}
.pill.is-on .pill-time { opacity: .8; }

.top-right { display: flex; gap: 8px; justify-self: end; }
.icon-btn {
  appearance: none; border: 0;
  width: 36px; height: 36px; border-radius: 10px;
  background: color-mix(in oklab, var(--surf) 70%, transparent);
  border: 1px solid color-mix(in oklab, var(--ink) 8%, transparent);
  color: color-mix(in oklab, var(--ink) 80%, transparent);
  cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
  transition: background .15s, color .15s;
}
.icon-btn:hover { background: color-mix(in oklab, var(--surf) 100%, transparent); color: var(--ink); }
.icon-btn.is-active { color: var(--accent); }

/* ── Main grid ── */
.main {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(380px, 1fr);
  gap: 28px; min-height: 0;
}

/* ── Hero ── */
.hero {
  background: linear-gradient(180deg,
    color-mix(in oklab, var(--surf) 90%, transparent),
    color-mix(in oklab, var(--surf) 60%, transparent));
  border: 1px solid color-mix(in oklab, var(--ink) 7%, transparent);
  border-radius: var(--radius-lg);
  padding: 36px 36px 32px;
  display: flex; flex-direction: column; align-items: center; gap: 24px;
  position: relative; overflow: hidden;
}
.hero::before {
  content: ""; position: absolute; inset: 0;
  background: radial-gradient(600px 400px at 50% 0%,
    color-mix(in oklab, var(--accent) 8%, transparent), transparent 60%);
  pointer-events: none;
}

.task-row {
  display: flex; align-items: center; gap: 12px;
  width: 100%; max-width: 520px;
  background: color-mix(in oklab, var(--bg) 50%, transparent);
  border: 1px solid color-mix(in oklab, var(--ink) 8%, transparent);
  border-radius: 999px; padding: 8px 16px 8px 18px;
  position: relative; z-index: 1;
}
.task-prefix { font-size: 12px; color: var(--mute); letter-spacing: 0.02em; text-transform: uppercase; font-weight: 500; }
.task-input {
  flex: 1; appearance: none; border: 0; background: transparent;
  color: var(--ink); font: 500 14px/1.4 "IBM Plex Sans", sans-serif;
  outline: 0; padding: 4px 0;
}
.task-input::placeholder { color: color-mix(in oklab, var(--mute) 80%, transparent); }
.task-input:disabled { opacity: .5; }

.ring-wrap {
  position: relative; width: 400px; height: 400px;
  display: flex; align-items: center; justify-content: center;
}
.ring-center {
  position: absolute; inset: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  pointer-events: none;
}
.time {
  font-family: "IBM Plex Mono", monospace;
  font-weight: 300; font-size: 92px; letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums; line-height: 1; color: var(--ink);
  text-shadow: 0 1px 0 color-mix(in oklab, black 20%, transparent);
}
.time-sub {
  margin-top: 12px; font-size: 12px;
  text-transform: uppercase; letter-spacing: 0.18em; color: var(--mute); font-weight: 500;
}

.controls {
  display: flex; align-items: center; gap: 14px;
  position: relative; z-index: 1;
}
.ctl {
  appearance: none; border: 0; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  transition: transform .12s ease, background .15s, color .15s, box-shadow .15s;
}
.ctl:active { transform: translateY(1px); }
.ctl-ghost {
  width: 48px; height: 48px; border-radius: 14px;
  background: color-mix(in oklab, var(--bg) 60%, transparent);
  border: 1px solid color-mix(in oklab, var(--ink) 10%, transparent);
  color: color-mix(in oklab, var(--ink) 75%, transparent);
}
.ctl-ghost:hover { color: var(--ink); background: color-mix(in oklab, var(--bg) 80%, transparent); }
.ctl-primary {
  height: 56px; min-width: 156px; padding: 0 28px; border-radius: 16px;
  background: var(--accent); color: var(--accent-ink);
  font-weight: 600; font-size: 15px; letter-spacing: 0.01em;
  box-shadow:
    0 1px 0 color-mix(in oklab, white 35%, transparent) inset,
    0 -2px 0 color-mix(in oklab, black 18%, transparent) inset,
    0 8px 20px -8px color-mix(in oklab, var(--accent) 70%, transparent);
}
.ctl-primary:hover {
  box-shadow:
    0 1px 0 color-mix(in oklab, white 40%, transparent) inset,
    0 -2px 0 color-mix(in oklab, black 20%, transparent) inset,
    0 12px 28px -8px color-mix(in oklab, var(--accent) 80%, transparent);
}
.ctl-primary.is-running {
  background: color-mix(in oklab, var(--accent) 30%, var(--surf));
  color: var(--ink);
}

.cycle { display: flex; align-items: center; gap: 10px; position: relative; z-index: 1; }
.cyc-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: color-mix(in oklab, var(--ink) 14%, transparent);
  transition: background .2s;
}
.cyc-dot.on { background: var(--accent); box-shadow: 0 0 0 3px color-mix(in oklab, var(--accent) 18%, transparent); }
.cyc-label { margin-left: 8px; font-size: 12px; color: var(--mute); letter-spacing: 0.04em; }

/* ── Rail ── */
.rail { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.stat-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.stat {
  background: color-mix(in oklab, var(--surf) 80%, transparent);
  border: 1px solid color-mix(in oklab, var(--ink) 7%, transparent);
  border-radius: var(--radius); padding: 14px 16px 16px;
}
.stat-accent {
  background: linear-gradient(180deg,
    color-mix(in oklab, var(--accent) 18%, var(--surf)),
    color-mix(in oklab, var(--accent) 8%, var(--surf)));
  border-color: color-mix(in oklab, var(--accent) 22%, transparent);
}
.stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--mute); font-weight: 500; }
.stat-accent .stat-label { color: color-mix(in oklab, var(--ink) 70%, transparent); }
.stat-value { display: flex; align-items: baseline; gap: 6px; margin-top: 6px; }
.stat-num {
  font-family: "IBM Plex Mono", monospace;
  font-weight: 400; font-size: 32px; letter-spacing: -0.03em; line-height: 1; color: var(--ink);
}
.stat-accent .stat-num { color: var(--accent); }
.stat-unit { font-size: 12px; color: var(--mute); }

.card {
  background: color-mix(in oklab, var(--surf) 80%, transparent);
  border: 1px solid color-mix(in oklab, var(--ink) 7%, transparent);
  border-radius: var(--radius); padding: 14px 16px 12px;
  min-height: 0; display: flex; flex-direction: column;
}
.card-h {
  display: flex; justify-content: space-between; align-items: baseline;
  font-size: 12px; color: var(--mute);
  text-transform: uppercase; letter-spacing: 0.12em; font-weight: 500;
  padding-bottom: 10px;
  border-bottom: 1px solid color-mix(in oklab, var(--ink) 6%, transparent);
}
.card-h-sub { text-transform: none; letter-spacing: 0.02em; font-family: "IBM Plex Mono", monospace; }
.link {
  appearance: none; border: 0; background: transparent;
  color: var(--accent); font-size: 11px; letter-spacing: 0.06em;
  text-transform: uppercase; cursor: pointer; font-weight: 600;
}
.link:hover { text-decoration: underline; }

.log {
  list-style: none; padding: 0; margin: 8px 0 0;
  display: flex; flex-direction: column;
  max-height: 320px; overflow-y: auto; scrollbar-width: thin;
}
.log::-webkit-scrollbar { width: 6px; }
.log::-webkit-scrollbar-thumb {
  background: color-mix(in oklab, var(--ink) 12%, transparent); border-radius: 3px;
}
.log-row {
  display: grid;
  grid-template-columns: 14px 52px 92px 1fr;
  align-items: center; gap: 10px; padding: 9px 2px;
  font-size: 13px;
  border-bottom: 1px solid color-mix(in oklab, var(--ink) 4%, transparent);
}
.log-row:last-child { border-bottom: 0; }
.log-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
.log-row.mode-short .log-dot { background: color-mix(in oklab, var(--accent) 30%, var(--mute)); }
.log-row.mode-long  .log-dot { background: var(--mute); }
.log-time { font-family: "IBM Plex Mono", monospace; font-size: 12px; color: var(--mute); }
.log-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--mute); }
.log-row.mode-focus .log-label { color: var(--accent); }
.log-task { color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.log-row.mode-short .log-task,
.log-row.mode-long  .log-task { color: var(--mute); font-style: italic; }
.log-empty { color: var(--mute); padding: 16px 0; font-size: 13px; }

/* Streak bars */
.mini-streak { min-height: 0; }
.streak-grid {
  display: grid; grid-template-columns: repeat(14, 1fr);
  gap: 4px; height: 80px; margin-top: 14px; align-items: end;
}
.bar-wrap {
  height: 100%; display: flex; flex-direction: column;
  align-items: stretch; justify-content: end; position: relative;
}
.bar {
  width: 100%;
  background: linear-gradient(180deg,
    color-mix(in oklab, var(--accent) 85%, transparent),
    color-mix(in oklab, var(--accent) 40%, transparent));
  border-radius: 3px; min-height: 4px;
}
.bar-wrap:nth-last-child(-n+2) .bar {
  background: linear-gradient(180deg, var(--accent), color-mix(in oklab, var(--accent) 60%, transparent));
}
.bar-lbl {
  position: absolute; bottom: -16px;
  width: 100%; text-align: center;
  font-size: 10px; color: var(--mute);
  font-family: "IBM Plex Mono", monospace;
}

/* Loading */
.loading {
  position: fixed; inset: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 13px; color: var(--mute);
  letter-spacing: 0.08em; text-transform: uppercase;
}

/* Responsive */
@media (max-width: 1100px) {
  .main { grid-template-columns: 1fr; }
  .ring-wrap { width: 340px; height: 340px; }
  .time { font-size: 72px; }
  .top { grid-template-columns: 1fr auto; }
  .top-right { display: none; }
}
</style>

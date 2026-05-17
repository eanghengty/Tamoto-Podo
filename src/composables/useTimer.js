import { ref, computed, watch, watchEffect, onUnmounted } from 'vue'

const LABELS = { focus: 'Focus', short: 'Short break', long: 'Long break' }

export function fmt(s) {
  s = Math.max(0, Math.round(s))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function useTimer(settings, onComplete) {
  const mode = ref('focus')
  const running = ref(false)
  const task = ref('')
  const remaining = ref(settings.value.focusMin * 60)
  let endAt = null
  let rafId = null

  const durations = computed(() => ({
    focus: settings.value.focusMin * 60,
    short: settings.value.shortMin * 60,
    long:  settings.value.longMin  * 60,
  }))

  const totalDuration = computed(() => durations.value[mode.value] || 1)

  const filled = computed(() =>
    1 - Math.max(0, Math.min(1, remaining.value / totalDuration.value))
  )

  const formattedTime = computed(() => fmt(remaining.value))

  const modeLabel = computed(() => LABELS[mode.value] || mode.value)

  const statusLabel = computed(() => {
    if (running.value) return 'in progress'
    if (remaining.value <= 0) return 'complete'
    return 'ready'
  })

  // Reset remaining when mode or duration changes (not while running)
  watch(
    [mode, () => durations.value.focus, () => durations.value.short, () => durations.value.long],
    () => { if (!running.value) remaining.value = durations.value[mode.value] }
  )

  // Tab title
  watchEffect(() => {
    document.title = `${formattedTime.value} · ${modeLabel.value} — Tomato`
  })

  function tick() {
    const left = Math.max(0, (endAt - Date.now()) / 1000)
    remaining.value = left
    if (left <= 0) { onComplete(mode.value, task.value, durations.value); return }
    rafId = requestAnimationFrame(tick)
  }

  function start() {
    if (running.value) return
    endAt = Date.now() + remaining.value * 1000
    running.value = true
    rafId = requestAnimationFrame(tick)
  }

  function pause() {
    if (!running.value) return
    cancelAnimationFrame(rafId)
    running.value = false
  }

  function reset() {
    pause()
    remaining.value = totalDuration.value
  }

  function skip(advance) {
    pause()
    advance(mode, remaining, durations, false)
  }

  function applyAdvance(nextMode) {
    mode.value = nextMode
    remaining.value = durations.value[nextMode]
  }

  function scheduleAutoStart(nextMode) {
    if (settings.value.autoSwitch && settings.value.autoStart) {
      setTimeout(() => {
        endAt = Date.now() + durations.value[nextMode] * 1000
        running.value = true
        rafId = requestAnimationFrame(tick)
      }, 100)
    } else {
      running.value = false
    }
  }

  function switchMode(m) {
    pause()
    mode.value = m
    remaining.value = durations.value[m]
  }

  onUnmounted(() => cancelAnimationFrame(rafId))

  return {
    mode, running, task, remaining,
    durations, filled, formattedTime, modeLabel, statusLabel,
    start, pause, reset, skip, switchMode, applyAdvance, scheduleAutoStart,
  }
}

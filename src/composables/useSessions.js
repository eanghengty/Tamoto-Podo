import { ref, computed } from 'vue'
import { openDB, addSession, getSessionsSince } from '../db.js'

const SIXTY_DAYS = 60 * 24 * 60 * 60 * 1000

function todayStart() {
  const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime()
}

function dayKey(d) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

function computeStreak(sessions) {
  const focusDays = new Set(
    sessions.filter(s => s.mode === 'focus').map(s => dayKey(new Date(s.at)))
  )
  const today = dayKey(new Date())
  const yesterday = dayKey(new Date(Date.now() - 86400000))
  if (!focusDays.has(today) && !focusDays.has(yesterday)) return 0

  let streak = 0
  const startOffset = focusDays.has(today) ? 0 : 1
  for (let i = startOffset; i <= 365; i++) {
    if (focusDays.has(dayKey(new Date(Date.now() - i * 86400000)))) streak++
    else break
  }
  return streak
}

function computeBars(sessions) {
  const bars = Array(14).fill(0)
  const todayMs = todayStart()
  sessions.filter(s => s.mode === 'focus').forEach(s => {
    const diff = Math.floor((todayMs - new Date(s.at).setHours(0, 0, 0, 0)) / 86400000)
    if (diff >= 0 && diff < 14) bars[13 - diff]++
  })
  return bars
}

export function formatHHMM(ms) {
  const d = new Date(ms)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export const MODE_LABELS = { focus: 'Focus', short: 'Short break', long: 'Long break' }

export function useSessions(focusMin) {
  const allSessions = ref([])
  let db = null

  async function load() {
    db = await openDB()
    allSessions.value = await getSessionsSince(db, Date.now() - SIXTY_DAYS)
  }

  async function save(session) {
    if (!db) return
    const id = await addSession(db, session)
    allSessions.value = await getSessionsSince(db, Date.now() - SIXTY_DAYS)
    return id
  }

  const todaySessions = computed(() => {
    const start = todayStart()
    return allSessions.value.filter(s => s.at >= start).sort((a, b) => b.at - a.at)
  })

  const totalToday = computed(() => todaySessions.value.filter(s => s.mode === 'focus').length)

  const focusMinsToday = computed(() => totalToday.value * focusMin.value)

  const streak = computed(() => computeStreak(allSessions.value))

  const streakBars = computed(() => computeBars(allSessions.value))

  const avgPerDay = computed(() => {
    const total = streakBars.value.reduce((s, n) => s + n, 0)
    return (total / 14).toFixed(1)
  })

  function exportCSV(sessions) {
    const rows = [['timestamp', 'mode', 'task']]
    sessions.forEach(s => rows.push([
      new Date(s.at).toISOString(),
      s.mode,
      (s.task || '').replace(/,/g, ' '),
    ]))
    const blob = new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tomato-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return {
    allSessions, todaySessions, totalToday, focusMinsToday,
    streak, streakBars, avgPerDay,
    load, save, exportCSV,
  }
}

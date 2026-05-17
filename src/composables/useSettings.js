import { ref, watch, watchEffect } from 'vue'
import { openDB, getSetting, putSetting } from '../db.js'

export const DEFAULTS = {
  focusMin: 25,
  shortMin: 5,
  longMin: 15,
  longEvery: 4,
  autoSwitch: true,
  autoStart: false,
  sound: 'bell',
  notify: true,
  dark: true,
  pomosInCycle: 0,
}

const DARK_THEME = {
  '--bg': '#0F1B2D', '--surf': '#172539', '--ink': '#F4ECDD',
  '--mute': '#7E8AA3', '--accent': '#E8A020', '--accent-ink': '#0F1B2D',
}
const LIGHT_THEME = {
  '--bg': '#F4ECDD', '--surf': '#FBF6EB', '--ink': '#0F1B2D',
  '--mute': '#5B6580', '--accent': '#B8771A', '--accent-ink': '#FBF6EB',
}

export function useSettings() {
  const settings = ref({ ...DEFAULTS })
  let db = null

  async function load() {
    db = await openDB()
    for (const key of Object.keys(DEFAULTS)) {
      const val = await getSetting(db, key)
      if (val !== undefined) settings.value[key] = val
    }
  }

  async function save(key, value) {
    if (!db) return
    await putSetting(db, key, value)
  }

  watch(settings, (val) => {
    for (const [key, value] of Object.entries(val)) save(key, value)
  }, { deep: true })

  watchEffect(() => {
    const theme = settings.value.dark ? DARK_THEME : LIGHT_THEME
    const r = document.documentElement.style
    for (const [prop, val] of Object.entries(theme)) r.setProperty(prop, val)
  })

  return { settings, load, save }
}

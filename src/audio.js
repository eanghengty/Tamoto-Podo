let _ac = null
const getAC = () => (_ac ??= new (window.AudioContext || window.webkitAudioContext)())

export function resumeAudio() {
  try { getAC().resume() } catch (_) {}
}

export function playChime(kind) {
  if (kind === 'silent') return
  try {
    const c = getAC()
    if (c.state === 'suspended') c.resume()
    const now = c.currentTime
    const out = c.createGain()
    out.gain.value = 0.0001
    out.connect(c.destination)

    if (kind === 'bell') {
      ;[880, 1318.5].forEach((f, i) => {
        const o = c.createOscillator(), g = c.createGain()
        o.type = 'sine'; o.frequency.value = f
        g.gain.setValueAtTime(0.0001, now + i * 0.08)
        g.gain.exponentialRampToValueAtTime(0.35, now + i * 0.08 + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 1.4)
        o.connect(g); g.connect(out)
        o.start(now + i * 0.08); o.stop(now + i * 0.08 + 1.5)
      })
      out.gain.value = 0.5
    } else if (kind === 'digital') {
      for (let i = 0; i < 3; i++) {
        const o = c.createOscillator(), g = c.createGain()
        o.type = 'square'; o.frequency.value = 880
        const t = now + i * 0.18
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.18, t + 0.01)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12)
        o.connect(g); g.connect(out)
        o.start(t); o.stop(t + 0.13)
      }
      out.gain.value = 0.6
    } else if (kind === 'soft') {
      const o = c.createOscillator(), g = c.createGain()
      o.type = 'sine'; o.frequency.value = 523.25
      g.gain.setValueAtTime(0.0001, now)
      g.gain.exponentialRampToValueAtTime(0.32, now + 0.15)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.6)
      o.connect(g); g.connect(out)
      o.start(now); o.stop(now + 1.7)
      out.gain.value = 0.55
    }
  } catch (_) {}
}

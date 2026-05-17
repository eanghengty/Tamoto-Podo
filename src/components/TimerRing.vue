<script setup>
import { computed } from 'vue'

const props = defineProps({
  filled: { type: Number, required: true }, // 0 = empty, 1 = full
})

const R = 168
const C = 2 * Math.PI * R

const ticks = computed(() =>
  Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2
    const r1 = R - 22
    const r2 = R - (i % 5 === 0 ? 32 : 28)
    return {
      x1: 200 + r1 * Math.cos(a), y1: 200 + r1 * Math.sin(a),
      x2: 200 + r2 * Math.cos(a), y2: 200 + r2 * Math.sin(a),
      major: i % 5 === 0,
    }
  })
)

const dash = computed(() => C * props.filled)
const head = computed(() => {
  const f = props.filled
  return {
    show: f > 0.005 && f < 0.995,
    cx: 200 + R * Math.cos(-Math.PI / 2 + f * Math.PI * 2),
    cy: 200 + R * Math.sin(-Math.PI / 2 + f * Math.PI * 2),
  }
})
</script>

<template>
  <svg viewBox="0 0 400 400" width="400" height="400" aria-hidden="true" class="ring">
    <defs>
      <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.95" />
        <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.65" />
      </linearGradient>
    </defs>

    <!-- Track -->
    <circle cx="200" cy="200" :r="R" fill="none"
            stroke="var(--ink)" stroke-opacity="0.08" stroke-width="14" />

    <!-- Tick marks -->
    <line v-for="(t, i) in ticks" :key="i"
          :x1="t.x1" :y1="t.y1" :x2="t.x2" :y2="t.y2"
          stroke="var(--ink)"
          :stroke-opacity="t.major ? 0.25 : 0.1"
          :stroke-width="t.major ? 1.5 : 1" />

    <!-- Progress arc -->
    <circle cx="200" cy="200" :r="R" fill="none"
            stroke="url(#ring-grad)" stroke-width="14" stroke-linecap="round"
            :stroke-dasharray="`${dash} ${C}`"
            transform="rotate(-90 200 200)"
            style="transition: stroke-dasharray 0.3s linear" />

    <!-- Head dot -->
    <circle v-if="head.show"
            :cx="head.cx" :cy="head.cy"
            r="7" fill="var(--accent)" stroke="var(--bg)" stroke-width="3" />
  </svg>
</template>

<style scoped>
.ring { display: block; }
</style>

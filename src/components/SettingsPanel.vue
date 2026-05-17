<script setup>
import { playChime } from '../audio.js'

const props = defineProps({
  modelValue: { type: Object, required: true },
})
const emit = defineEmits(['update:modelValue', 'close'])

function update(key, value) {
  emit('update:modelValue', { ...props.modelValue, [key]: value })
}

function previewSound(e) {
  playChime(e.target.value)
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <aside class="panel">
      <div class="panel-header">
        <span>Settings</span>
        <button class="close-btn" @click="emit('close')">✕</button>
      </div>

      <div class="panel-body">
        <!-- Theme -->
        <p class="section-label">Theme</p>
        <div class="row">
          <span class="label">Dark mode</span>
          <button class="toggle" :data-on="modelValue.dark ? '1' : '0'"
                  @click="update('dark', !modelValue.dark)">
            <i />
          </button>
        </div>

        <!-- Durations -->
        <p class="section-label">Durations</p>
        <div class="slider-group">
          <div class="row">
            <span class="label">Focus</span>
            <span class="val">{{ modelValue.focusMin }}m</span>
          </div>
          <input class="slider" type="range" min="5" max="90" step="5"
                 :value="modelValue.focusMin"
                 @input="update('focusMin', +$event.target.value)" />
        </div>
        <div class="slider-group">
          <div class="row">
            <span class="label">Short break</span>
            <span class="val">{{ modelValue.shortMin }}m</span>
          </div>
          <input class="slider" type="range" min="1" max="30" step="1"
                 :value="modelValue.shortMin"
                 @input="update('shortMin', +$event.target.value)" />
        </div>
        <div class="slider-group">
          <div class="row">
            <span class="label">Long break</span>
            <span class="val">{{ modelValue.longMin }}m</span>
          </div>
          <input class="slider" type="range" min="5" max="60" step="5"
                 :value="modelValue.longMin"
                 @input="update('longMin', +$event.target.value)" />
        </div>
        <div class="slider-group">
          <div class="row">
            <span class="label">Long break every</span>
            <span class="val">{{ modelValue.longEvery }} pomos</span>
          </div>
          <input class="slider" type="range" min="2" max="8" step="1"
                 :value="modelValue.longEvery"
                 @input="update('longEvery', +$event.target.value)" />
        </div>

        <!-- Behavior -->
        <p class="section-label">Behavior</p>
        <div class="row">
          <span class="label">Auto-switch mode</span>
          <button class="toggle" :data-on="modelValue.autoSwitch ? '1' : '0'"
                  @click="update('autoSwitch', !modelValue.autoSwitch)">
            <i />
          </button>
        </div>
        <div class="row">
          <span class="label">Auto-start next</span>
          <button class="toggle" :data-on="modelValue.autoStart ? '1' : '0'"
                  @click="update('autoStart', !modelValue.autoStart)">
            <i />
          </button>
        </div>

        <!-- Alert -->
        <p class="section-label">Alert</p>
        <div class="row">
          <span class="label">Sound</span>
          <select class="select" :value="modelValue.sound"
                  @change="e => { update('sound', e.target.value); previewSound(e) }">
            <option value="bell">Bell</option>
            <option value="digital">Digital</option>
            <option value="soft">Soft</option>
            <option value="silent">Silent</option>
          </select>
        </div>
        <div class="row">
          <span class="label">Notifications</span>
          <button class="toggle" :data-on="modelValue.notify ? '1' : '0'"
                  @click="update('notify', !modelValue.notify)">
            <i />
          </button>
        </div>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 200;
  background: color-mix(in oklab, black 50%, transparent);
  backdrop-filter: blur(4px);
  display: flex; justify-content: flex-end;
}
.panel {
  width: 320px; height: 100%;
  background: var(--surf);
  border-left: 1px solid color-mix(in oklab, var(--ink) 10%, transparent);
  display: flex; flex-direction: column;
  overflow-y: auto;
  animation: slideIn 0.2s ease;
}
@keyframes slideIn {
  from { transform: translateX(100%); }
  to   { transform: translateX(0); }
}
.panel-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 20px 16px;
  border-bottom: 1px solid color-mix(in oklab, var(--ink) 8%, transparent);
  font-weight: 600; font-size: 15px;
  flex-shrink: 0;
}
.close-btn {
  appearance: none; border: 0;
  width: 28px; height: 28px; border-radius: 8px;
  background: color-mix(in oklab, var(--ink) 8%, transparent);
  color: var(--mute); cursor: pointer; font-size: 13px;
  display: flex; align-items: center; justify-content: center;
  transition: background .15s, color .15s;
}
.close-btn:hover { background: color-mix(in oklab, var(--ink) 14%, transparent); color: var(--ink); }

.panel-body { padding: 16px 20px 24px; display: flex; flex-direction: column; gap: 14px; }

.section-label {
  margin: 4px 0 0;
  font-size: 10px; font-weight: 600; letter-spacing: 0.1em;
  text-transform: uppercase; color: var(--mute);
}
.section-label:first-child { margin-top: 0; }

.row { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 13px; }
.label { color: var(--ink); font-weight: 500; }
.val { font-family: "IBM Plex Mono", monospace; font-size: 12px; color: var(--accent); }

.slider-group { display: flex; flex-direction: column; gap: 6px; }
.slider {
  width: 100%; appearance: none; height: 4px;
  border-radius: 999px;
  background: color-mix(in oklab, var(--ink) 15%, transparent);
  outline: none;
}
.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px; height: 14px; border-radius: 50%;
  background: var(--accent); cursor: pointer;
  box-shadow: 0 1px 3px color-mix(in oklab, black 30%, transparent);
}
.slider::-moz-range-thumb {
  width: 14px; height: 14px; border-radius: 50%;
  background: var(--accent); border: 0; cursor: pointer;
}

.toggle {
  position: relative; width: 36px; height: 20px;
  border: 0; border-radius: 999px;
  background: color-mix(in oklab, var(--ink) 16%, transparent);
  transition: background .15s; cursor: pointer; padding: 0; flex-shrink: 0;
}
.toggle[data-on="1"] { background: var(--accent); }
.toggle i {
  position: absolute; top: 3px; left: 3px;
  width: 14px; height: 14px; border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px color-mix(in oklab, black 25%, transparent);
  transition: transform .15s; pointer-events: none;
}
.toggle[data-on="1"] i { transform: translateX(16px); }

.select {
  appearance: none; border: 0;
  background: color-mix(in oklab, var(--bg) 70%, transparent);
  border: 1px solid color-mix(in oklab, var(--ink) 12%, transparent);
  color: var(--ink);
  font: 500 13px/1 "IBM Plex Sans", sans-serif;
  padding: 6px 28px 6px 10px; border-radius: 8px; cursor: pointer;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'><path fill='rgba(200,200,200,.7)' d='M0 0h10L5 6z'/></svg>");
  background-repeat: no-repeat;
  background-position: right 8px center;
}
</style>

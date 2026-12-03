<!-- 🐾 น้องหยุ่นๆ: ลากขึ้นลงได้ ปล่อยแล้วเด้งกลับ · แตะเฉยๆ = ลูบ (emit tap) · ดึงแรงแล้วปล่อย emit fling -->
<template>
  <button type="button" class="toy" aria-label="ลูบหรือลากคู่หู" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @click="key">
    <span ref="el" class="toy-in"><CompanionFigure ref="fig" :ckey="ckey" :star="star" :scale="scale" /></span>
  </button>
</template>

<script setup>
import { ref, onBeforeUnmount } from 'vue'
import CompanionFigure from './CompanionFigure.vue'

const props = defineProps({ ckey: { type: String, required: true }, star: { type: Number, default: 1 }, scale: { type: Number, default: 2.6 } })
const emit = defineEmits(['tap', 'fling'])
const el = ref(null), fig = ref(null)
defineExpose({ joy: (n) => fig.value?.joy(n) })
const MAX = 70
// ยิ่งดึงไกลยิ่งหนืด
const rubber = (d, m) => m * (1 - Math.exp(-Math.abs(d) / m)) * Math.sign(d)
let held = false, id = 0, sx = 0, sy = 0, far = 0, x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, raf = 0, last = 0
function paint() {
  // ขึ้น = ยืดตัวผอม · ลง = แบนอ้วน (ปริมาตรเท่าเดิม)
  const s = Math.max(0.62, Math.min(1.42, 1 - y / 165))
  if (el.value) el.value.style.transform = `translate(${x.toFixed(1)}px, ${(y * 0.55).toFixed(1)}px) rotate(${(x * 0.18).toFixed(2)}deg) scale(${(1 / Math.sqrt(s)).toFixed(3)}, ${s.toFixed(3)})`
}
function tick(t) {
  const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t
  if (!held) { tx = 0; ty = 0 }
  const k = held ? 900 : 260, c = held ? 52 : 9   // ปล่อยแล้วหน่วงน้อย = เด้งหลายที
  vx += (-(x - tx) * k - vx * c) * dt; vy += (-(y - ty) * k - vy * c) * dt
  x += vx * dt; y += vy * dt
  paint()
  if (!held && Math.abs(x) + Math.abs(y) < 0.3 && Math.abs(vx) + Math.abs(vy) < 4) { x = y = vx = vy = 0; paint(); raf = 0; return }
  raf = requestAnimationFrame(tick)
}
function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } }
function down(e) {
  if (held) return
  held = true; id = e.pointerId; sx = e.clientX; sy = e.clientY; far = 0
  e.currentTarget.setPointerCapture?.(id); run()
}
function move(e) {
  if (!held || e.pointerId !== id) return
  const dx = e.clientX - sx, dy = e.clientY - sy
  far = Math.max(far, Math.hypot(dx, dy)); tx = rubber(dx, 26); ty = rubber(dy, MAX)
}
function up(e) {
  if (!held || e.pointerId !== id) return
  held = false; run()
  if (e.type === 'pointercancel') return
  if (far < 8) { vy -= 260; emit('tap') } else if (far > 45) emit('fling')
}
function key(e) { if (e.detail === 0) { vy -= 260; run(); emit('tap') } }   // คีย์บอร์ด
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<style scoped>
.toy { display: flex; justify-content: center; padding: 0; border: 0; background: none; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
.toy:active { cursor: grabbing; }
.toy-in { display: block; transform-origin: 50% 76%; will-change: transform; }
</style>

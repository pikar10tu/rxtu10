<!-- ✨ เทพธิดาประทานพร (ขอพรรายวัน): ฟ้ามืด → ลำแสงหมุน → เทพธิดาลอยลง → แสงระเบิด + เหรียญเด้ง + ตัวเลขวิ่ง → emit done
     ข้อมูลบันทึกเสร็จก่อนแล้ว ตรงนี้แค่ฉาก · แตะ = ข้าม (หลัง 1 วิ กันแตะพลาด) -->
<template>
  <Teleport to="body">
    <div class="wc" role="dialog" aria-modal="true" aria-label="เทพธิดาประทานพร" @click="skip">
      <div class="wc-rays" aria-hidden="true"></div><div class="wc-rays two" aria-hidden="true"></div>
      <div class="wc-beam" aria-hidden="true"></div>
      <div class="wc-god"><div class="wc-halo" aria-hidden="true"></div><DollFigure :eq="NPCS.goddess.eq" :scale="5" :aura="false" label="เทพธิดา" /></div>
      <canvas ref="cv" class="wc-cv" aria-hidden="true"></canvas>
      <div v-if="flash" class="wc-flash" aria-hidden="true"></div>
      <div v-if="burst" class="wc-gain"><small>พรของเจ้าในวันนี้</small><b><Emoji char="🪙" /> +{{ shown.toLocaleString() }}</b></div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import DollFigure from '../doll/DollFigure.vue'
import Emoji from '../shared/Emoji.vue'
import { NPCS } from '../../data/parkQuests.js'
import { chime } from '../../utils/focusAudio.js'

const props = defineProps({ gain: { type: Number, required: true } })
const emit = defineEmits(['done'])
const cv = ref(null), burst = ref(false), flash = ref(false), shown = ref(0)
const T_BURST = 2000, T_END = 5200
let raf = 0, t0 = 0, ended = false, ps = [], W = 0, H = 0
function end() { if (ended) return; ended = true; cancelAnimationFrame(raf); emit('done') }
function skip() { const t = performance.now() - t0; if (t > 1000 && !burst.value) t0 -= T_BURST - t; else if (burst.value && t > T_BURST + 900) end() }
const COL = ['#fff6c8', '#ffd84d', '#ffb3d9', '#b9e6ff', '#d9c4ff']
function size() {
  const d = Math.min(2, devicePixelRatio || 1)
  W = innerWidth; H = innerHeight
  cv.value.width = W * d; cv.value.height = H * d
  cv.value.getContext('2d').setTransform(d, 0, 0, d, 0, 0)
}
function pop() {
  burst.value = true; flash.value = true; chime('wish')
  const cx = W / 2, cy = H * 0.42
  for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, v = 140 + Math.random() * 360; ps.push({ k: 's', x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 40, l: 1.2 + Math.random(), t: 0, c: COL[i % 5], r: 2 + Math.random() * 3 }) }
  const n = 16 + Math.round(Math.min(1, props.gain / 10000) * 22)   // พรใหญ่ = เหรียญเยอะ
  for (let i = 0; i < n; i++) ps.push({ k: 'c', x: cx + (Math.random() - 0.5) * 60, y: cy, vx: (Math.random() - 0.5) * 420, vy: -280 - Math.random() * 380, g: 900, l: 2.6, t: -Math.random() * 0.35, r: 9 + Math.random() * 5, sp: 4 + Math.random() * 6 })
}
let last = 0, petal = 0
function frame(now) {
  raf = requestAnimationFrame(frame)
  if (!t0) { t0 = now; last = now }
  const t = now - t0, dt = Math.min(0.05, (now - last) / 1000); last = now
  if (t >= T_BURST && !burst.value) pop()
  if (burst.value) shown.value = Math.round(props.gain * (1 - (1 - Math.min(1, (t - T_BURST) / 1100)) ** 3))
  if (t >= T_END) { end(); return }
  if (now - petal > 70 && ps.length < 160) { petal = now; ps.push({ k: 'p', x: Math.random() * W, y: -10, vx: (Math.random() - 0.5) * 40, vy: 70 + Math.random() * 70, g: 0, l: 5, t: 0, c: Math.random() < 0.5 ? '#ffc4dd' : '#fff0f6', r: 4 + Math.random() * 3, sp: 2 + Math.random() * 3 }) }
  const g = cv.value.getContext('2d')
  g.clearRect(0, 0, W, H)
  ps = ps.filter(p => (p.t += dt) < p.l && p.y < H + 30)
  for (const p of ps) {
    if (p.t < 0) continue
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt
    if (p.k === 'c' && p.y > H * 0.8 && p.vy > 0) { p.y = H * 0.8; p.vy *= -0.45; p.vx *= 0.7 }
    g.globalAlpha = Math.min(1, (p.l - p.t) * 2)
    const s = Math.abs(Math.cos(p.t * (p.sp || 1)))
    if (p.k === 'c') {
      g.fillStyle = '#9a6a10'; g.beginPath(); g.ellipse(p.x, p.y + 1, Math.max(2, p.r * s), p.r, 0, 0, 7); g.fill()
      g.fillStyle = '#ffd84d'; g.beginPath(); g.ellipse(p.x, p.y, Math.max(1.5, p.r * s - 1), p.r - 1, 0, 0, 7); g.fill()
      g.fillStyle = '#fff3b0'; g.fillRect(p.x - Math.max(1, p.r * s * 0.35), p.y - p.r * 0.5, Math.max(1, p.r * s * 0.25), p.r * 0.8)
    } else if (p.k === 'p') { g.fillStyle = p.c; g.beginPath(); g.ellipse(p.x + Math.sin(p.t * 2) * 14, p.y, p.r, Math.max(1, p.r * 0.55 * s), p.t, 0, 7); g.fill() }
    else { g.fillStyle = p.c; g.fillRect(p.x - p.r * 1.6, p.y - 0.8, p.r * 3.2, 1.6); g.fillRect(p.x - 0.8, p.y - p.r * 1.6, 1.6, p.r * 3.2); g.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r) }
  }
  g.globalAlpha = 1
}
onMounted(() => { size(); window.addEventListener('resize', size); raf = requestAnimationFrame(frame) })
onBeforeUnmount(() => { cancelAnimationFrame(raf); window.removeEventListener('resize', size) })
</script>

<style scoped>
.wc { position: fixed; inset: 0; z-index: 415; overflow: hidden; background: radial-gradient(circle at 50% 42%, #4a3a86, #1b1646 55%, #0b0a24); animation: wc-in .5s ease-out; cursor: pointer; }
.wc-rays { position: absolute; left: 50%; top: 42%; width: 190vmax; height: 190vmax; margin: -95vmax 0 0 -95vmax; background: repeating-conic-gradient(rgba(255, 226, 140, .26) 0 7deg, transparent 7deg 22deg); -webkit-mask: radial-gradient(circle, #000 4%, transparent 46%); mask: radial-gradient(circle, #000 4%, transparent 46%); animation: wc-spin 34s linear infinite, wc-in 1.6s ease-out; }
.wc-rays.two { background: repeating-conic-gradient(rgba(190, 160, 255, .22) 0 4deg, transparent 4deg 17deg); animation: wc-spin 50s linear infinite reverse, wc-in 2s ease-out; }
.wc-beam { position: absolute; left: 50%; top: 0; width: 260px; height: 62%; margin-left: -130px; background: linear-gradient(rgba(255, 250, 220, .75), rgba(255, 236, 160, .05)); clip-path: polygon(38% 0, 62% 0, 100% 100%, 0 100%); transform-origin: 50% 0; animation: wc-beam 1.3s ease-out; }
.wc-god { position: absolute; left: 50%; top: 42%; width: 300px; height: 260px; margin: -150px 0 0 -150px; display: flex; align-items: center; justify-content: center; line-height: 0; filter: drop-shadow(0 0 18px rgba(255, 240, 170, .9)); animation: wc-down 1.9s cubic-bezier(.2, .8, .3, 1), wc-float 3s ease-in-out 1.9s infinite; }
.wc-halo { position: absolute; left: 50%; top: 46%; width: 330px; height: 330px; margin: -165px 0 0 -165px; border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 246, 200, .8), rgba(255, 214, 120, .25) 55%, transparent); animation: wc-halo 2s ease-in-out infinite alternate; }
.wc-god :deep(.dollw) { position: relative; }
.wc-cv { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.wc-flash { position: absolute; inset: 0; background: #fffbe6; pointer-events: none; animation: wc-flash .9s ease-out forwards; }
.wc-gain { position: absolute; left: 0; right: 0; bottom: 13%; text-align: center; color: #fff; animation: wc-gain .7s cubic-bezier(.2, 1.7, .4, 1); }
.wc-gain small { display: block; font-size: .95rem; font-weight: 700; opacity: .9; }
.wc-gain b { font-size: clamp(2.2rem, 11vw, 3.6rem); line-height: 1.2; font-variant-numeric: tabular-nums; color: #ffe58a; text-shadow: 0 3px 0 #7a4c00, 0 0 22px rgba(255, 210, 90, .9); }
@keyframes wc-in { from { opacity: 0; } }
@keyframes wc-spin { to { transform: rotate(1turn); } }
@keyframes wc-beam { from { opacity: 0; transform: scaleY(0); } }
@keyframes wc-down { from { opacity: 0; transform: translateY(-46vh) scale(.8); } }
@keyframes wc-float { 50% { transform: translateY(-10px); } }
@keyframes wc-halo { from { opacity: .6; transform: scale(.92); } to { opacity: 1; transform: scale(1.06); } }
@keyframes wc-flash { to { opacity: 0; } }
@keyframes wc-gain { from { opacity: 0; transform: scale(.3) translateY(30px); } }
</style>

<!-- 🐾 ตัวคู่หู + ออร่า (canvas) · วาดเฉพาะตอนอยู่ในจอ (IntersectionObserver) · scale = กี่ px ต่อ 1 พิกเซลอวาตาร์
     layer: all = ครบ · back = แสง/ออร่าหลังตัว (วางใต้อวาตาร์ ไม่ให้แสงย้อมตัวคน) · body = ตัว+ออร่าหน้า -->
<template>
  <!-- แสงหลัง: วาดครั้งเดียวเก็บเป็นภาพ ให้ CSS หรี่/หมุน (ไม่วาดใหม่ทุกเฟรม) · วนรอบตัว (ring/ribbon/orbit) เท่านั้นที่ยังวาดสด -->
  <span v-if="layer === 'back'" ref="root" class="cback" :style="{ width: W * scale + 'px', height: H * scale + 'px' }" aria-hidden="true">
    <canvas ref="glowCv" class="cglow" :width="W * K" :height="H * K"></canvas>
    <canvas v-if="hasRays" ref="rayCv" class="crays" :width="W * K" :height="H * K"></canvas>
    <canvas v-if="dyn" ref="cv" :width="W * K" :height="H * K"></canvas>
  </span>
  <canvas v-else ref="cv" class="cfig" :width="BW" :height="BH" :style="{ width: BW / dpr + 'px', height: BH / dpr + 'px', '--u': unit / dpr + 'px' }" role="img" :aria-label="c?.name || 'คู่หู'"></canvas>
</template>

<script setup>
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { COMPANION } from '../../data/companions.js'
import { drawAura, auraOf } from '../../utils/companionArt.js'
import { onTick } from '../../utils/companionTicker.js'

const props = defineProps({ ckey: { type: String, required: true }, star: { type: Number, default: 1 }, face: { type: Number, default: 1 }, scale: { type: Number, default: 1 }, lite: Boolean, layer: { type: String, default: 'all' } })
const W = 84, H = 92, K = 3, BASE = 70
// 🔍 5 ธ.ค. (user: พิกเซลเหลื่อม ยืดๆ): ตัวน้องวาดเป็นจุดจอจริง · 1 พิกเซลน้อง = unit จุดจอ (จำนวนเต็ม) · ไม่ยืดหดแล้ว · ลอยขึ้นลงด้วย CSS ทีละ 1 พิกเซล
//   และไม่วาดใหม่ถ้าไม่มีอะไรขยับ (ไม่มีหัวใจ/กระโดด/ออร่าหน้าตัว) → ห้องน้องเยอะเบาลงมาก
const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
const KD = computed(() => props.scale * dpr)   // จุดจอต่อ 1 หน่วยฉาก
const BW = computed(() => Math.round(W * KD.value)), BH = computed(() => Math.round(H * KD.value))
const SPR = [0, 0.46, 0.5, 0.55]
const unit = computed(() => Math.max(1, Math.round(SPR[props.star] * KD.value)))
const cv = ref(null), root = ref(null), glowCv = ref(null), rayCv = ref(null)
const c = computed(() => COMPANION[props.ckey])
let dirty = false, img = null, imgKey = '', off = null, io = null, seen = true, jump = -1e9, hearts = [], glow = null, glowId = '', drawn = 0
function load() {
  imgKey = props.ckey
  img = Object.assign(new Image(), { src: import.meta.env.BASE_URL + c.value.file })
}
// ตัว + แสงขอบ วาดครั้งเดียวเก็บไว้ (shadowBlur ทุกเฟรมแพง)
function sprite(star) {
  const n = unit.value, kd = KD.value, id = props.ckey + '.' + star + '.' + n + '.' + kd
  if (glowId === id) return glow
  const pad = Math.round(10 * kd), u = kd / K   // u: แปลงค่าเดิม (จุดบนผ้าใบ K=3) เป็นจุดจอ
  const o = document.createElement('canvas')
  o.width = img.width * n + pad * 2; o.height = img.height * n + pad * 2
  const g = o.getContext('2d')
  g.imageSmoothingEnabled = false
  const d = () => g.drawImage(img, pad, pad, img.width * n, img.height * n)
  // ✨ เส้นขอบเรือง (3 ธ.ค. user): ★★ เส้นเดียวสีออร่า · ★★★ สองชั้น ขาวชิดตัว + สีออร่าด้านนอก
  if (star > 1) {
    const ring = (r, color) => {
      const m = document.createElement('canvas')
      m.width = o.width; m.height = o.height
      const q = m.getContext('2d')
      q.imageSmoothingEnabled = false
      q.drawImage(img, pad, pad, img.width * n, img.height * n)
      q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, m.width, m.height)
      const rr = Math.max(1, Math.round(r * u))
      for (let a = 0; a < 16; a++) g.drawImage(m, Math.round(Math.cos(a * Math.PI / 8) * rr), Math.round(Math.sin(a * Math.PI / 8) * rr))
    }
    const col = auraOf(c.value).c[0]
    g.shadowColor = col; g.shadowBlur = (star === 3 ? 12 : 6) * u
    ring(star === 3 ? 4 : 2, col === '#ffffff' ? '#ffd1b8' : col)
    g.shadowBlur = 0
    if (star === 3) ring(2, '#ffffff')
  }
  if (c.value.secret && star === 1) { g.shadowColor = auraOf(c.value).c[0]; g.shadowBlur = 20 * u; d(); g.shadowBlur = 0 }
  d()
  glow = { o, pad }; glowId = id
  return glow
}
const HEART = [[0, 0, 2, 2], [3, 0, 2, 2], [0, 1, 5, 2], [1, 3, 3, 1], [2, 4, 1, 1]]
function draw(t) {
  if (!seen || !c.value || !cv.value || (props.layer === 'back' && !dyn.value)) return
  const busy = t - jump < 1200 || hearts.length > 0
  if (props.layer !== 'back' && !live.value && !busy && drawn && !dirty) return   // ภาพนิ่ง วาดแล้วไม่ต้องวาดซ้ำ
  dirty = busy   // เพิ่งกระโดด/หัวใจจบ → วาดเก็บกวาดอีกเฟรม
  if (props.lite && !busy && t - drawn < 120) return   // ห้องแน่น: วาดช้าลง
  drawn = t
  if (imgKey !== props.ckey) load()
  if (!img.complete || !img.width) return
  const g = cv.value.getContext('2d'), kb = props.layer === 'back' ? K : KD.value
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.value.width, cv.value.height)
  g.setTransform(kb, 0, 0, kb, 0, 0); g.imageSmoothingEnabled = false
  const star = props.star, q = t - jump, hop = q < 700 ? Math.abs(Math.sin(q / 110)) * 14 * (1 - q / 700) : 0
  const x = W / 2, y = BASE - hop
  if (props.layer !== 'body') drawAura(g, c.value, star, x, y, t, 0, props.lite, props.layer === 'back' ? 'rest' : '')
  if (props.layer === 'back') return
  const sp = sprite(star), n = unit.value, kd = KD.value
  const dx = Math.round(x * kd - sp.o.width / 2), dy = Math.round((y * kd - img.height * n - sp.pad) / n) * n
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0)
  if (props.face * c.value.dir < 0) { g.translate(dx + sp.o.width, dy); g.scale(-1, 1); g.drawImage(sp.o, 0, 0) } else g.drawImage(sp.o, dx, dy)
  g.restore()
  drawAura(g, c.value, star, x, y, t, 1, props.lite)
  hearts = hearts.filter(h => t - h.t < 1100)
  g.fillStyle = '#ff6f9f'
  for (const h of hearts) {
    if (t <= h.t) continue
    const k = (t - h.t) / 1100, hx = Math.round(x + h.x), hy = Math.round(y - 24 - k * 24)
    g.globalAlpha = 1 - k
    HEART.forEach(r => g.fillRect(hx + r[0], hy + r[1], r[2], r[3]))
    g.globalAlpha = 1
  }
}
function joy(n = 5) { const t = performance.now(); jump = t; for (let i = 0; i < n; i++) hearts.push({ x: (Math.random() - 0.5) * 26, t: t + i * 70 }) }
defineExpose({ joy })
const kind = computed(() => c.value && auraOf(c.value).x)
const hasRays = computed(() => kind.value === 'rays' && !props.lite)
const dyn = computed(() => ['ring', 'ribbon', 'orbit'].includes(kind.value) && !props.lite)
// ต้องวาดทุกเฟรมไหม: layer all (ของเล่น/ไข่) วาดออร่าหลังในผืนเดียว · ตัวน้องที่มีอนุภาค/วงหน้าตัวเท่านั้น
const live = computed(() => props.layer === 'all' || (!props.lite && (dyn.value || (c.value?.secret ? [0, 6, 8, 11] : [0, 0, 3, 7])[props.star] > 0)))
function still() {
  if (props.layer !== 'back') return
  for (const [el, part] of [[glowCv.value, 'glow'], [rayCv.value, 'rays']]) {
    if (!el) continue
    const g = el.getContext('2d')
    g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, H)
    drawAura(g, c.value, props.star, W / 2, BASE, 0, 0, false, part)
  }
}
watch(() => [props.ckey, props.star, hasRays.value], () => nextTick(still))
watch(() => [props.ckey, props.star, props.face, props.scale], () => { drawn = 0 })   // เปลี่ยนตัว/หันหน้า/ขนาด → วาดภาพนิ่งใหม่
watch(dyn, (v) => { if (props.layer === 'back') { off?.(); off = v ? onTick(draw) : null } })
onMounted(() => {
  still()
  if (props.layer !== 'back' || dyn.value) off = onTick(draw)
  io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting })
  io.observe(root.value || cv.value)
})
onBeforeUnmount(() => { off?.(); io?.disconnect() })
</script>

<style scoped>
.cback { display: block; position: relative; pointer-events: none; }
.cback canvas { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; }
.cglow { animation: cglow 1.57s ease-in-out infinite alternate; }
.crays { transform-origin: 50% 63.04%; animation: crays 26.4s linear infinite; }
@keyframes cglow { from { opacity: .75; } to { opacity: 1; } }
@keyframes crays { to { transform: rotate(1turn); } }
.cfig { display: block; image-rendering: pixelated; pointer-events: none; flex: none; max-width: none; animation: cbob 1.6s steps(1) infinite; }
@keyframes cbob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(calc(-1 * var(--u))); } }
</style>

<!-- 🐾 คู่หูในห้อง: เดิน = ตามหลัง · หยุด = ลอยสุ่มรอบตัว (สุ่มในเครื่อง ไม่ส่ง presence) · แตะ = ลูบ (ของเพื่อนด้วย เห็นเฉพาะเครื่องเรา)
     แสงหลังตัวแยกชั้นไว้ใต้อวาตาร์เสมอ -->
<template>
  <div v-if="hasBack" ref="backEl" class="rc" style="z-index: -1"><CompanionFigure ref="backFig" layer="back" :ckey="ckey" :star="star" :scale="scale" :lite="lite" /></div>
  <div ref="el" class="rc" :style="{ zIndex: front ? 2 : -1 }">
    <CompanionFigure ref="fig" layer="body" :ckey="ckey" :star="star" :face="face" :scale="scale" :lite="lite" />
    <button type="button" class="rc-hit" :style="{ width: 34 * scale + 'px', height: 34 * scale + 'px', bottom: 18 * scale + 'px' }" :aria-label="owner ? `ลูบคู่หูของ ${owner}` : 'ลูบคู่หู'" @click.stop="pet"></button>
  </div>
</template>

<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import CompanionFigure from './CompanionFigure.vue'
import { COMPANION } from '../../data/companions.js'
import { playCompanionVoice } from '../../utils/companionArt.js'
import { onTick } from '../../utils/companionTicker.js'

const props = defineProps({ ckey: { type: String, required: true }, star: { type: Number, default: 1 }, x: { type: Number, default: 0 }, walking: Boolean, scale: { type: Number, default: 1 }, owner: { type: String, default: '' }, lite: Boolean })
const backEl = ref(null), backFig = ref(null)
const hasBack = computed(() => COMPANION[props.ckey].secret || props.star === 3)   // มีแสงหลังตัว
const el = ref(null), fig = ref(null), face = ref(1), front = ref(true)
let dir = 1, cx = -27, cy = 2, tx = -27, ty = 2, next = 0, off
watch(() => props.x, (n, o) => { if (Math.abs(n - o) > 0.05) dir = n > o ? 1 : -1 })
function tick(t, dt) {
  if (props.walking) { tx = -dir * 27; ty = 2; next = t + 900 }
  else if (t > next) { const a = Math.random() * Math.PI * 2; tx = Math.cos(a) * (24 + Math.random() * 14); ty = Math.sin(a) * 13 + 2; next = t + 1800 + Math.random() * 2400 }
  const dx = tx - cx, e = Math.min(1, dt * (props.walking ? 4 : 1.3))
  cx += dx * e; cy += (ty - cy) * e
  const f = props.walking ? dir : Math.abs(dx) > 5 ? Math.sign(dx) : face.value
  if (f !== face.value) face.value = f
  const fr = cy >= 0
  if (fr !== front.value) front.value = fr
  const tf = `translate(calc(-50% + ${(cx * props.scale).toFixed(1)}px), ${(cy * props.scale).toFixed(1)}px)`
  if (el.value) el.value.style.transform = tf
  if (backEl.value) backEl.value.style.transform = tf
}
function pet() { fig.value?.joy(6); backFig.value?.joy(0); playCompanionVoice(COMPANION[props.ckey].sp) }
onMounted(() => { off = onTick(tick) })
onBeforeUnmount(() => off?.())
</script>

<style scoped>
.rc { position: absolute; left: 50%; bottom: 0; zoom: var(--zs, 1); pointer-events: none; }
.rc-hit { position: absolute; left: 50%; transform: translateX(-50%); border: 0; padding: 0; background: none; pointer-events: auto; cursor: pointer; -webkit-tap-highlight-color: transparent; }
</style>

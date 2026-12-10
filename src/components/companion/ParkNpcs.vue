<!-- 🗺️ NPC + เควสในสวน + ร้านไข่ (ข้อมูลทั้งหมดอยู่ data/parkQuests.js) · วางใน .fo-world (ent = entStyle ของ FocusView) -->
<template>
  <div v-for="n in npcs" :key="n.id" class="pn" :style="ent(n.x, n.y, n.z)">
    <span v-if="n.scene?.mark && !n.near" class="pn-mark" aria-hidden="true">{{ n.scene.mark }}</span>
    <button v-if="n.near" type="button" class="pn-btn" :class="{ side: n.shop }" :aria-label="n.scene || n.chat ? 'คุยกับ' + n.name : 'ร้านไข่คู่หู'" @click.stop="talk(n)"><Emoji :char="n.scene || n.chat ? '💬' : '🥚'" /></button>
    <span v-if="n.chat && dust" :key="dust" class="pn-dust" aria-hidden="true"><i v-for="k in 12" :key="k" :style="{ '--a': k * 30 + 'deg' }">✦</i></span>
    <div class="pn-doll" :class="{ 'pn-god': n.float, 'pn-fairy': n.chat }"><DollFigure :eq="n.eq" :scale="scale" :aura="false" :label="n.name" /></div>
  </div>
  <VnDialog v-if="vn" :key="vn.id" :npc="vn.npc" :lines="vn.lines" :ask="vn.ask" :busy="busy" @end="vn.end" @pick="vn.pick" />
  <EggReveal v-if="egg" :ckey="egg" @close="egg = null" />
  <!-- ✨ ผงวิเศษโปรยทั้งจอ (ทับกล่องคุย) · หายเองใน ~3 วิ -->
  <Teleport to="body">
    <div v-if="shower" :key="shower" class="pn-shower" aria-hidden="true">
      <i class="pn-flash" />
      <i v-for="p in sparks" :key="p.k" class="pn-sp" :style="p.s">{{ p.c }}</i>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, ref } from 'vue'
import Emoji from '../shared/Emoji.vue'
import DollFigure from '../doll/DollFigure.vue'
import VnDialog from './VnDialog.vue'
import EggReveal from './EggReveal.vue'
import { NPCS, fairyHi, FAIRY_ASK, FAIRY_CHEER, FAIRY_DUST, FAIRY_BYE } from '../../data/parkQuests.js'
import { boughtToday, eggsToSecret, EGG_PRICE, BUY_PER_DAY, MAX_BUY } from '../../utils/companion.js'
import { eggArt } from '../../utils/companionArt.js'
import { useCompanion, EGG_ERROR } from '../../composables/useCompanion.js'
import { dayKey } from '../../utils/dailyChallenge.js'
import { useAuthStore } from '../../stores/auth.js'
import { useToast } from '../../composables/useToast.js'
import { PARK_K as K } from '../../utils/focusLayout.js'

const props = defineProps({ ent: { type: Function, required: true }, me: { type: Object, default: null }, scale: { type: Number, default: 1 } })
const auth = useAuthStore()
const { toast } = useToast()
const { state, getEgg, setQuest, npcScene } = useCompanion()
const npcs = computed(() => Object.entries(NPCS).map(([id, n]) => ({
  ...n, id, scene: npcScene(id), x: n.at[0] * K, y: n.at[1] * K, z: (n.z ?? n.at[1]) * K,
  near: !!props.me && !props.me.walking && Math.hypot(props.me.x - n.near.x * K, (props.me.y - n.near.y * K) * n.near.ky) < n.near.r * K,
})).filter(n => n.scene || n.shop || n.chat))
const vn = ref(null), egg = ref(null), busy = ref(false), dust = ref(0), shower = ref(0)
const SPARK_C = ['✦', '✧', '⋆', '✦', '·']
const SPARK_COL = ['#ffd76a', '#fff3b0', '#ffb6e1', '#b9e6ff', '#d9c2ff', '#ffffff']
const sparks = Array.from({ length: 46 }, (_, k) => ({
  k, c: SPARK_C[k % SPARK_C.length],
  s: {
    left: Math.random() * 100 + '%', color: SPARK_COL[k % SPARK_COL.length],
    fontSize: 10 + Math.random() * 16 + 'px', '--dx': (Math.random() * 80 - 40) + 'px',
    animationDelay: Math.random() * 1.1 + 's', animationDuration: 1.6 + Math.random() * 1.2 + 's',
  },
}))
let showerT = 0
function sprinkle() {
  dust.value = shower.value = Date.now()
  clearTimeout(showerT); showerT = setTimeout(() => { shower.value = 0 }, 3200)
}
const wrong = new Set()   // เควสที่เคยตอบผิดแล้ว (รอบนี้)
let id = 0
const close = () => { vn.value = null }
const show = (npc, lines, o = {}) => { vn.value = { id: ++id, npc, lines, ask: null, end: close, pick: close, ...o } }
async function hatch(how) {
  if (busy.value) return
  busy.value = true
  const r = await getEgg(how)
  busy.value = false
  close()
  if (r.error) toast(EGG_ERROR[r.error] || 'ลองใหม่อีกครั้งนะ', 'error')
  else egg.value = r.key
}
const REWARDS = { egg: () => hatch('quest') }
async function advance(quest, to) { close(); if (!await setQuest(quest, to)) toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้งนะ', 'error') }
function fairy(n) {
  show(n, fairyHi(dayKey(), new Date(Date.now() + 7 * 3_600_000).getUTCHours()), {   // ชั่วโมงไทย
    ask: FAIRY_ASK,
    pick: (k) => {
      if (k === 'cheer') show(n, [['n', FAIRY_CHEER[Math.floor(Math.random() * FAIRY_CHEER.length)]]])
      else if (k === 'dust') { sprinkle(); show(n, FAIRY_DUST) }
      else show(n, FAIRY_BYE)
    },
  })
}
function talk(n) {
  if (n.chat) { fairy(n); return }
  const s = n.scene
  if (!s) { shop(n); return }
  const finish = (x) => (x.reward ? REWARDS[x.reward]() : x.next ? advance(s.quest, x.next) : close())
  if (!s.ask) { show(n, s.lines, { end: () => finish(s) }); return }
  show(n, wrong.has(s.quest) && s.again ? s.again : s.lines, {
    ask: { text: s.ask.text, options: s.ask.options.map(o => ({ key: o.key, label: o.label, img: o.egg ? eggArt(o.egg) : '' })) },
    pick: (k) => {
      const o = s.ask.options.find(x => x.key === k)
      if (!o.next) wrong.add(s.quest)
      show(n, o.lines, { end: () => finish(o) })
    },
  })
}
function shop(n) {
  const full = state.value.bought >= MAX_BUY, today = boughtToday(state.value, dayKey()), shut = today >= BUY_PER_DAY
  show(n, [], {
    ask: {
      text: full ? 'เธอรับไปหมดทุกตัวแล้ว ไม่มีไข่เหลือแล้วล่ะ' : shut ? 'วันนี้ไข่หมดเล้าแล้วล่ะ พรุ่งนี้ค่อยมาใหม่นะ' : `เอาไข่อีกสักฟองไหม รับรองไม่ซ้ำตัวเดิม (วันนี้ซื้อแล้ว ${today}/${BUY_PER_DAY})`,
      note: full || shut || !eggsToSecret(state.value) ? '' : `อีก ${eggsToSecret(state.value)} ฟองการันตีสายพันธุ์หายาก`,
      options: [...(full || shut ? [] : [{ key: 'buy', label: `ซื้อ ${EGG_PRICE.toLocaleString()} เหรียญ`, img: eggArt('old'), disabled: (auth.userData?.coins || 0) < EGG_PRICE }]), { key: 'no', label: 'ไว้ก่อน' }],
    },
    pick: (k) => (k === 'buy' ? hatch('buy') : close()),
  })
}
</script>

<style scoped>
.pn { position: absolute; transform: translate(-50%, -100%); pointer-events: none; display: flex; flex-direction: column; align-items: center; }
.pn-doll { line-height: 0; zoom: var(--zs, 1); }
.pn-god { animation: pn-float 3s ease-in-out infinite; filter: drop-shadow(0 0 8px #fff3a8); }
.pn-btn { pointer-events: auto; position: relative; z-index: 1; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 50%; background: #fff; box-shadow: var(--pop); font-size: 1.05rem; line-height: 1; cursor: pointer; display: grid; place-items: center; animation: pn-float 1.4s ease-in-out infinite; }
.pn-btn::after { content: ''; position: absolute; inset: -5px; }
/* ป้ายกลมทึบ — ตัวหนังสือเปล่ากลืนกับต้นไม้บนมือถือ */
.pn-mark { box-sizing: border-box; width: 24px; height: 24px; margin-bottom: 2px; border: 2px solid #4a3430; border-radius: 50%; background: #ffd84d; color: #4a3430; display: grid; place-items: center; font-weight: 900; font-size: 1rem; line-height: 1; animation: pn-float 1.4s ease-in-out infinite; }
/* ข้างตัว ไม่โผล่เหนือหัว — ยืนใต้ลุงแล้วแถบชื่อห้องทับ */
.pn-btn.side { position: absolute; left: calc(50% + 14px); bottom: 14px; }
/* 🧚 นางฟ้า: ลอยเบาๆ + แสงอ่อน · ผงวิเศษกระจายรอบตัวตอนขอ */
.pn-fairy { animation: pn-float 2.4s ease-in-out infinite; filter: drop-shadow(0 0 5px #fff6d6); }
.pn-dust { position: absolute; left: 50%; bottom: 40%; width: 0; height: 0; }
.pn-dust i { position: absolute; font-style: normal; color: #f6c453; font-size: 13px; text-shadow: 0 0 4px #fff; animation: pn-dust 1.4s ease-out forwards; }
@keyframes pn-dust { from { transform: rotate(var(--a)) translateY(0) scale(.4); opacity: 1; } to { transform: rotate(var(--a)) translateY(-46px) scale(1.1); opacity: 0; } }
.pn-shower { position: fixed; inset: 0; z-index: 9999; pointer-events: none; overflow: hidden; }
.pn-flash { position: absolute; inset: 0; background: radial-gradient(circle at 50% 45%, #fff8d8cc, #ffe7f700 60%); animation: pn-flash 1.2s ease-out forwards; }
.pn-sp { position: absolute; top: -24px; font-style: normal; line-height: 1; text-shadow: 0 0 6px #fff, 0 0 12px currentColor; opacity: 0; animation: pn-fall 2s ease-in forwards; }
@keyframes pn-flash { 0% { opacity: 0; } 20% { opacity: 1; } 100% { opacity: 0; } }
@keyframes pn-fall {
  0% { opacity: 0; transform: translate(0, 0) rotate(0) scale(.5); }
  15% { opacity: 1; }
  50% { transform: translate(var(--dx), 50vh) rotate(180deg) scale(1.15); }
  100% { opacity: 0; transform: translate(calc(var(--dx) * -1), 100vh) rotate(360deg) scale(.6); }
}
@media (prefers-reduced-motion: reduce) { .pn-sp { display: none; } }
@keyframes pn-float { 50% { transform: translateY(-4px); } }
</style>

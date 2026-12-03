<!-- 🥚 เควสไข่เก่า + ร้านไข่ในสวน · วางใน .fo-world (ent = entStyle ของ FocusView) -->
<template>
  <div class="pn" :style="ent(HX, HY, HY)">
    <span v-if="mark && !nearH" class="pn-mark" aria-hidden="true">{{ mark }}</span>
    <button v-if="nearH" type="button" class="pn-btn" :aria-label="state.quest === 'done' ? 'ร้านไข่คู่หู' : 'คุยกับคนเลี้ยงสัตว์'" @click.stop="talkHerder"><Emoji :char="state.quest === 'done' ? '🥚' : '💬'" /></button>
    <div class="pn-doll"><DollFigure :eq="HERDER.eq" :scale="scale" :aura="false" :label="HERDER.name" /></div>
  </div>
  <div v-if="state.quest === 'searching'" class="pn" :style="ent(GX, GY, 102 * PARK_K)">
    <button v-if="nearG" type="button" class="pn-btn" aria-label="คุยกับเทพธิดา" @click.stop="talkGod"><Emoji char="💬" /></button>
    <div class="pn-doll pn-god"><DollFigure :eq="GODDESS.eq" :scale="scale" :aura="false" :label="GODDESS.name" /></div>
  </div>
  <VnDialog v-if="vn" :key="vn.id" :npc="vn.npc" :lines="vn.lines" :ask="vn.ask" :busy="busy" @end="vn.end" @pick="vn.pick" />
  <EggReveal v-if="egg" :ckey="egg" @close="egg = null" />
</template>

<script setup>
import { computed, ref } from 'vue'
import Emoji from '../shared/Emoji.vue'
import DollFigure from '../doll/DollFigure.vue'
import VnDialog from './VnDialog.vue'
import EggReveal from './EggReveal.vue'
import { HERDER, GODDESS, LINES } from '../../data/companions.js'
import { eggPrice, onSale, boughtToday, EGG_PRICE, BUY_PER_DAY, MAX_BUY } from '../../utils/companion.js'
import { eggArt } from '../../utils/companionArt.js'
import { useCompanion, EGG_ERROR } from '../../composables/useCompanion.js'
import { dayKey } from '../../utils/dailyChallenge.js'
import { useAuthStore } from '../../stores/auth.js'
import { useToast } from '../../composables/useToast.js'
import { PARK_K, PARK_HERDER } from '../../utils/focusLayout.js'

const props = defineProps({ ent: { type: Function, required: true }, me: { type: Object, default: null }, scale: { type: Number, default: 1 } })
const [HX, HY] = PARK_HERDER.map(v => v * PARK_K)
const GX = 160 * PARK_K, GY = 94 * PARK_K
const auth = useAuthStore()
const { toast } = useToast()
const { state, getEgg, setQuest } = useCompanion()
const still = computed(() => !!props.me && !props.me.walking)
const nearH = computed(() => still.value && Math.hypot(props.me.x - HX, props.me.y - HY) < 56)
const nearG = computed(() => still.value && Math.hypot(props.me.x - GX, (props.me.y - 101 * PARK_K) * 1.4) < 48 * PARK_K)
const mark = computed(() => ({ none: '!', found: '?' })[state.value.quest])
const vn = ref(null), egg = ref(null), busy = ref(false)
let id = 0, wrong = 0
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
async function advance(q) { close(); if (!await setQuest(q)) toast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้งนะ', 'error') }
function talkHerder() {
  const q = state.value.quest
  if (q === 'none') show(HERDER, LINES.herderStart, { end: () => advance('searching') })
  else if (q === 'searching') show(HERDER, LINES.herderWait)
  else if (q === 'found') show(HERDER, LINES.herderDone, { end: () => hatch('quest') })
  else {
    const n = state.value.bought, full = n >= MAX_BUY, today = boughtToday(state.value, dayKey()), shut = today >= BUY_PER_DAY, price = eggPrice(n)
    show(HERDER, [], {
      ask: {
        text: full ? 'เธอรับไปหมดทุกตัวแล้ว ไม่มีไข่เหลือแล้วล่ะ' : shut ? 'วันนี้ไข่หมดเล้าแล้วล่ะ พรุ่งนี้ค่อยมาใหม่นะ' : `เอาไข่อีกสักฟองไหม รับรองไม่ซ้ำตัวเดิม (วันนี้ซื้อแล้ว ${today}/${BUY_PER_DAY})`,
        options: [...(full || shut ? [] : [{ key: 'buy', label: `ซื้อ ${price.toLocaleString()} เหรียญ`, img: eggArt('old'), was: onSale(n) ? EGG_PRICE.toLocaleString() : '', tag: 'ลด 50%', disabled: (auth.userData?.coins || 0) < price }]), { key: 'no', label: 'ไว้ก่อน' }],
      },
      pick: (k) => (k === 'buy' ? hatch('buy') : close()),
    })
  }
}
function talkGod() {
  show(GODDESS, wrong ? LINES.godAgain : LINES.godStart, {
    ask: { text: LINES.godAsk, options: [['old', 'ไข่เก่าๆ'], ['rain', 'ไข่สีรุ้ง'], ['gold', 'ไข่ทองคำ']].map(([key, label]) => ({ key, label, img: eggArt(key) })) },
    pick: (k) => {
      if (k === 'old') show(GODDESS, LINES.old, { end: () => advance('found') })
      else { wrong++; show(GODDESS, LINES[k]) }
    },
  })
}
</script>

<style scoped>
.pn { position: absolute; transform: translate(-50%, -100%); pointer-events: none; display: flex; flex-direction: column; align-items: center; }
.pn-doll { line-height: 0; zoom: var(--zs, 1); }
.pn-god { animation: pn-float 3s ease-in-out infinite; filter: drop-shadow(0 0 8px #fff3a8); }
.pn-btn { pointer-events: auto; position: relative; z-index: 1; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 50%; background: #fff; box-shadow: var(--pop); font-size: 1.05rem; line-height: 1; cursor: pointer; display: grid; place-items: center; animation: pn-float 1.4s ease-in-out infinite; }
.pn-btn::after { content: ''; position: absolute; inset: -5px; }
.pn-mark { font-weight: 900; font-size: 1.3rem; line-height: 1; color: #ffd84d; text-shadow: 1px 0 #4a3430, -1px 0 #4a3430, 0 1px #4a3430, 0 -1px #4a3430, 0 2px #4a3430; animation: pn-float 1.4s ease-in-out infinite; }
@keyframes pn-float { 50% { transform: translateY(-4px); } }
</style>

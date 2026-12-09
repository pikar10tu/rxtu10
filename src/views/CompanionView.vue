<!-- 🐾 หน้าคู่หู: เปลี่ยนตัว ป้อน ลูบ คอลเลกชัน (แตะน้องที่หน้าแรก) -->
<template>
  <div class="tab-content cp">
    <header class="cp-top"><BackButton to="/" /><h1>คู่หู</h1><small>{{ count }}/{{ COMPANIONS.length }}</small></header>
    <p v-if="!open" class="cp-card">ยังไม่เปิดให้ใช้งาน</p>
    <template v-else>
      <section v-if="c" class="cp-card">
        <div class="cp-hero">
          <CompanionToy ref="fig" class="cp-pet" :ckey="c.key" :star="star" @tap="stroke" @fling="stroke" />
          <div class="cp-info"><b>{{ c.name }}</b><span>{{ c.variant }}</span><span class="cp-star" :aria-label="`${star} ดาว`">{{ '★'.repeat(star) }}{{ '☆'.repeat(3 - star) }}</span><small>แตะเพื่อลูบ ลากเล่นก็ได้</small><button type="button" class="cp-stow" @click="pick(null)">เก็บน้อง</button></div>
        </div>
        <div class="cp-bar" role="progressbar" :aria-valuenow="stage.now" aria-valuemin="0" :aria-valuemax="stage.need" aria-label="ค่าเติบโต"><i :key="c.key + star" :style="{ width: stage.now / stage.need * 100 + '%' }"></i></div>
        <p class="cp-sub">{{ maxed ? 'โตเต็มที่แล้ว' : `${'★'.repeat(star)} → ${'★'.repeat(star + 1)} ${stage.now}/${stage.need} · วันนี้กิน ${fed}/${MEALS} มื้อ` }}</p>
        <template v-if="!maxed">
          <div class="cp-foods">
            <button v-for="f in COMPANION_FOOD" :key="f.id" type="button" :disabled="busy || fed >= MEALS || !have(f.id)" @click="give(f.id)">
              <Emoji :char="getCrop(f.id).emoji" /><span>{{ getCrop(f.id).name }} <Emoji v-if="likes(c.key, f.id)" char="💗" /></span><small>×{{ have(f.id) }}</small>
            </button>
          </div>
          <p v-if="fed >= MEALS" class="cp-sub">อิ่มแล้ว พรุ่งนี้มาใหม่นะ</p>
          <RouterLink v-else-if="!anyFood" to="/play/farm" class="cp-link">ไปปลูกอาหารให้น้องที่ฟาร์ม</RouterLink>
        </template>
      </section>
      <p v-else-if="count" class="cp-card">น้องๆ พักอยู่ แตะตัวในคอลเลกชันเพื่อพาออกมา</p>
      <p v-else class="cp-card">ยังไม่มีคู่หู ลองไปหาคนเลี้ยงสัตว์ในสวน Co-working ดูนะ</p>
      <RouterLink v-if="!questDone" to="/focus" class="cp-link">ไปสวน หาคนเลี้ยงสัตว์</RouterLink>
      <section v-else class="cp-card cp-shop">
        <img :src="eggArt('old')" alt="" width="48">
        <div class="cp-info"><b>ไข่คู่หู</b><span v-if="soldOut">มีครบทุกตัวแล้ว</span><span v-else><Emoji char="🪙" /> {{ EGG_PRICE.toLocaleString() }}</span><small>ไม่ซ้ำตัวเดิม · วันนี้ {{ today }}/{{ BUY_PER_DAY }} ฟอง</small><small v-if="!soldOut && toSecret" class="cp-pity">(อีก {{ toSecret }} ฟองการันตีสายพันธุ์หายาก)</small></div>
        <button type="button" class="cp-full cp-buy" :disabled="busy || soldOut || today >= BUY_PER_DAY || coins < EGG_PRICE" @click="buy">{{ today >= BUY_PER_DAY && !soldOut ? 'พรุ่งนี้มาใหม่' : coins < EGG_PRICE && !soldOut ? 'เหรียญไม่พอ' : 'ซื้อ' }}</button>
      </section>
      <EggReveal v-if="egg" :ckey="egg" @close="egg = null" />
      <section class="cp-card">
        <b>คอลเลกชัน</b>
        <div class="cp-grid">
          <button v-for="x in COMPANIONS" :key="x.key" type="button" :class="{ no: !state.owned[x.key], sec: x.secret, on: x.key === state.active }" :disabled="!state.owned[x.key]" :aria-label="state.owned[x.key] ? `พา ${x.name} ${x.variant} ออกมา` : 'ยังไม่มี'" @click="pick(x.key)">
            <img v-if="state.owned[x.key]" :src="base + x.file" alt="" loading="lazy"><Silhouette v-else class="cp-sil" :src="x.file" /><i v-if="state.owned[x.key]">{{ '★'.repeat(starOf(state.owned[x.key].xp)) }}</i>
          </button>
        </div>
        <p class="cp-sub">ช่องพื้นเหลือง = ซีเครต</p>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, nextTick } from 'vue'
import { RouterLink } from 'vue-router'
import BackButton from '../components/shared/BackButton.vue'
import Silhouette from '../components/shared/Silhouette.vue'
import Emoji from '../components/shared/Emoji.vue'
import CompanionToy from '../components/companion/CompanionToy.vue'
import { COMPANIONS, COMPANION, COMPANION_FOOD } from '../data/companions.js'
import { getCrop } from '../data/crops.js'
import EggReveal from '../components/companion/EggReveal.vue'
import { useConfirm } from '../composables/useConfirm.js'
import { boughtToday, eggsToSecret, EGG_PRICE, BUY_PER_DAY, MAX_BUY, MEALS, XP_3, starOf, stageOf, fedToday, likes } from '../utils/companion.js'
import { playCompanionVoice, playEggChime, eggArt } from '../utils/companionArt.js'
import { dayKey } from '../utils/dailyChallenge.js'
import { useCompanion, EGG_ERROR } from '../composables/useCompanion.js'
import { useAuthStore } from '../stores/auth.js'
import { useToast } from '../composables/useToast.js'

const base = import.meta.env.BASE_URL
const auth = useAuthStore()
const { toast } = useToast()
const { open, state, feed, setActive, getEgg, questDone } = useCompanion()
const count = computed(() => Object.keys(state.value.owned).length)
const c = computed(() => COMPANION[state.value.active])
const o = computed(() => state.value.owned[state.value.active])
const star = computed(() => starOf(o.value?.xp || 0))
const stage = computed(() => stageOf(o.value?.xp || 0))
const maxed = computed(() => (o.value?.xp || 0) >= XP_3)
const fed = computed(() => fedToday(o.value, dayKey()))
const have = (id) => Math.max(0, auth.userData?.farm?.inventory?.[id] || 0)
const anyFood = computed(() => COMPANION_FOOD.some(f => have(f.id)))
const fig = ref(null), busy = ref(false)
function stroke() { fig.value?.joy(6); playCompanionVoice(c.value.sp) }
async function give(food) {
  if (busy.value) return
  busy.value = true
  const r = await feed(c.value.key, food)
  busy.value = false
  if (r.error) { toast(r.error === 'net' ? 'เชื่อมต่อไม่ได้ ลองใหม่อีกครั้งนะ' : 'ป้อนไม่ได้ตอนนี้', 'error'); return }
  fig.value?.joy(4); playCompanionVoice(c.value.sp)
  if (r.up) { playEggChime(true); toast(`${c.value.name} โตเป็น ${'★'.repeat(starOf(r.o.xp))} แล้ว!`, 'success') }
}
const { confirm } = useConfirm()
const coins = computed(() => auth.userData?.coins || 0)
const soldOut = computed(() => state.value.bought >= MAX_BUY)
const today = computed(() => boughtToday(state.value, dayKey()))
const toSecret = computed(() => eggsToSecret(state.value))
const egg = ref(null)
async function buy() {
  if (busy.value || !await confirm(`ซื้อไข่คู่หู 1 ฟอง\nใช้ 🪙 ${EGG_PRICE.toLocaleString()} เหรียญ`)) return
  busy.value = true
  const r = await getEgg('buy')
  busy.value = false
  if (r.error) toast(EGG_ERROR[r.error] || 'ลองใหม่อีกครั้งนะ', 'error')
  else egg.value = r.key
}
async function pick(key) {
  if (key === state.value.active) return
  // ขานรับตอนพาออกมา — เล่นก่อน await (iPhone ต้องอยู่ในจังหวะแตะ)
  if (key) playCompanionVoice(COMPANION[key].sp)
  if (!await setActive(key)) { toast('เปลี่ยนไม่สำเร็จ ลองใหม่นะ', 'error'); return }
  if (key) { await nextTick(); fig.value?.joy(6) }
}
</script>

<style scoped>
.cp { display: grid; gap: 12px; align-content: start; }
.cp-top { display: flex; align-items: center; gap: 10px; }
.cp-top h1 { flex: 1; margin: 0; font-size: 1.2rem; }
.cp-card { min-width: 0; margin: 0; padding: 14px; border: var(--bw) solid var(--line); border-radius: 16px; background: #fff; box-shadow: var(--pop); display: grid; gap: 10px; }
.cp-hero { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cp-pet { flex: none; width: 168px; height: 168px; }
.cp-pet :deep(canvas) { margin-top: -54px; }
.cp-hero { position: relative; z-index: 1; }
.cp-info { display: grid; gap: 2px; min-width: 0; overflow-wrap: anywhere; }
.cp-info b { font-size: 1.15rem; }
.cp-pity { font-size: .72rem; color: #8a94a6; }
.cp-star { color: #b87f00; letter-spacing: 2px; }
.cp-stow { justify-self: start; min-height: 40px; margin-top: 4px; padding: 4px 14px; border: var(--bw) solid var(--line); border-radius: 99px; background: #fff; color: inherit; font: inherit; font-size: .8rem; font-weight: 700; cursor: pointer; }
.cp-bar { height: 12px; border-radius: 99px; background: var(--border); overflow: hidden; }
.cp-bar i { display: block; height: 100%; border-radius: inherit; background: var(--accent); transition: width .4s; }
.cp-sub { margin: 0; font-size: .8rem; opacity: .8; }
.cp-foods { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.cp-foods button { display: flex; align-items: center; gap: 6px; min-width: 0; min-height: 48px; padding: 6px 10px; border: var(--bw) solid var(--line); border-radius: 12px; background: #fff; color: inherit; font: inherit; font-size: .85rem; text-align: left; cursor: pointer; }
.cp-foods span { flex: 1; min-width: 0; }
.cp-full { min-height: 46px; border: 0; border-radius: 12px; background: var(--primary); color: #fff; font: inherit; font-weight: 800; cursor: pointer; }
.cp-foods button:disabled, .cp-full:disabled { opacity: .5; cursor: default; }
.cp-link { text-align: center; padding: 8px; font-weight: 700; color: var(--primary); }
.cp-shop { position: relative; display: flex; align-items: center; gap: 12px; }
.cp-shop img { image-rendering: pixelated; flex: none; }
.cp-shop .cp-info { flex: 1; }
.cp-buy { padding: 0 16px; }
.cp-grid { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 4px; }
.cp-grid button { position: relative; aspect-ratio: 1; padding: 0; border: 2px solid var(--line); border-radius: 10px; background: none; overflow: hidden; cursor: pointer; }
.cp-grid button:disabled { cursor: default; }
.cp-grid img { position: absolute; inset: 6%; width: 88%; height: 88%; object-fit: contain; image-rendering: pixelated; }
.cp-grid .cp-sil { position: absolute; inset: 6%; width: 88%; height: 88%; opacity: .14; }
.cp-grid .sec { background: #fff2c2; }
.cp-grid .on { border-color: var(--accent); }
.cp-grid i { position: absolute; left: 0; right: 0; bottom: 0; font-size: .7rem; line-height: 1; font-style: normal; text-align: center; color: #b87f00; }
</style>

<!-- การ์ดดวงวันนี้ หน้า Home — โหลด lazy (astronomy-engine) · แตะเปิดแผ่นดวงเต็ม -->
<template>
  <!-- ⛲ 1 ธ.ค. 2026 (user): ยังไม่ได้ขอพรที่น้ำพุ = ชวนไปขอพรก่อน · กดแล้วเลือกได้ ไปขอพร / ข้ามไปดูดวงเลย -->
  <button v-if="tile" class="ft hc-tile" @click="tap">
    <span class="ft-em hc-moon-s" aria-hidden="true"><Emoji v-if="!wished" char="⛲" /><template v-else>☾</template></span>
    <b>ดวงวันนี้</b>
    <small v-if="!wished">วันนี้ยังไม่ได้ขอพร</small>
    <small v-else>{{ profile ? reading.house.head : 'เปิดไพ่ประจำวัน' }}</small>
  </button>
  <button v-else class="hc" @click="tap">
    <span class="hc-moon" aria-hidden="true">☾</span>
    <span class="hc-t">
      <small>ดวงวันนี้{{ profile ? ` · ราศี${SIGNS[profile.sign]}` : '' }}</small>
      <b v-if="profile">{{ reading.house.head }}</b>
      <b v-else>เปิดไพ่ประจำวัน</b>
      <span v-if="profile" class="hc-sub">
        งาน {{ reading.house.stars[0] }}★ · เงิน {{ reading.house.stars[1] }}★ · รัก {{ reading.house.stars[2] }}★
        <template v-if="colors"> · <i class="hc-dot" :style="{ background: colors.work[1] }"></i>สี{{ colors.work[0] }}</template>
      </span>
      <span v-else class="hc-sub">แตะเพื่อเปิดไพ่ · กรอกวันเกิดเพื่อดูดวงตามราศี</span>
    </span>
    <span class="hc-go">›</span>
  </button>
  <HoroSheet v-model:open="open" />
  <BottomSheet v-model:open="ask" icon="⛲" title="ขอพรที่น้ำพุ">
    <div class="hc-ask">
      <p>วันนี้ยังไม่ได้ขอพรเลย ไปขอพรที่น้ำพุในสวนสาธารณะ แล้วเปิดดวงพร้อมรับเหรียญนำโชค</p>
      <button type="button" class="hc-btn go" @click="goWish"><Emoji char="⛲" /> ไปขอพร</button>
      <button type="button" class="hc-btn" @click="skip">ข้ามการขอพร ดูดวงเลย</button>
    </div>
  </BottomSheet>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '../../stores/auth.js'
import { SIGNS, dailyReading, colorsFor } from '../../utils/horo.js'
import { dayKey } from '../../utils/dailyChallenge.js'
import HoroSheet from './HoroSheet.vue'
import BottomSheet from '../shared/BottomSheet.vue'
import Emoji from '../shared/Emoji.vue'
import { useRouter } from 'vue-router'
import { wishedToday } from '../../utils/fountainWish.js'
import { useFocusMode } from '../../composables/useFocusMode.js'

defineProps({ tile: { type: Boolean, default: false } })
const auth = useAuthStore()
const open = ref(false)
const day = dayKey()
const profile = computed(() => auth.userData?.horo || null)
const reading = computed(() => dailyReading(profile.value?.sign ?? 0, day, auth.currentUser?.uid || ''))
const colors = computed(() => colorsFor(profile.value?.dow))
const router = useRouter()
const ask = ref(false)
const wished = computed(() => wishedToday(auth.userData, day))
const tap = () => { if (wished.value) open.value = true; else ask.value = true }
function skip() { ask.value = false; open.value = true }
// ไปห้อง Co-work แล้วดูสวนเลย · ถ้ากำลังนั่งโฟกัสห้องอื่นอยู่ ไม่ย้ายให้ (กดเลื่อนห้องเองได้)
function goWish() {
  ask.value = false
  const fm = useFocusMode(() => auth.userData?.residence?.level || 1)
  if (!fm.state.active) fm.setZone('forest')
  router.push('/focus')
}
</script>

<style scoped>
.hc { font: inherit; width: 100%; display: flex; align-items: center; gap: 12px; text-align: left; cursor: pointer; margin-bottom: 12px;
  border: 0; border-radius: 18px; padding: 12px 14px; color: #eef0ff; box-shadow: var(--pop);
  background: radial-gradient(120% 160% at 0% 0%, #3a3f86, #23264f); }
.hc-moon { flex-shrink: 0; width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; font-size: 1.4rem; color: #23264f; background: #fdf6dc; box-shadow: 0 0 0 4px rgba(233, 196, 106, .25); }
.hc-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.hc-t small { font-size: .72rem; color: rgba(238, 240, 255, .72); }
.hc-t b { font-size: .95rem; color: #e9c46a; }
.hc-sub { font-size: .74rem; color: rgba(238, 240, 255, .85); display: flex; align-items: center; flex-wrap: wrap; gap: 3px; }
.hc-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid #fff; margin-right: 2px; }
.hc-go { font-size: 1.3rem; color: rgba(238, 240, 255, .7); }

/* ช่องเล็กในแถว "ประจำวันสนุกๆ" หน้า Home (13 พ.ย. 2026) */
.ft { font: inherit; display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; height: 100%; box-sizing: border-box; padding: 10px; border-radius: 14px; border: var(--bw) solid var(--line); box-shadow: var(--pop); text-align: left; text-decoration: none; cursor: pointer; color: var(--ink); background: #fff; }
.ft-em { font-size: 1.35rem; line-height: 1; }
.ft b { font-size: .84rem; }
.ft small { font-size: .7rem; color: var(--muted); line-height: 1.3; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.hc-tile { background: radial-gradient(120% 160% at 0% 0%, #3a3f86, #23264f); border: 0; color: #eef0ff; }
.hc-tile b { color: #e9c46a; }
.hc-tile small { color: rgba(238, 240, 255, .8); }
.hc-moon-s { color: #fdf6dc; }
.hc-ask { display: flex; flex-direction: column; gap: 10px; padding: 4px 2px 8px; }
.hc-ask p { margin: 0; font-size: .88rem; line-height: 1.55; color: var(--ink); }
.hc-btn { font: inherit; font-size: .95rem; font-weight: 800; padding: 12px; border-radius: 14px; border: var(--bw) solid var(--line); background: #fff; color: var(--ink); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.hc-btn.go { border: 0; color: #fff; background: linear-gradient(135deg, var(--primary), var(--primary-2, var(--primary))); box-shadow: var(--pop); }
</style>

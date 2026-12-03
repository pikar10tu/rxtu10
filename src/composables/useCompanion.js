// 🐾 คู่หู — ผูกตรรกะ (utils/companion.js) กับ user doc · ได้ไข่/ป้อน = ทรานแซคชัน (สองเครื่องกดพร้อมกันไม่ทับ/ไม่ได้ซ้ำ)
import { computed } from 'vue'
import { doc, increment, runTransaction } from 'firebase/firestore'
import { db } from '../firebase/config.js'
import { useAuthStore } from '../stores/auth.js'
import { useUsageStore } from '../stores/usage.js'
import { useAppConfig } from './useAppConfig.js'
import { isFeatureOpen } from '../utils/featureFlags.js'
import { dayKey } from '../utils/dailyChallenge.js'
import { companionOf, takeEgg, feedCompanion, QUESTS } from '../utils/companion.js'

export const EGG_ERROR = { coins: 'เหรียญไม่พอ', full: 'มีครบทุกตัวแล้ว', daily: 'วันนี้ซื้อครบ 10 ฟองแล้ว พรุ่งนี้มาใหม่นะ', quest: 'ยังทำเควสไม่ครบ', net: 'เชื่อมต่อไม่ได้ ลองใหม่อีกครั้งนะ' }
let busy = false
export function useCompanion() {
  const auth = useAuthStore()
  const { rawConfig } = useAppConfig()
  const open = computed(() => isFeatureOpen(rawConfig.value, 'companionOpen', { isAdmin: auth.isAdmin }))
  const state = computed(() => companionOf(auth.userData))

  async function tx(fn) {
    const uid = auth.currentUser?.uid
    if (!uid) return { error: 'login' }
    if (busy) return { error: 'busy' }
    busy = true
    try {
      const ref = doc(db, 'users', uid)
      const out = await runTransaction(db, async (t) => {
        const snap = await t.get(ref)
        const r = fn(snap.data())
        if (r.patch) t.update(ref, r.patch)
        return r
      })
      useUsageStore().track(1, out.patch ? 1 : 0)
      return out
    } catch (e) { console.error('[companion]', e); return { error: 'net' } } finally { busy = false }
  }
  const getEgg = (how) => tx((u) => {
    const r = takeEgg(u, how, dayKey())
    if (r.price) Object.assign(r.patch, { coins: increment(-r.price), totalSpent: increment(r.price) })
    return r
  })
  const feed = (key, food) => tx((u) => {
    const r = feedCompanion(u, key, food, dayKey())
    if (!r) return { error: 'none' }
    const patch = { [`companion.owned.${key}`]: r.o }
    for (const [id, n] of Object.entries(r.inv)) patch[`farm.inventory.${id}`] = n
    return { ...r, patch }
  })
  const local = (p) => ({ companion: { ...(auth.userData?.companion || {}), ...p } })
  const setActive = (key) => auth.patchUser(local({ active: key }), { 'companion.active': key })
  // เควสเดินหน้าอย่างเดียว
  const setQuest = (q) => (QUESTS.indexOf(q) > QUESTS.indexOf(state.value.quest) ? auth.patchUser(local({ quest: q }), { 'companion.quest': q }) : Promise.resolve(true))
  return { open, state, getEgg, feed, setActive, setQuest }
}

// 🐾 ตรรกะคู่หู (pure) — เทส: node --test src/utils/companion.test.js
import { COMPANIONS, COMPANION, COMPANION_FOOD } from '../data/companions.js'

export const QUESTS = ['none', 'searching', 'found', 'done']
export const MEALS = 10, XP_FOOD = 10, XP_LIKE = 20, XP_2 = 200, XP_3 = 600
export const MAX_BUY = COMPANIONS.length - 1
export const EGG_PRICE = 100000, SALE_N = 10, BUY_PER_DAY = 10   // 10 ฟองแรกลด 50% · ซื้อได้วันละ 10 (รีเซ็ตเที่ยงคืนไทย พร้อมดวง)
export const onSale = (bought) => bought < SALE_N
export const eggPrice = (bought) => (onSale(bought) ? EGG_PRICE / 2 : EGG_PRICE)
export const starOf = (xp) => (xp >= XP_3 ? 3 : xp >= XP_2 ? 2 : 1)
const int = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)

/** อ่านจาก user doc แบบกันค่าเพี้ยน */
export function companionOf(u) {
  const c = u?.companion && typeof u.companion === 'object' ? u.companion : {}
  const owned = {}
  for (const [k, v] of Object.entries(c.owned && typeof c.owned === 'object' ? c.owned : {})) {
    if (COMPANION[k]) owned[k] = { xp: Math.min(XP_3, int(v?.xp)), day: typeof v?.day === 'string' ? v.day : '', fed: int(v?.fed) }
  }
  return { quest: QUESTS.includes(c.quest) ? c.quest : 'none', bought: int(c.bought), buyDay: typeof c.buyDay === 'string' ? c.buyDay : '', buyN: int(c.buyN), active: owned[c.active] ? c.active : null, owned }
}
/** สุ่มชนิดที่ยังไม่ครบเท่าๆ กัน → สีที่ยังไม่มีตามน้ำหนัก · ครบแล้ว = null */
export function rollCompanion(owned, rand = Math.random) {
  const left = COMPANIONS.filter(c => !owned[c.key])
  if (!left.length) return null
  const sps = [...new Set(left.map(c => c.sp))]
  const sp = sps[Math.min(sps.length - 1, Math.floor(rand() * sps.length))]
  const pool = left.filter(c => c.sp === sp)
  let r = rand() * pool.reduce((a, c) => a + c.rate, 0)
  return (pool.find(c => (r -= c.rate) < 0) || pool[pool.length - 1]).key
}
export const boughtToday = (c, day) => (c.buyDay === day ? c.buyN : 0)
export const fedToday = (o, day) => (o?.day === day ? o.fed : 0)
export const likes = (key, food) => !!COMPANION_FOOD.find(f => f.id === food)?.likes.includes(COMPANION[key]?.sp)
/** ป้อน food สูงสุด n มื้อ ('full' = จนอิ่ม ของชอบก่อน) → { o, inv, n, gain } หรือ null ถ้าป้อนไม่ได้ */
export function feedCompanion(u, key, food, day) {
  const o = companionOf(u).owned[key]
  if (!o) return null
  const inv = u?.farm?.inventory || {}
  const foods = food === 'full' ? [...COMPANION_FOOD].sort((a, b) => likes(key, b.id) - likes(key, a.id)).map(f => f.id)
    : COMPANION_FOOD.some(f => f.id === food) ? [food] : []
  let { xp } = o, fed = fedToday(o, day), n = 0
  const max = food === 'full' ? MEALS : 1, left = {}
  for (const id of foods) {
    let have = int(inv[id])
    while (have > 0 && fed < MEALS && xp < XP_3 && n < max) { have--; fed++; n++; xp = Math.min(XP_3, xp + (likes(key, id) ? XP_LIKE : XP_FOOD)); left[id] = have }
  }
  return n ? { o: { xp, day, fed }, inv: left, n, gain: xp - o.xp, up: starOf(xp) > starOf(o.xp) } : null
}
/** ซื้อไข่ / รับไข่จบเควส → { key, price, patch } หรือ { error } · ใช้ในทรานแซคชันกับค่าล่าสุดจากเซิร์ฟเวอร์ */
export function takeEgg(u, how, day, rand = Math.random) {
  const c = companionOf(u)
  if (how === 'quest' ? c.quest !== 'found' : c.quest !== 'done') return { error: 'quest' }
  const price = how === 'quest' ? 0 : eggPrice(c.bought)
  if (how !== 'quest' && c.bought >= MAX_BUY) return { error: 'full' }
  if (how !== 'quest' && boughtToday(c, day) >= BUY_PER_DAY) return { error: 'daily' }
  if ((u?.coins || 0) < price) return { error: 'coins' }
  const key = rollCompanion(c.owned, rand)
  if (!key) return { error: 'full' }
  const patch = { [`companion.owned.${key}`]: { xp: 0, day: '', fed: 0 } }
  if (how === 'quest') patch['companion.quest'] = 'done'
  else Object.assign(patch, { 'companion.bought': c.bought + 1, 'companion.buyDay': day, 'companion.buyN': boughtToday(c, day) + 1 })
  if (!c.active) patch['companion.active'] = key
  return { key, price, patch }
}
/** รหัสใน presence: '3_7.2' */
export const encodeCompanion = (u) => { const c = companionOf(u); return c.active ? `${c.active}.${starOf(c.owned[c.active].xp)}` : '' }
export function decodeCompanion(s) {
  const m = /^(\d_\d)\.([123])$/.exec(typeof s === 'string' ? s : '')
  return m && COMPANION[m[1]] ? { key: m[1], star: Number(m[2]) } : null
}

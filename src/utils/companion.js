// 🐾 ตรรกะคู่หู (pure) — เทส: node --test src/utils/companion.test.js
import { stepOf, isDone } from './parkQuest.js'
import { COMPANIONS, COMPANION, COMPANION_FOOD } from '../data/companions.js'

export const MEALS = 10, XP_FOOD = 10, XP_LIKE = 20, XP_2 = 200, XP_3 = 600
export const MAX_BUY = COMPANIONS.length - 1
export const EGG_PRICE = 300000, BUY_PER_DAY = 5   // ซื้อได้วันละ 5 (รีเซ็ตเที่ยงคืนไทย พร้อมดวง)
export const PITY = 10   // 9 ธ.ค. user: ฟองที่ 10 นับจากซีเครตล่าสุด = ซีเครตแน่ (ซื้อครบ 5×2 วันต้องได้)
export const starOf = (xp) => (xp >= XP_3 ? 3 : xp >= XP_2 ? 2 : 1)
/** ความคืบหน้าเฉพาะขั้นนี้ { now, need } · เต็ม ★★★ = เต็มแถบ */
export function stageOf(xp) {
  const lo = xp >= XP_2 ? XP_2 : 0, hi = xp >= XP_2 ? XP_3 : XP_2
  return { now: Math.min(xp, hi) - lo, need: hi - lo }
}
const int = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)

/** อ่านจาก user doc แบบกันค่าเพี้ยน */
export function companionOf(u) {
  const c = u?.companion && typeof u.companion === 'object' ? u.companion : {}
  const owned = {}
  for (const [k, v] of Object.entries(c.owned && typeof c.owned === 'object' ? c.owned : {})) {
    if (COMPANION[k]) owned[k] = { xp: Math.min(XP_3, int(v?.xp)), day: typeof v?.day === 'string' ? v.day : '', fed: int(v?.fed) }
  }
  // sinceSecret = เปิดมากี่ฟองแล้วตั้งแต่ซีเครตล่าสุด · บัญชีก่อน 9 ธ.ค. ไม่มีฟิลด์: ยังไม่มีซีเครต = นับจากน้องที่มีทั้งหมด (ย้อนหลัง) · มีแล้ว = 0
  const sinceSecret = Number.isFinite(c.sinceSecret) ? int(c.sinceSecret) : Object.keys(owned).some(k => COMPANION[k].secret) ? 0 : Object.keys(owned).length
  return { bought: int(c.bought), buyDay: typeof c.buyDay === 'string' ? c.buyDay : '', buyN: int(c.buyN), active: owned[c.active] ? c.active : null, owned, sinceSecret }
}
const secretsLeft = (owned) => COMPANIONS.some(c => c.secret && !owned[c.key])
/** อีกกี่ฟองถึงฟองการันตีซีเครต (1 = ฟองถัดไป) · ซีเครตหมดแล้ว = null */
export const eggsToSecret = (c) => (secretsLeft(c.owned) ? Math.max(1, PITY - c.sinceSecret) : null)
/** สุ่มชนิดที่ยังไม่ครบเท่าๆ กัน → สีที่ยังไม่มีตามน้ำหนัก · ครบแล้ว = null · onlySecret = สุ่มจากซีเครตที่ยังไม่มีเท่านั้น */
export function rollCompanion(owned, rand = Math.random, onlySecret = false) {
  const left = COMPANIONS.filter(c => !owned[c.key] && (!onlySecret || c.secret))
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
/** ป้อน food 1 มื้อ → { o, inv, gain, up } หรือ null ถ้าป้อนไม่ได้ */
export function feedCompanion(u, key, food, day) {
  const o = companionOf(u).owned[key]
  if (!o) return null
  const have = int(u?.farm?.inventory?.[food]), fed = fedToday(o, day)
  if (!COMPANION_FOOD.some(f => f.id === food) || !have || fed >= MEALS || o.xp >= XP_3) return null
  const xp = Math.min(XP_3, o.xp + (likes(key, food) ? XP_LIKE : XP_FOOD))
  return { o: { xp, day, fed: fed + 1 }, inv: { [food]: have - 1 }, gain: xp - o.xp, up: starOf(xp) > starOf(o.xp) }
}
/** ซื้อไข่ / รับไข่จบเควส → { key, price, patch } หรือ { error } · ใช้ในทรานแซคชันกับค่าล่าสุดจากเซิร์ฟเวอร์ */
export function takeEgg(u, how, day, rand = Math.random) {
  const c = companionOf(u)
  if (how === 'quest' ? stepOf(u, 'old_egg') !== 'found' : !isDone(u, 'old_egg')) return { error: 'quest' }
  const price = how === 'quest' ? 0 : EGG_PRICE
  if (how !== 'quest' && c.bought >= MAX_BUY) return { error: 'full' }
  if (how !== 'quest' && boughtToday(c, day) >= BUY_PER_DAY) return { error: 'daily' }
  if ((u?.coins || 0) < price) return { error: 'coins' }
  const key = rollCompanion(c.owned, rand, eggsToSecret(c) === 1)
  if (!key) return { error: 'full' }
  const patch = { [`companion.owned.${key}`]: { xp: 0, day: '', fed: 0 }, 'companion.sinceSecret': COMPANION[key].secret ? 0 : c.sinceSecret + 1 }
  if (how === 'quest') patch['quests.old_egg'] = 'done'
  else Object.assign(patch, { 'companion.bought': c.bought + 1, 'companion.buyDay': day, 'companion.buyN': boughtToday(c, day) + 1 })
  if (!Object.keys(c.owned).length) patch['companion.active'] = key
  return { key, price, patch }
}
/** รหัสใน presence: '3_7.2' */
export const encodeCompanion = (u) => { const c = companionOf(u); return c.active ? `${c.active}.${starOf(c.owned[c.active].xp)}` : '' }
export function decodeCompanion(s) {
  const m = /^(\d_\d)\.([123])$/.exec(typeof s === 'string' ? s : '')
  return m && COMPANION[m[1]] ? { key: m[1], star: Number(m[2]) } : null
}
/** คู่หูในฉากบ้าน (px ของฉาก 360×200): scale = ขนาด · bottom = ก้น canvas ใต้ยอดหัวอวาตาร์ · dx = ห่างจากกลางตัว */
export const SCENE_COMP = { scale: 1.65, bottom: 88, dx: 68 }
/** companionOf → props ของ SceneCompanion · มีน้องแต่เก็บไว้ = stowed · ยังไม่มีน้อง = ไม่โชว์อะไร */
export const sceneProps = (c) => (c.active ? { ckey: c.active, star: starOf(c.owned[c.active].xp) } : { stowed: Object.keys(c.owned).length > 0 })

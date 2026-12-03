// 🎛️ งบเอฟเฟกต์ห้อง Co-work (pure) — เทส: node --test src/utils/roomFx.test.js
// คนใกล้เราได้ก่อน · ตัวเราเต็มเสมอ (ไม่อยู่ในลิสต์) · คนน้อย = ครบเท่าเดิม
export const FX_TIERS = [
  { parts: 80, comps: 10 },   // ปกติ: ละอองของเพื่อนรวมทั้งจอ / น้องเพื่อนที่มีออร่าเต็ม
  { parts: 40, comps: 4 },
  { parts: 0, comps: 0 },     // เหลือแสงรอบตัว
]
export const FX_MODES = ['auto', 'full', 'smooth']

/** list = [{ uid, n (จำนวนละออง), comp (มีน้อง), d (ระยะจากเรา) }] → { parts: {uid: จำนวน}, full: Set(uid น้องเต็ม) } */
export function allocateFx(list, tier) {
  const parts = {}, full = new Set()
  let left = tier.parts, c = tier.comps
  for (const p of [...list].sort((a, b) => a.d - b.d || (a.uid < b.uid ? -1 : 1))) {
    const n = Math.min(p.n, left)
    parts[p.uid] = n; left -= n
    if (p.comp && c > 0) { full.add(p.uid); c-- }
  }
  return { parts, full }
}
/** หยิบ n ชิ้นกระจายทั่วลิสต์ (ไม่กระจุกข้างเดียว) */
export const spread = (arr, n) => (n >= arr.length ? arr : Array.from({ length: Math.max(0, n) }, (_, i) => arr[Math.floor(i * arr.length / n)]))

export const newFxState = () => ({ level: 0, bad: 0, good: 0, wait: 20, best: 0 })
/** ป้อน fps วินาทีละครั้ง → สถานะใหม่ · ช้า 4 วิติด = ลด · ลื่นนาน = คืน (คืนแล้วตกอีก รอนานขึ้นเท่าตัว กันกะพริบ) */
export function stepFx(s, fps) {
  // best = เพดานเครื่อง (โหมดประหยัดแบต iPhone ล็อก 30) — เทียบกับเพดาน ไม่งั้นเครื่อง 30 ไม่มีวันได้คืน
  const best = Math.max(fps, (s.best || 0) * 0.995)
  const bad = fps < Math.min(26, best * 0.75) ? s.bad + 1 : 0, good = fps >= Math.min(42, best * 0.85) ? s.good + 1 : 0
  if (bad >= 4 && s.level < FX_TIERS.length - 1) return { level: s.level + 1, best, bad: 0, good: 0, wait: Math.min(160, s.restored ? s.wait * 2 : s.wait), restored: false }
  if (good >= s.wait && s.level > 0) return { level: s.level - 1, best, bad: 0, good: 0, wait: s.wait, restored: true }
  return { ...s, best, bad, good }
}
export function tierOf(mode, level) {
  if (mode === 'full') return { parts: Infinity, comps: Infinity }
  return FX_TIERS[mode === 'smooth' ? FX_TIERS.length - 1 : level]
}

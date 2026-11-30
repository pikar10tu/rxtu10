// ⛲ ขอพรที่น้ำพุ (สวนสาธารณะ Co-work · user เคาะ 1 ธ.ค. 2026)
// วันละครั้ง · ใช้ 1 เหรียญ · สุ่มได้ 1–10,000 · ขอแล้ววันนั้นกดอีก = เปิดผลดวงเลย
// ตรรกะล้วน — เทส: node --test src/utils/fountainWish.test.js
export const WISH_COST = 1
export const WISH_MIN = 1
export const WISH_MAX = 10000

/** วันนี้ขอพรไปแล้วหรือยัง (เทียบวันแบบเดียวกับข้อสอบประจำวัน dayKey) */
export const wishedToday = (userData, day) => !!day && userData?.wishDay === day

/** เงินที่ได้: จำนวนเต็ม 1..10000 เท่ากันทุกค่า · rand() ∈ [0,1) */
export function rollWish(rand = Math.random) {
  const r = Math.min(0.999999999, Math.max(0, rand()))
  return WISH_MIN + Math.floor(r * (WISH_MAX - WISH_MIN + 1))
}

/** patch ฝั่ง local (optimistic) — server ใช้ increment(gain - WISH_COST) เอง */
export function wishPatch(userData, day, gain) {
  return { wishDay: day, wishCoins: gain, coins: (userData?.coins || 0) - WISH_COST + gain }
}

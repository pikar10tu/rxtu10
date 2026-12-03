// ⛲ น้ำพุในสวน (พิกเซล วาดสดราว 8 เฟรม/วิ) — 1 px = 1 หน่วยภาพสวน
// base = อ่าง (พื้น คนยืนทับได้) · top = เสา+ถ้วย+น้ำตก (ชั้นลึกเท่าเสา คนเดินหลังแล้วโดนบัง)
export const BASE = { w: 48, h: 36, cx: 24, cy: 17 }
export const TOP = { w: 40, h: 52, cx: 20, foot: 46 }
const S = ['#5c6579', '#8891a5', '#b9c1d0', '#dfe4ec', '#f6f8fb']   // หิน เข้ม → สว่าง
const W = ['#2a6fb0', '#3f93d4', '#62b6ea', '#97d6f6', '#e2f6ff']   // น้ำ
const px = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }
function ell(g, cx, cy, rx, ry, c) {
  g.fillStyle = c
  for (let y = -Math.floor(ry); y <= ry; y++) { const h = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2))); g.fillRect(cx - h, cy + y, h * 2, 1) }
}
const hash = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v) }

export function drawBase(g, f, night) {
  const { w, h, cx, cy } = BASE
  g.clearRect(0, 0, w, h)
  ell(g, cx, cy + 2, 23, 16, 'rgba(60,45,30,.35)')   // เงา
  ell(g, cx, cy + 1, 23, 15.5, S[0]); ell(g, cx, cy, 23, 15.5, S[1]); ell(g, cx, cy - 1, 22, 14.5, S[3])
  // ขอบโมเสกฟ้า-ทองสลับ
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.2832; px(g, cx + Math.cos(a) * 20.5, cy - 1 + Math.sin(a) * 13, i % 4 === 0 ? '#e9b949' : i % 2 ? S[4] : '#8fb6dd') }
  ell(g, cx, cy - 1, 19, 12, S[1]); ell(g, cx, cy, 18, 11, W[0]); ell(g, cx, cy + 1, 17, 10, W[1]); ell(g, cx, cy + 1, 14, 8, W[2])
  if (night) ell(g, cx, cy + 1, 10, 5.5, W[3])
  // เหรียญก้นอ่าง
  for (let i = 0; i < 7; i++) { const a = i * 2.4; px(g, cx + Math.cos(a) * (9 + hash(i) * 5), cy + 1 + Math.sin(a) * (5 + hash(i + 9) * 3), (f + i * 3) % 14 < 2 ? '#fff6c8' : '#d9a93a') }
  // วงคลื่นแผ่ออก
  for (let k = 0; k < 3; k++) {
    const q = ((f / 12) + k / 3) % 1, rx = 6 + q * 11, ry = rx * 0.6
    g.globalAlpha = 1 - q
    for (let i = 0; i < 40; i++) { if ((i + k) % 3 === 0) continue; const a = i / 40 * 6.2832; px(g, cx + Math.cos(a) * rx, cy + 1 + Math.sin(a) * ry, W[4]) }
    g.globalAlpha = 1
  }
  // ใบบัว
  for (const [x, y, c] of [[-13, 4, '#ff9fc0'], [12, -3, '#fff3d0']]) { const b = Math.round(Math.sin(f / 5 + x) * 0.6); px(g, cx + x - 2, cy + y + b, '#3f9a5a', 5, 2); px(g, cx + x - 1, cy + y - 1 + b, '#5cbf74', 3, 1); px(g, cx + x, cy + y - 1 + b, c, 2, 1) }
  // ประกายน้ำ
  for (let i = 0; i < 6; i++) if ((f + i * 5) % 11 < 3) { const a = hash(i + Math.floor((f + i * 5) / 11) * 7) * 6.2832; px(g, cx + Math.cos(a) * 13, cy + 1 + Math.sin(a) * 7, '#ffffff') }
}

function fall(g, x, y0, y1, f, seed) {   // เส้นน้ำตก: ลายวิ่งลง
  for (let y = y0; y < y1; y++) { const v = hash(((y - f * 2 + seed * 13) % 9 + 9) % 9 + seed * 3.1); g.globalAlpha = 0.55 + v * 0.4; px(g, x, y, v > 0.62 ? W[4] : v > 0.3 ? W[3] : W[2]) }
  g.globalAlpha = 1
}
function bowl(g, cx, y, r, d) {   // ถ้วยหิน r = ครึ่งกว้าง d = ลึก
  for (let i = 0; i < d; i++) { const h = Math.round(r * Math.sqrt(1 - (i / d) ** 2)); px(g, cx - h, y + 1 + i, S[i > d / 2 ? 0 : 1], h * 2); px(g, cx - h + 1, y + 1 + i, S[2], Math.max(1, h)) }
  ell(g, cx, y, r, Math.max(2, r * 0.28), S[4]); ell(g, cx, y, r - 1, Math.max(1, r * 0.28 - 1), W[2])
}
export function drawTop(g, f, night) {
  const { w, h, cx, foot } = TOP
  g.clearRect(0, 0, w, h)
  const b1 = 27, b2 = 16
  // ฐาน + เสาล่าง
  ell(g, cx, foot - 1, 6, 3, S[0]); ell(g, cx, foot - 2, 6, 3, S[2])
  px(g, cx - 3, b1 + 4, S[1], 6, foot - b1 - 5); px(g, cx - 2, b1 + 4, S[3], 2, foot - b1 - 5); px(g, cx - 4, b1 + 9, S[2], 8, 2); px(g, cx - 4, b1 + 9, '#e9b949', 8, 1)
  // น้ำตกจากถ้วยใหญ่ ด้านหลังจาง
  for (const [x, s] of [[-11, 1], [-9, 2], [8, 3], [10, 4]]) fall(g, cx + x, b1 + 1, foot - 3 - Math.abs(x) * 0.15, f, s)
  bowl(g, cx, b1, 12, 5)
  for (const [x, s] of [[-7, 5], [-6, 6], [-1, 7], [0, 8], [5, 9], [6, 10]]) fall(g, cx + x, b1 + 2, foot + 1, f, s)
  // เสาบน + ถ้วยเล็ก
  px(g, cx - 2, b2 + 3, S[1], 4, b1 - b2 - 3); px(g, cx - 1, b2 + 3, S[3], 1, b1 - b2 - 3)
  for (const [x, s] of [[-6, 11], [5, 12]]) fall(g, cx + x, b2 + 1, b1, f, s)
  bowl(g, cx, b2, 7, 3)
  for (const [x, s] of [[-3, 13], [2, 14]]) fall(g, cx + x, b2 + 2, b1 + 1, f, s)
  // ดาวทองยอด
  px(g, cx - 1, 11, S[2], 2, 5)
  const st = ['..1..', '.111.', '11111', '.111.', '1...1']
  st.forEach((r, j) => [...r].forEach((v, i) => v === '1' && px(g, cx - 3 + i, 6 + j, j < 2 ? '#fff0a8' : '#e9b949')))
  if (f % 16 < 3) { px(g, cx - 1, 4, '#fff'); px(g, cx + 2, 8, '#fff') }
  // น้ำพุ่งจากยอดโค้งลงสองข้าง
  for (let k = 0; k < 14; k++) {
    const q = ((f * 0.07) + k / 14) % 1, side = k % 2 ? 1 : -1
    px(g, cx + side * (1 + q * 7) - (side < 0 ? 1 : 0), 9 - Math.sin(q * 3.1416) * 6 + q * q * 8, q > 0.75 ? W[3] : W[4])
  }
  // ฟองตกกระทบ
  for (let i = 0; i < 9; i++) { const a = hash(i + Math.floor(f / 2) * 3.7); px(g, cx - 11 + a * 22, foot - 1 + hash(i * 3 + f) * 4, i % 3 ? W[4] : '#ffffff') }
  if (night) { g.globalCompositeOperation = 'source-atop'; const r = g.createLinearGradient(0, h, 0, 8); r.addColorStop(0, 'rgba(90,230,255,.42)'); r.addColorStop(1, 'rgba(190,150,255,.12)'); g.fillStyle = r; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over' }
}

// 🔊 เสียงร้องคู่หู 8 ชนิด (user เลือก 3 ธ.ค. 2026) · ตัวเลือกอื่น+หน้าลอง: pixel-art/companions/voices
// สังเคราะห์เสียงร้อง: แหล่งเสียง (คอ) → ตัวกรองรูปปากที่เลื่อนได้ · คืน Float32Array
// พยางค์: at/dur วินาที · f = ระดับเสียง · F = [[จุดความถี่], กว้าง, ดัง] · a = ความดัง · จุด = [[0..1, ค่า], ...]
export const SR = 44100
function at(p, t) {
  if (typeof p === 'number') return p
  for (let i = 1; i < p.length; i++) if (t <= p[i][0]) { const [a, x] = p[i - 1], [b, y] = p[i]; let k = (t - a) / (b - a || 1); k = k * k * (3 - 2 * k); return x + (y - x) * k }
  return p[p.length - 1][1]
}
export function render(syl, pitch = 1, seed = 1) {
  let r = seed * 7919 % 2147483647 || 1
  const rnd = () => (r = r * 16807 % 2147483647) / 2147483647 * 2 - 1
  const out = new Float32Array(Math.ceil((Math.max(...syl.map(s => s.at + s.dur)) + 0.03) * SR))
  for (const s of syl) {
    const n = Math.floor(s.dur * SR), st = (s.F || []).map(() => [0, 0])
    let ph = 0, jit = 0, nl = 0
    const o = Math.floor(s.at * SR)
    for (let i = 0; i < n; i++) {
      const t = i / n, sec = i / SR
      if (i % 64 === 0) jit += (rnd() * (s.rough || 0.015) - jit) * 0.35
      const f0 = at(s.f, t) * pitch * (1 + jit) * (1 + (s.vd || 0) * Math.sin(6.2832 * (s.vr || 0) * sec))
      const dt = f0 / SR
      ph += dt; if (ph >= 1) ph -= 1
      let saw = 2 * ph - 1
      if (ph < dt) { const q = ph / dt; saw -= q + q - q * q - 1 } else if (ph > 1 - dt) { const q = (ph - 1) / dt; saw -= q * q + q + q + 1 }
      const sine = Math.sin(6.2832 * ph), m = s.saw ?? 1, w = rnd()
      nl += (w - nl) * 0.6
      const src = (saw * m + sine * (1 - m)) * (1 - (s.br || 0)) + nl * (s.br || 0) * 1.6
      let y = sine * (s.body ?? 0.15) + (s.F ? 0 : src)
      for (let k = 0; k < st.length; k++) {
        const [fp, bw, gp] = s.F[k], fc = Math.min(15000, at(fp, t) * (1 + (pitch - 1) * 0.5))
        const g = Math.tan(Math.PI * fc / SR), R = bw / fc, d = 1 / (1 + g * (g + R))
        const hp = (src - (g + R) * st[k][0] - st[k][1]) * d
        const bp = g * hp + st[k][0], lp = g * bp + st[k][1]
        st[k][0] = g * hp + bp; st[k][1] = g * bp + lp
        y += bp * R * at(gp, t) * 2
      }
      const am = s.ar ? 1 - (s.ad || 0.5) * (0.5 + 0.5 * Math.sin(6.2832 * s.ar * sec)) : 1
      const edge = Math.min(1, i / (0.006 * SR), (n - i) / (0.02 * SR))
      out[o + i] += y * at(s.a, t) * am * edge
    }
  }
  // ตัดทุ้มต่ำ + ปรับดังเท่ากันทุกเสียง (RMS ช่วงดัง) กันแตก
  let px = 0, py = 0, pk = 0, e = 0, c = 0
  for (let i = 0; i < out.length; i++) { const x = out[i]; py = 0.985 * (py + x - px); px = x; out[i] = py; pk = Math.max(pk, Math.abs(py)) }
  for (const v of out) if (Math.abs(v) > pk * 0.1) { e += v * v; c++ }
  const g = Math.min(0.85 / pk, 0.22 / Math.sqrt(e / c))
  for (let i = 0; i < out.length; i++) out[i] *= g
  return out
}
const hill = [[0, 0.1], [0.25, 0.8], [0.6, 1], [1, 0]], hit = [[0, 0.7], [0.12, 1], [0.5, 0.7], [1, 0]]
const meow = (at, dur, f, o = {}) => ({ at, dur, f, saw: 0.85, br: 0.04, body: 0.03, a: [[0, 0.15], [0.3, 0.5], [0.6, 1], [0.8, 0.7], [1, 0]], F: [
  [[[0, 700], [0.45, 950], [1, 750]], 260, 0.22],
  [[[0, 1750], [0.6, 1800], [1, 1450]], 260, [[0, 0.8], [0.5, 1.4], [1, 1]]],
  [[[0, 2700], [0.5, 2600], [1, 2000]], 350, [[0, 1.2], [0.5, 1], [1, 0.15]]],
  [[[0, 4000], [0.4, 3900], [1, 3200]], 600, [[0, 1], [0.4, 0.5], [1, 0.02]]]], ...o })
const bark = (at, dur, f, o = {}) => ({ at, dur, f, saw: 1, br: 0.14, rough: 0.05, a: hit, F: [
  [[[0, 500], [0.3, 950], [1, 520]], 260, 1], [[[0, 1300], [0.3, 1800], [1, 1100]], 350, 0.7], [2900, 600, 0.3]], ...o })
const hoo = (at, dur, f) => ({ at, dur, f, saw: 0.12, br: 0.05, vr: 7, vd: 0.008, body: 0.7, a: [[0, 0], [0.2, 0.9], [0.65, 1], [1, 0]], F: [[480, 220, 0.9], [900, 300, 0.2]] })
const chirp = (at, dur, f, o = {}) => ({ at, dur, f, saw: 0.18, br: 0.03, body: 0.8, a: hill, F: [[3000, 1500, 0.4]], ...o })
/** ลำดับ = sp ของ data/companions.js */
export const VOICES = [
  [meow(0, 0.36, [[0, 1000], [0.3, 1220], [0.6, 1180], [1, 900]])],   // Mimi: ลูกแมว สั้นใส
  [chirp(0, 0.4, [[0, 900], [0.5, 1400], [1, 1100]], { ar: 26, ad: 0.9, saw: 0.35 })],   // Piro: กรุ๊งกริ๊ง รัวลิ้น
  [{ ...hoo(0, 0.65, [[0, 520], [0.4, 600], [1, 470]]), ar: 13, ad: 0.85 }],   // Pipo: ฮู้ รัวสั่น
  [bark(0, 0.14, [[0, 380], [0.3, 680], [1, 330]]), bark(0.22, 0.17, [[0, 400], [0.3, 740], [1, 340]])],   // Kuma: โฮ่งเล็ก สองที
  [{ at: 0, dur: 0.17, f: [[0, 260], [1, 980]], saw: 0, body: 1, a: hill }, { at: 0.2, dur: 0.12, f: [[0, 420], [1, 1250]], saw: 0, body: 1, a: hill }],   // Poko: บ๊วบ ฟองน้ำ
  [chirp(0, 0.12, [[0, 1000], [0.5, 1350], [1, 1050]], { saw: 0.35, br: 0.1 }), chirp(0.17, 0.15, [[0, 1100], [0.4, 1500], [1, 1050]], { saw: 0.35, br: 0.1 })],   // Mochi: อี๊ด นุ่มๆ
  [0, 0.17].map((t, i) => meow(t, 0.15, [[0, 520], [0.5, 780 + i * 80], [1, 560]], { saw: 1, a: hill, F: [[[[0, 450], [0.5, 800], [1, 500]], 180, 1], [2300, 400, 0.5]] })),   // Bramble: อู๊ดจิ๋ว
  [0, 0.1, 0.2, 0.3].map((t, i) => bark(t, 0.08, [[0, 800 + i * 40], [0.3, 1050 + i * 40], [1, 600]], { br: 0.1, rough: 0.07 })),   // Yuki: เก๊กๆ ชวนเล่น
]
/** สุ่ม 0..n-1 ไม่ซ้ำตัวก่อนหน้า */
export function pickOther(n, last, rand = Math.random) {
  if (last < 0 || last >= n) return Math.floor(rand() * n)
  const i = Math.floor(rand() * (n - 1))
  return i >= last ? i + 1 : i
}

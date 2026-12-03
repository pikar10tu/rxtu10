// ลูปเดียวต่อทั้งหน้า ~30 เฟรม/วิ — คู่หูหลายสิบตัวไม่แย่งกันเปิด rAF
const subs = new Set()
let raf = 0, last = 0
function loop(t) {
  raf = requestAnimationFrame(loop)
  if (t - last < 30) return
  const dt = Math.min(0.1, (t - last) / 1000)
  last = t
  for (const f of subs) f(t, dt)
}
export function onTick(f) {
  subs.add(f)
  if (!raf) raf = requestAnimationFrame(loop)
  return () => { subs.delete(f); if (!subs.size) { cancelAnimationFrame(raf); raf = 0 } }
}

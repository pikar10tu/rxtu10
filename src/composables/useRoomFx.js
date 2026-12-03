// 🎛️ งบเอฟเฟกต์ห้อง: จัดสรรทุก 1.5 วิ + วัด fps ปรับระดับเอง (utils/roomFx.js)
import { ref, shallowRef, computed, onMounted, onBeforeUnmount } from 'vue'
import { allocateFx, newFxState, stepFx, tierOf, FX_MODES } from '../utils/roomFx.js'
import { aurasOf } from '../utils/doll.js'
import { auraLayers } from '../utils/dollAura.js'

const KEY = 'rxtu.focus.fx'
const load = () => { try { const m = localStorage.getItem(KEY); return FX_MODES.includes(m) ? m : 'auto' } catch { return 'auto' } }
export const fxMode = ref(load())
export function setFxMode(m) { fxMode.value = m; try { localStorage.setItem(KEY, m) } catch { /* private mode */ } }

const cnt = new Map()
const countOf = (eq) => { const k = JSON.stringify(eq); if (!cnt.has(k)) cnt.set(k, auraLayers(aurasOf(eq)).particles.length); return cnt.get(k) }

/** getList() → [{ uid, eq, comp, d, inView }] · partsOf(uid) / liteOf(uid) ใช้ใน template */
export function useRoomFx(getList) {
  const st = ref(newFxState()), alloc = shallowRef({ parts: {}, full: new Set() })
  const tier = computed(() => tierOf(fxMode.value, st.value.level))
  let sig = ''
  function assign() {
    const list = getList().filter(p => p.inView).map(p => ({ uid: p.uid, n: countOf(p.eq), comp: p.comp, d: Math.round(p.d / 25) }))
    const a = allocateFx(list, tier.value), s = JSON.stringify([a.parts, [...a.full].sort()])
    if (s !== sig) { sig = s; alloc.value = a }
  }
  let raf = 0, n = 0, t0 = 0, iv = 0, skip = performance.now() + 5000   // เพิ่งเข้าห้อง ยังโหลด ไม่นับ
  // ปัด/เลื่อน/หมุนจอ = fps ตกชั่วคราว ไม่ใช่เพราะเอฟเฟกต์ → ทิ้งช่วงนั้น
  const pause = () => { skip = performance.now() + 1500 }
  const EV = ['scroll', 'touchmove', 'wheel', 'resize']
  function frame(t) {
    raf = requestAnimationFrame(frame)
    if (!t0) { t0 = t; n = 0; return }
    n++
    const dt = t - t0
    if (dt < 1000) return
    // แท็บเพิ่งกลับมา/เครื่องหลับ (ช่องว่างยาว) ไม่นับเป็นช้า
    if (fxMode.value === 'auto' && dt < 2500 && !document.hidden && performance.now() > skip) st.value = stepFx(st.value, n * 1000 / dt)
    t0 = t; n = 0
  }
  const onVis = () => { t0 = 0; skip = performance.now() + 3000 }
  onMounted(() => { assign(); iv = setInterval(assign, 1500); raf = requestAnimationFrame(frame); document.addEventListener('visibilitychange', onVis); EV.forEach(e => window.addEventListener(e, pause, { passive: true, capture: true })) })
  onBeforeUnmount(() => { clearInterval(iv); cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', onVis); EV.forEach(e => window.removeEventListener(e, pause, { capture: true })) })
  return { partsOf: (u) => alloc.value.parts[u] ?? 0, liteOf: (u) => !alloc.value.full.has(u), level: computed(() => st.value.level) }
}

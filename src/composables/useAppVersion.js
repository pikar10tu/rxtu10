// 🔄 เช็คเวอร์ชันเว็บ (27 พ.ย. 2026 · user: เจอปัญหาเพื่อนเปิดเวอร์ชันเก่าค้างหลายรอบ)
// เทียบรหัส build ที่ฝังในแอป (__BUILD_ID__) กับ version.json บนโฮสต์ · ไม่แตะ Firebase (ฟรี)
// เช็คตอนเปิด · ทุก 5 นาที · ตอนกลับมาที่แท็บ — ต่างกัน = โชว์ป้ายให้กดรีเฟรช
import { ref } from 'vue'
import { APP_EPOCH } from '../appEpoch.js'
// 5 ธ.ค.: version.json มี e (รุ่นบังคับ) สูงกว่าเครื่องนี้ → รีโหลดเอง · เปิดมาใหม่ๆ (≤15 วิ) รีโหลดทันที ไม่งั้นรอตอนกลับมาที่แท็บ (ไม่ตัดกลางทำข้อสอบ)
//   กันวน: รีโหลดเพราะ epoch เดียวกันได้ครั้งเดียวต่อแท็บ (CDN ยังส่งไฟล์เก่า = ไม่วนรีโหลด)
const startedAt = Date.now()
let mustReload = false
function forceReload(e) {
  const key = 'rx-epoch-reload'
  try { if (sessionStorage.getItem(key) === String(e)) return; sessionStorage.setItem(key, String(e)) } catch { return }
  window.location.reload()
}

export const hasUpdate = ref(false)
let started = false, lastAt = 0

async function check() {
  if ((hasUpdate.value && !mustReload) || Date.now() - lastAt < 30000) return
  lastAt = Date.now()
  try {
    const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!r.ok) return
    const { v, e } = await r.json()
    if (v && v !== __BUILD_ID__) hasUpdate.value = true
    if (Number(e) > APP_EPOCH) {
      mustReload = Number(e)
      if (Date.now() - startedAt < 15000) forceReload(mustReload)
    }
  } catch { /* เน็ตหลุด = ข้าม */ }
}

export function startVersionWatch() {
  if (started || import.meta.env.DEV) return
  started = true
  check()
  setInterval(check, 5 * 60 * 1000)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return
    if (mustReload) return forceReload(mustReload)
    check()
  })
}

export function reloadApp() { window.location.reload() }

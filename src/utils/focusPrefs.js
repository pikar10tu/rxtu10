// ⚙️ ตั้งค่า Co-work ในเครื่อง (เปิดทุกข้อเป็นค่าตั้งต้น = พฤติกรรมเดิม)
import { reactive } from 'vue'
const KEY = 'rxtu.focus.prefs'
const DEF = { door: true, chat: true, hf: true, animal: true, quiet: true, friendComp: true }
function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY)) || {}; return Object.fromEntries(Object.keys(DEF).map(k => [k, typeof v[k] === 'boolean' ? v[k] : DEF[k]])) } catch { return { ...DEF } }
}
export const focusPrefs = reactive(load())
export function toggleFocusPref(k) {
  focusPrefs[k] = !focusPrefs[k]
  try { localStorage.setItem(KEY, JSON.stringify(focusPrefs)) } catch { /* private mode */ }
}
/** เสียงแจ้งเตือนชนิดนี้ถูกปิดไหม (ชนิดที่ไม่มีสวิตช์ = เปิดเสมอ) */
const OF = { door: 'door', chat: 'chat', clap: 'hf', whistle: 'hf', animal: 'animal', catwalk: 'animal' }
export const soundOff = (kind) => !!OF[kind] && !focusPrefs[OF[kind]]

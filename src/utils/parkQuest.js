// 🗺️ ตรรกะเควสในสวน (pure) — เทส: node --test src/utils/parkQuest.test.js
import { PARK_QUESTS } from '../data/parkQuests.js'

const questOf = (id, list) => list.find(q => q.id === id)
/** ขั้นปัจจุบัน (ค่าเพี้ยน = ขั้นแรก) · old_egg อ่าน companion.quest เดิมด้วย เอาขั้นที่ไกลกว่า */
export function stepOf(u, id, list = PARK_QUESTS) {
  const { steps } = questOf(id, list)
  const legacy = id === 'old_egg' ? u?.companion?.quest : null
  return steps[Math.max(0, steps.indexOf(u?.quests?.[id]), steps.indexOf(legacy))]
}
export const isDone = (u, id, list = PARK_QUESTS) => stepOf(u, id, list) === questOf(id, list).steps.at(-1)
export function canAdvance(u, id, to, list = PARK_QUESTS) {
  const { steps } = questOf(id, list)
  return steps.indexOf(to) > steps.indexOf(stepOf(u, id, list))
}
/** ฉากของ NPC ตอนนี้ → { quest, ...ฉาก } หรือ null · หลายเควสพร้อมกัน: อันที่มีเครื่องหมายมาก่อน แล้วตามลำดับในลิสต์ */
export function sceneFor(u, npc, list = PARK_QUESTS) {
  const all = list.filter(q => (q.after || []).every(id => isDone(u, id, list)))
    .map(q => ({ q, s: q.talk[npc]?.[stepOf(u, q.id, list)] })).filter(x => x.s)
  const hit = all.find(x => x.s.mark) || all[0]
  return hit ? { quest: hit.q.id, ...hit.s } : null
}

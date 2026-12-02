// lossDiagnosis — pure: แพ้แบบไหน → แนะนำ 1 ประโยค (ไม่มีตัวเลข สำนวนขี้เล่น) · เทส: node --test src/utils/lossDiagnosis.test.js
// เรียงความสำคัญ: ฝั่งโน้นฮีลเด่น → จิ้งจอก · โดนสายจู่โจมบุกจบไว → ตัวหนาสายพิทักษ์ · ไม่เข้าเคส = null (ใช้ข้อความเดิม)
import { getPetDef } from '../data/index.js'

export const HEAL_SHARE = 0.5    // ฮีลรวมฝั่งศัตรู ÷ เลือดสูงสุดรวมทั้งทีม
export const RUSH_ROUNDS = 6     // จบภายในกี่รอบถึงเรียกว่าโดนบุกไว
export const RUSH_SHARE = 0.5    // ดาเมจที่เราโดน มาจากสายจู่โจมเกินครึ่ง
const TANKS = ['mammoth', 'gorilla', 'qilin', 'robot', 'panda', 'turtle']

const isFoe = (uid) => typeof uid === 'string' && uid[0] === 'B'

export function diagnoseLoss({ result, playerTeam = [], botTeam = [], playerSupport = null } = {}, ownedIds = []) {
  const log = result?.log
  if (!log?.length || result.winner !== 'B') return null
  const mine = new Set([...playerTeam.map(p => p?.id), playerSupport?.id].filter(Boolean))
  const owned = new Set(ownedIds)

  let heal = 0, dmg = 0, fistDmg = 0
  for (const e of log) {
    if (e.t === 'passive' && e.fxKind === 'heal' && !e.hpMap && isFoe(e.targets?.[0])) heal += e.amount || 0
    if (e.t === 'attack' && isFoe(e.attacker) && !isFoe(e.target)) {
      dmg += e.dmg || 0
      if (getPetDef(botTeam[+e.attacker.slice(1)]?.id)?.element === 'fist') fistDmg += e.dmg || 0
    }
  }
  const foeHp = botTeam.reduce((s, _, i) => s + (result.units?.['B' + i]?.maxHp || 0), 0)

  if (foeHp > 0 && heal / foeHp >= HEAL_SHARE && !mine.has('fox')) {
    return owned.has('fox')
      ? { kind: 'heal', text: 'ฝั่งโน้นฮีลเก่งจนตีเท่าไหร่ก็เด้งกลับ ลองพาจิ้งจอกไปป่วนการฮีลดูไหม นั่งช่องซัพพอร์ตก็ได้นะ', team: true }
      : { kind: 'heal', text: 'ฝั่งโน้นฮีลเก่งจนตีเท่าไหร่ก็เด้งกลับ ถ้าได้จิ้งจอกมาเมื่อไหร่ เรื่องนี้มีคนช่วยแน่', team: false }
  }
  if ((result.rounds || 0) <= RUSH_ROUNDS && dmg > 0 && fistDmg / dmg >= RUSH_SHARE) {
    const tank = TANKS.find(id => owned.has(id) && !mine.has(id))
    const name = tank && getPetDef(tank)?.name
    return name
      ? { kind: 'rush', text: `โดนบุกเร็วจนตั้งตัวไม่ทันเลย ลองให้${name}ยืนรับหน้าสักตัว น่าจะได้หายใจขึ้นเยอะ`, team: true }
      : { kind: 'rush', text: 'โดนบุกเร็วจนตั้งตัวไม่ทันเลย ลองหาเพ็ทสายพิทักษ์ตัวหนาๆ มายืนรับหน้าสักตัวดูนะ', team: false }
  }
  return null
}

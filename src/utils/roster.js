/**
 * `config/roster` — doc สรุปรวมของทั้งรุ่น เพื่อให้ทุกจออ่าน 1 read
 * แทนการ getDocs(collection(db,'users')) ซึ่งเป็น N reads ต่อคน → N² ต่อรอบ
 *
 * โครง: { rows: { [uid]: row }, updatedAt }
 * row  = { s,n,t,l,p,g,tb,r,m,tm } — คีย์ย่อเพราะทุกคนอ่าน doc นี้ทุกเซสชัน
 *
 * ตรรกะล้วน ไม่แตะ Firestore/Vue — เทส `node --test src/utils/roster.test.js`
 * spec: docs/superpowers/specs/2026-08-20-roster-doc-design.md
 */
import { dollOf } from './doll.js'
import { encodeDoll } from './dollCode.js'
import { fashionScore } from './fashionScore.js'
import { MINIGAMES } from '../data/minigames.js'
import { getPetDef } from '../data/index.js'
import { stripTrailingEmoji } from './text.js'
import { BATTLE_SLOTS } from '../data/residence.js'
import { PVP_RATING_START } from './pvpRating.js'
import { applySeasonReset, currentSeasonId } from './pvpSeason.js'
import { rosterCos } from './cosmetics.js'
import { mbtiOf } from '../data/mbti.js'
import { rosterArena } from './arenas.js'
import { encodeCompanion } from './companion.js'

const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d)

/**
 * userData (doc เต็ม) → แถวย่อสำหรับ roster
 * @param prev แถวเดิมของคนนี้ (ถ้ามี) — ใช้พ่วงข้อมูลที่ **ไม่ได้อยู่ใน user doc** ติดมาด้วย
 *             ตอนนี้มี 2 อย่าง: `h` (ประวัติบุก · ดู utils/pvpHistory.js)
 *             และ `ev` (ข่าวกระดาน · ดู utils/newsFeed.js)
 *             ⚠️ ไม่พ่วง = ของหายทุกครั้งที่ sync (เปลี่ยนชื่อ/อัปบ้าน/จบมินิเกมก็ sync)
 */
export function buildRosterRow(u, prev) {
  const d = u || {}

  // มินิเกม: เก็บเฉพาะเกมที่เคยทำคะแนนได้จริง — กันแถวบวมด้วยศูนย์
  const m = {}
  for (const g of MINIGAMES) {
    const best = num(d.minigames?.[g.key]?.best, 0)
    if (best > 0) m[g.key] = best
  }

  // ทีมสู้: [{i: petId, g: grade}] — rarity/element ดึงจาก catalog ตอนอ่าน จึงไม่ต้องเก็บ
  // ⚠️ ต้องเป็น array ของ "object" ไม่ใช่ [[id, grade]] — Firestore ไม่รองรับ array ซ้อน array
  //    (setDoc throw "Nested arrays are not supported") · map ใน array ใช้ได้ปกติ
  const pets = Array.isArray(d.pets) ? d.pets : []
  // ⚠️ ต้องจับ instId ด้วย — ก่อน migrate activePets เก็บ instId ไม่ใช่ species id
  //    ถ้าจับแค่ p.id จะหา instance ไม่เจอ → เกรดกลายเป็น 0 และ i ค้างเป็น instId ที่ resolve ไม่ได้
  //    เก็บลงแถวเป็น "species" เสมอ เพื่อให้ทุกจอที่อ่าน roster ใช้ได้ทันทีโดยไม่ต้องรู้เรื่อง migrate
  const tm = (Array.isArray(d.activePets) ? d.activePets : [])
    .filter(Boolean)
    .map((id) => {
      const inst = pets.find(p => p?.instId === id || p?.id === id || p?.species === id) || {}
      const species = petSpeciesOf(inst.id || inst.species || id)
      return species ? { i: species, g: num(inst.grade, 0) } : null
    })
    .filter(Boolean)
    .slice(0, BATTLE_SLOTS)
  // 🎗️ ช่องซัพพอร์ต (30 พ.ย. 2026) {i, g} · ว่าง/ซ้ำกับสนาม = null (ไม่เก็บ)
  let sp = null
  if (d.supportPet && !tm.some(s => s.i === petSpeciesOf(d.supportPet))) {
    const inst = pets.find(p => p?.id === d.supportPet || p?.species === d.supportPet)
    const species = inst ? petSpeciesOf(inst.id || inst.species) : null
    if (species) sp = { i: species, g: num(inst.grade, 0) }
  }

  // Time Attack: ใส่เฉพาะที่ทำได้จริง — แถวนี้ทุกคนทั้งรุ่นโหลดทุกเซสชัน
  const ta4  = num(d.timeAttack?.best4, 0)
  const ta15 = num(d.timeAttack?.best15, 0)

  // เรต+ชนะ+แพ้ "ของซีซั่นปัจจุบัน" — ต้องคำนวณครั้งเดียวแล้วใช้ทั้งก้อน
  // ⚠️ ห้ามเรียก applySeasonReset ซ้ำแยกกันต่อฟิลด์ ไม่งั้นวันข้ามเดือนจะได้
  //    เรตของเดือนใหม่คู่กับชนะ/แพ้ของเดือนเก่า
  const pvp = applySeasonReset(d.pvp, currentSeasonId())
  const cs = rosterCos(d)
  const ar = rosterArena(d)
  const cp = encodeCompanion(d)

  return {
    s:  d.studentId ?? null,
    n:  stripTrailingEmoji(d.nickname || d.name?.split(' ')[0] || '') || '?',
    t:  d.track ?? null,
    l:  num(d.residence?.level, 1),
    // 🏠 ฉากที่เลือกโชว์ — ใส่เฉพาะเมื่อไม่ตรงเลเวลปัจจุบัน
    ...(d.residence?.scene && d.residence.scene !== d.residence.level ? { rs: num(d.residence.scene, 1) } : {}),
    p:  d.googlePhoto ?? null,      // ⚠️ ไม่เอา customPhoto ตัวเต็ม — data URL ก้อนใหญ่
    // รูปที่อัปเอง = ตัวจิ๋ว 48px เท่านั้น (utils/photo.js คุมไว้ ≤3KB/คน)
    // ตัวเต็ม 256px อยู่ใน user doc ให้ ProfileModal อ่านตอนกดดูรายคน
    pm: d.photoMini ?? null,
    g:  d.guestStatus ?? null,
    tb: num(d.towerBest, 0),
    // ศิลาจารึกหอคอย: { 'YYYY-MM': ชั้นสูงสุดที่เกิน 100 } ข้ามซีซั่น — ใส่เฉพาะเมื่อมี
    ...(d.towerRecords && Object.keys(d.towerRecords).length ? { th: d.towerRecords } : {}),
    // เรต "ของซีซั่นปัจจุบัน" — ไม่ใช่เรตดิบ เพราะ soft-reset จะถูกเขียนจริงต่อเมื่อเจ้าตัวบุกครั้งแรกของเดือน
    // ถ้าเขียนดิบ วันที่ 1 ของเดือน เจ้าตัวเห็นเรตบีบแล้วแต่ทั้งชั้นปียังเห็นเรตเดือนก่อน (คนเลิกเล่นค้างถาวร)
    r:  num(pvp.rating, PVP_RATING_START),
    // ซีซั่นของ r/pw/pl — ให้ฝั่งอ่าน (seasonFreshRow) รีเป็นค่าเริ่มต้นเองเมื่อข้ามเดือน
    // ไม่งั้นคนที่ยังไม่เข้าเกมเดือนนี้ค้างเรตเดือนก่อนบนกระดาน (เพื่อนงง 1 ต.ค. 2026)
    ps: pvp.seasonId || currentSeasonId(),
    m,
    tm,
    ...(sp ? { sp } : {}),   // ทุกคนโหลดแถวนี้ — ใส่เฉพาะคนที่มี
    // ร้านตกแต่ง: สีชื่อ/กรอบ/ป้าย/พื้นการ์ดที่ใส่อยู่ (id สั้น) — ใส่เฉพาะเมื่อมี
    ...(cs ? { cs } : {}),
    // 🧍 ตุ๊กตา (รหัสสั้น utils/dollCode.js) — ใส่เฉพาะคนที่เคยแต่ง · ไม่มี = ฝั่งอ่านวาดชุดเริ่มต้น
    ...(d.doll ? { dl: encodeDoll(dollOf(d).eq) } : {}),
    // 🐾 คู่หูที่พาอยู่ '<key>.<ดาว>' — เก็บน้อง/ไม่มี = ไม่ใส่
    ...(cp ? { cp } : {}),
    // ✨ คะแนนเฉิดฉาย (ลับ · utils/fashionScore.js) — ใช้เรียงรายชื่อเพื่อน ไม่โชว์ตัวเลข
    fs: fashionScore(d),
    // สนามประลองที่ใส่อยู่ (id สั้น · แชมป์พ่วงอันดับ 'ch-2026-09#3') — ครึ่งบนของฉากต่อสู้ตอนมีคนมาบุก
    ...(ar ? { ar } : {}),
    // ฉายาที่สวม (docId achievement เช่น home_13 / tower_champ__2026-09) — หน้ารวมโชว์ใต้ชื่อ
    // ⚠️ หน้ารวมไม่ได้เช็คกับ subcollection (ไม่มี read ต่อคน) = trust-based · การ์ดโปรไฟล์ยังเช็คจริงเสมอ
    // MBTI (2–4 ตัวอักษร) — ใช้แค่หน้าฉัน "ใครในรุ่นเป็นแบบเดียวกัน" · ไม่โชว์ในหน้าสมาชิก (user 25 ต.ค. 2026)
    ...(mbtiOf(d.mbti) ? { mb: mbtiOf(d.mbti).code } : {}),
    ...(d.equipTitle ? { ti: String(d.equipTitle).slice(0, 60) } : {}),
    ...(ta4  ? { ta4 }  : {}),
    ...(ta15 ? { ta15 } : {}),
    // ชนะ/แพ้ซีซั่นนี้ — ใช้แยก "เคยลงสนามจริง" ออกจากคนที่ยังเป็นค่าเริ่มต้น 1000 (กระดานอันดับ)
    // ใส่เฉพาะเมื่อ > 0 ตามแพทเทิร์นเดียวกับ m/ta4
    ...(num(pvp.wins, 0)   ? { pw: num(pvp.wins, 0) }   : {}),
    ...(num(pvp.losses, 0) ? { pl: num(pvp.losses, 0) } : {}),
    // h/ev ต่อท้าย — ลำดับคีย์ไม่มีผลต่อการเทียบแล้ว (rosterRowChanged เทียบแบบ canonical)
    ...(prev?.h?.length ? { h: prev.h } : {}),
    // ev = ข่าวกระดาน (ดู utils/newsFeed.js)
    ...(prev?.ev?.length ? { ev: prev.ev } : {}),
  }
}

/**
 * ก้อนข้อมูล → สตริงที่ "ค่าเท่ากันแล้วได้สตริงเดียวกัน" โดยไม่สนลำดับคีย์
 * (ลำดับใน array ยังมีความหมาย — ประวัติบุกเรียงใหม่สุดอยู่หน้า)
 */
function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort()
      .filter(k => v[k] !== undefined)
      .map(k => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`
  }
  return v === undefined ? 'null' : JSON.stringify(v)
}

/**
 * เทียบสองแถว — true = ต้องเขียน
 *
 * ⚠️ ห้ามกลับไปใช้ `JSON.stringify` ตรงๆ: **Firestore คืน map ที่เรียงคีย์ตามตัวอักษร**
 *    ไม่ใช่ลำดับที่เราเขียนลงไป ⇒ พอรีโหลดหน้า `prev` (จาก Firestore) กับ `next`
 *    (จาก buildRosterRow) จะมีคีย์คนละลำดับเสมอ ทั้งที่ค่าเท่ากันเป๊ะ
 *    = ยิงเขียนเปล่า 1 ครั้งต่อคนต่อเซสชัน ทั้งที่ doc นี้รับได้ ~1 เขียน/วินาที
 *    (เทสเดิมจับไม่ได้เพราะสร้าง prev จาก buildRosterRow เอง คีย์เลยเรียงตรงกันพอดี)
 */
export function rosterRowChanged(oldRow, newRow) {
  if (!oldRow) return true
  return canonical(oldRow) !== canonical(newRow)
}

/** สร้าง rows ทั้งก้อนจาก users ทั้ง collection (ใช้เฉพาะปุ่มแอดมิน)
 *  @param prevRows rows ของ `roster/current` เดิม — พ่วง `h` (ประวัติบุก) กับ `ev` (ข่าวกระดาน)
 *         ต่อให้ เพราะสองอย่างนี้อยู่ในแถว roster เท่านั้น ไม่ได้อยู่ใน user doc
 *         ⚠️ ไม่ส่งมา = กดปุ่มแล้วประวัติ+ข่าวหายทั้งรุ่น (เคยเป็นแบบนั้นจนถึง 28 ส.ค.)
 *  หมายเหตุ: แถวเดิมของคนที่ไม่มี user doc แล้วจะไม่ถูกอุ้มกลับมา — rows สร้างจาก users เสมอ */
export function buildRosterFromUsers(docs, prevRows) {
  const rows = {}
  for (const { uid, data } of docs || []) {
    if (!data) continue
    if (!data.studentId && !data.nickname) continue   // ตรรกะเดิมของ members store
    rows[uid] = buildRosterRow(data, prevRows?.[uid])
  }
  return rows
}

/** แถวที่ ps เป็นซีซั่นเก่า → เรต 1000 · ชนะ/แพ้ 0 (ตามที่เจ้าตัวจะได้ตอนเข้าเกมครั้งถัดไป)
 *  แถวที่ไม่มี ps (เขียนก่อนมีฟิลด์นี้) ปล่อยตามเดิม — แอดมินกด "สร้าง roster ใหม่" 1 ครั้งเพื่อประทับ ps ทั้งรุ่น
 *  ⚠️ แสดงผลเท่านั้น ไม่แตะ user doc — `pvp.last` (ใช้แจกรางวัล) ยังอยู่ครบ */
export function seasonFreshRow(row, season = currentSeasonId()) {
  if (!row?.ps || row.ps === season) return row
  const { pw, pl, ...rest } = row
  return { ...rest, r: PVP_RATING_START, ps: season }
}

/** rows ทั้งก้อน → seasonFreshRow ทุกแถว */
export function seasonFreshRows(rows, season = currentSeasonId()) {
  const out = {}
  for (const [uid, row] of Object.entries(rows || {})) out[uid] = seasonFreshRow(row, season)
  return out
}

/** แถวย่อ → รูปที่ view เดิมคุ้นเคย (คล้าย light subset ของ fbUsers) · export ให้หน้าฉันเปิด ProfileModal จากประวัติได้ */
export function toMember(uid, row) {
  const minigames = {}
  for (const [k, best] of Object.entries(row.m || {})) minigames[k] = { best }
  return {
    uid,
    studentId: row.s,
    nickname: row.n,
    track: row.t,
    residence: { level: row.l, scene: row.rs ?? null },
    googlePhoto: row.p,
    photoMini: row.pm ?? null,
    guestStatus: row.g,
    towerBest: row.tb,
    pvp: { rating: row.r },
    minigames,
    activePetsTeam: rosterTeam(row),
    cosmetics: row.cs || null,
    equipTitle: row.ti || null,
    doll: row.dl || null,          // รหัสตุ๊กตา (decodeDoll) · null = ชุดเริ่มต้น
    fashion: row.fs ?? 0,          // คะแนนเฉิดฉาย (ลับ) ใช้เรียงเท่านั้น
  }
}

/** rows → { byStudentId, guests } · guest = แถวที่มี g (ไม่ใช่ null) */
export function rosterToMembers(rows) {
  const byStudentId = {}
  const guests = []
  for (const [uid, row] of Object.entries(rows || {})) {
    const mem = toMember(uid, row)
    if (row.g || row.t === 'guest') guests.push(mem)
    else if (row.s) byStudentId[row.s] = mem
  }
  return { byStudentId, guests }
}

/**
 * id ที่เจอใน activePets/roster → species id ที่แค็ตตาล็อกรู้จัก (คืน null ถ้ากู้ไม่ได้)
 *
 * ⚠️ ที่ต้องมีเพราะ: user ที่ยังไม่ได้ล็อกอินหลัง migrate เพ็ท ยังมี activePets เป็น **instId**
 *    ไม่ใช่ species id — instId มี 2 รูป `species_ts_rand` (กู้ได้จาก prefix) และ `ts_rand` ล้วน (กู้ไม่ได้)
 *    ถ้าปล่อยผ่าน getPetDef จะคืน null → ทีมกลายเป็น common/scissors เกรด 0 ทั้งทีม = "ทีมผี"
 *    ที่โชว์เพ็ท ❓ บนบอร์ด และทำให้ teamPower/เหรียญเพี้ยนทั้งกระดาน
 *    (วัดจริง 27 ส.ค.: 13 ทีมในชั้นปี ใช้ได้แค่ 19/38 ตัว · กู้ prefix แล้วได้ 30/38)
 */
export function petSpeciesOf(id) {
  if (!id) return null
  if (getPetDef(id)) return id
  const head = String(id).split('_')[0]
  return getPetDef(head) ? head : null
}

/** [{i,g}] → รูปเดียวกับ resolveBattleTeam (utils/petTeam.js) */
export function rosterTeam(row) {
  // กู้อีกชั้นตอนอ่าน: แถวที่เขียนไว้ก่อนแก้ยังเป็น instId ค้างใน Firestore
  // จนกว่าเจ้าตัวจะมีกิจกรรมให้ sync ใหม่ หรือแอดมินกดสร้าง roster ใหม่
  return (row?.tm || []).reduce((team, slot) => {
    const id = petSpeciesOf(slot?.i)
    if (!id) return team          // กู้ไม่ได้ = ตัดทิ้ง ดีกว่าปล่อยเป็นเพ็ทผีที่ไม่มีตัวตน
    const def = getPetDef(id)
    team.push({ id, rarity: def.rarity, element: def.element, grade: num(slot?.g, 0) })
    return team
  }, [])
}

/** แถว roster → ตัวซัพพอร์ต (รูปเดียวกับ rosterTeam) หรือ null */
export function rosterSupport(row) {
  const id = petSpeciesOf(row?.sp?.i)
  if (!id) return null
  const def = getPetDef(id)
  return { id, rarity: def.rarity, element: def.element, grade: num(row.sp.g, 0) }
}

/** คู่ต่อสู้ที่บุกได้ — มีทีม + ไม่ใช่ตัวเอง · team resolve มาให้แล้ว (เหมือนบอท) */
export function rosterOpponents(rows, meUid) {
  const out = []
  for (const [uid, row] of Object.entries(rows || {})) {
    if (uid === meUid) continue
    if (!row?.tm?.length) continue
    // เช็คหลังกู้ species แล้ว — ทีมที่เหลือ 0 ตัวสู้ไม่ได้ (ไฟต์จะจบทันทีแบบไร้ความหมาย)
    const team = rosterTeam(row)
    if (!team.length) continue
    out.push({ uid, nickname: row.n, rating: num(row.r, PVP_RATING_START), team, support: rosterSupport(row) })
  }
  return out
}

/**
 * เขียนแถวของตัวเองลง roster ได้หรือยัง — **ต้องมี "แถวเดิม" อยู่ในมือก่อนเสมอ**
 *
 * `h` (ประวัติบุก) กับ `ev` (ข่าวกระดาน) อยู่ในแถว roster เท่านั้น ไม่ได้อยู่ใน user doc
 * ⇒ สร้างแถวใหม่ตอนที่ยังไม่ได้โหลด roster = `prev` เป็น undefined = แถวที่เขียนไม่มีทั้งคู่
 *   แล้ว dot-notation `rows.<uid>` เขียนทับทั้งแถว ⇒ **ประวัติ+ข่าวของคนนั้นหายเกลี้ยง**
 *
 * เกิดจริง 31 ส.ค. 2026 (เพื่อนแจ้ง "ประวัติบุกไม่ขึ้น"): route เป็น flat ทั้งหมด
 * โหลด roster มีแค่ 6 จอ (/play /members /tower /arena /study/time-attack + กระดานมินิเกม)
 * แต่ syncRosterRow ถูกเรียกจากอีก 13 ที่ — เข้าเว็บแล้วไปอัปบ้าน/ส่งออเดอร์ฟาร์ม/
 * เปลี่ยนรูป/จัดทีมที่หน้าเพ็ท/ทำควิซติดชั้น โดยไม่แวะจอที่โหลด roster = ล้างของตัวเองทิ้ง
 */
export function canWriteRosterRow({ ready, missing } = {}) {
  return !!ready && !missing
}

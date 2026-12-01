// battleBeats.js — แปลง log ของ engine เป็น "beat" ที่บอกว่าแต่ละเหตุการณ์ควรถูกเล่าหนักแค่ไหน
// pure ล้วน: ไม่ import อะไร ไม่อ่าน DOM/store/Date.now → เทสด้วย node --test ได้ตรงๆ
//
// ════════════════════════════════════════════════════════════════════
//  หลักการเดียวที่คุมทั้งไฟล์ (สเปก 2026-08-28-battle-rhythm-redesign)
//
//      kind  คุม "เวลา"      อย่างเดียว
//      weight คุม "ความดัง"  อย่างเดียว
//      ห้ามปนกันเด็ดขาด
//
//  ⚠️ ฉบับก่อน (23 ส.ค.) ใช้ `tier` ตัวเดียวคุมทั้งสองอย่าง แล้วแจกชั้นด้วย "โควตาอันดับ"
//     ผลที่วัดได้จาก log จริง 200 ไฟต์: คู่หมัดที่ดาเมจต่างกันไม่เกิน 8% บนเป้าเดียวกัน
//     **29% ได้คนละชั้น** ⇒ หมัดที่ทำเลือดหาย 20.0% เงียบสนิท 320ms ส่วนหมัดที่ทำ 18.8%
//     ได้ 1300ms + จอสั่น · user เทสจอจริงแล้วรายงานว่า "ตีเบาบ้างแรงบ้าง ไม่สม่ำเสมอ"
//     → เลิกใช้โควตา ให้ weight มาจาก %เลือดที่หายจริง = ดาเมจเท่ากันเล่าเหมือนกันเสมอ
// ════════════════════════════════════════════════════════════════════

// ── ค่าที่ปรับรสนิยมได้ทั้งหมด อยู่ในบล็อกนี้บล็อกเดียว ─────────────
/** จังหวะพื้นฐานของ 1 หมัด (ms ที่ pace ×1) — user เลือก 520 เอง 28 ส.ค. หลังเล่นห้องเทียบ */
export const BEAT = 520
export const KO_MULT = 2          // หมัดที่ทำให้ใครสักคนตาย
export const FINISH_MULT = 4      // หมัดปิดเกม
/** หยุดให้อ่านตอนสกิลโปรก "ครั้งแรก" ของสกิลนั้นในไฟต์ — ครั้งซ้ำไม่หยุด */
export const SKILL_PAUSE = 200
/** ยกแรก (aura + onStart): เพ็ทแต่ละตัวได้ "โชว์ไทม์" ของตัวเองทีละตัว (แบนเนอร์ชื่อสกิล + หน้าเพ็ท + ผลสั้นๆ)
 *  เดิมขึ้นพร้อมกันทุกใบแล้วค้าง 1100ms ⇒ เสียงตีกัน อ่านไม่ทัน (user ขอเปลี่ยน 25 ก.ย. 2026) */
export const OPEN_SHOW_MS = 800
/** เลเจนด์: ครั้งแรกที่สกิลโปรกได้แบนเนอร์เต็ม (โชว์ไทม์) แทนชิปเล็ก — user ขอ 25 ก.ย. 2026 */
export const SKILL_SHOW_MS = 1000
/** แบนเนอร์เล็ก — สกิลที่ทำงานหลายครั้งต่อไฟต์ (29 ก.ย. user: "โชว์ครั้งเดียว = แบนเนอร์ใหญ่ สะใจ · หลายที = เล็กลงแต่ขึ้นบ่อย") */
export const SKILL_MINI_MS = 560
/** แบนเนอร์คู่หูค้างนานกว่าปกติ */
export const DUO_AIR = 1.5

/** กระจายเวลาหมัดปกติตามความแรง (0 = ทุกหมัดยาว BEAT เท่ากัน) — ความยาวไฟต์รวมเท่าเดิมเสมอ
 *  0.6 = user เลือกจากห้องเทียบ v4 (26 ก.ย. 2026): หมัดเบา ~0.43 วิ · หนัก ~0.73 วิ (ไฟต์ 424242)
 *  user: "เร็วจนตามไม่ทันว่าเลือดลด แต่ไม่อยากให้ยาน" (26 ก.ย. 2026) ⇒ เอาเวลาจากหมัดเบาไปให้หมัดหนัก
 *  อ่าน weight เพื่อ "แบ่ง" เวลาภายใน kind hit เท่านั้น — kind ยังเป็นตัวตัดสินว่าได้เวลาแบบไหน */
export const HIT_SPREAD = 0.6
/** หมัดเบาสุดยังต้องเหลืออย่างน้อยเท่านี้ของ BEAT — ต่ำกว่านี้การ์ดพุ่งไม่ทันเห็น */
export const HIT_MIN_MULT = 0.55

/** สัดส่วนเฟส [windup, motion, hitstop, tail] — แต่ละชุดต้องรวมได้ 1 พอดี (มีเทสคุม) */
export const SHAPE = {
  hit:    [0.28, 0.22, 0.08, 0.42],
  ko:     [0.24, 0.16, 0.18, 0.42],   // hitstop ยาวขึ้น = ค้างให้เห็นจังหวะน็อก ไม่ใช่ยืด tail ให้รอเปล่า
  finish: [0.26, 0.14, 0.20, 0.40],
}

/** สูตรความดัง — ทุกตัวคูณอยู่ในนี้ ไม่มีเลขลอยที่อื่น */
export const WEIGHT_CFG = { dmgFull: 0.30, dmgWeight: 0.70, crit: 0.18, super: 0.12 }

/** โหมดเร่ง (กดค้าง) ย่อเฉพาะหมัดปกติ — โมเมนต์ห้ามแตะ ไม่งั้นกลายเป็นปุ่มข้าม */
// openShow ย่อได้ครึ่งเดียว — ยกแรกมีได้ถึง 6 โชว์ติดกัน กดเร่งแล้วต้องรู้สึกว่าเร็วขึ้นจริง
export const FF_SCALE = { hit: 0.45, ko: 1, finish: 1, sub: 1, skill: 1, skillMoment: 1, openShow: 0.5, skillShow: 0.5 }

/** จังหวะเป็น-ตาย — ได้โมเมนต์เต็มเสมอ แม้เป็นครั้งซ้ำ */
// 'grit' = การกันตายชั้นที่ 2-3 ของแมว — runtime state ที่เกิดจากการกิน cheatDeath มาก่อน
// (ไม่มีวันเป็น part.effect · ดู battlePassives.runOnDeath) อยู่ในเซ็ตนี้ด้วยเหตุผลเดียวกับ cheatDeath
// เป๊ะ: จังหวะเป็น-ตายได้โมเมนต์เต็มเสมอ แม้เป็นครั้งซ้ำ — เดิมได้ skillQuiet 0ms ซึ่งขัดกับกฎบรรทัดนี้เอง
export const CLUTCH_EFFECTS = new Set(['revive', 'cheatDeath', 'saveAlly', 'grit', 'fullMoon'])

/** สกิลที่ได้ "แบนเนอร์ใหญ่ทุกครั้ง" (ไม่ใช่แค่ครั้งแรก) — ผลใหญ่ที่นานๆ มาที (user เคาะ 27 ก.ย.:
 *  "ให้แบนเนอร์แสดงซ้ำได้ถ้าอิมแพคจริง แบบ earth/lunar · เปิดไฟต์ควรมีอันเดียว")
 *  🌍 ฤดูทำงานรอบละครั้ง ⇒ ใบท้ายก้อนได้ skillShow · ใบอื่นในก้อนเดียวกัน (🌧️ ฟื้นทีละเพื่อน) ได้ bannerQuiet
 *  = พักผลไว้ลงพร้อมแบนเนอร์ (แพทเทิร์นเดียวกับ openQuiet→openShow) ไม่งั้นเลขฟื้นเด้งก่อนแบนเนอร์ขึ้น
 *  (🌙 เต็มดวงอยู่ใน CLUTCH_EFFECTS ได้แบนเนอร์ทุกครั้งอยู่แล้ว) */
export const BANNER_EVERY_TIME_EFFECTS = new Set(['seasonHot', 'seasonRain', 'seasonCold'])

/** effect ของ hook ที่ทำงาน "ก่อนไฟต์เริ่ม" (`setup` + `aura`) — ใช้ตัดกลุ่มยกแรก (ดู openCutOf)
 *  🔴 เพิ่ม effect ใหม่บน hook `aura`/`setup` เมื่อไหร่ ต้องมาเติมที่นี่ด้วยเสมอ — ไฟล์นี้ไม่ import อะไร
 *     จึงตรวจให้ไม่ได้ตอนคอมไพล์ · เทสข้ามไฟล์ใน battleBeats.test.js เป็นตัวคุมแทน
 *     ถ้าตกหล่น: openCutOf จะตัดกลุ่มยกแรกที่ตัวนั้นทันที ⇒ ป้ายออร่าเลิกขึ้นพร้อมกัน
 *     กลายเป็นทยอยขึ้นทีละใบ ซึ่งเป็นอาการที่สเปกบอกให้เลี่ยงตรงๆ */
export const OPENING_EFFECTS = new Set([
  'teamHp', 'teamAtk', 'teamAtkElement', 'teamCrit', 'enemyVuln',   // aura เดิม 5 ตัว
  'elementTrinity', 'teamLifesteal', 'teamDamageReduction',            // aura ใหม่ของ P2
  'stealStats',                                                        // hook setup — เอนจิน log ก่อน aura ทุกใบ
  'rarityBoost',                                                       // ☀️ ต.ค. 2569
  'seasonAnnounce',                                                    // 🌍 ประกาศฤดูตอนเปิดไฟต์ (แสดงผลล้วน)
  'antiHeal',                                                          // 🦊 ออร่าตัดฮีล (2 ธ.ค. 2026)
  'packFocus',                                                         // 🐺 ล็อกเป้าตอนเปิดไฟต์ (log หลัง aura ก่อนหมัดแรก)
])

export const DANGER_PCT = 0.25         // เลือดเหลือไม่เกินนี้ (ยังไม่ตาย) = โซนอันตราย
export const SURVIVE_PCT = 0.10        // ตกผ่านเส้นนี้ครั้งแรก = ป้าย "รอด!"

const ZERO = { windup: 0, motion: 0, hitstop: 0, tail: 0 }
const clamp01 = (v) => Math.max(0, Math.min(1, v))

/** แตกงบเวลา total ออกเป็น 4 เฟสตามสัดส่วนของ kind นั้น */
function phasesOf(total, shape) {
  return {
    windup:  total * shape[0],
    motion:  total * shape[1],
    hitstop: total * shape[2],
    tail:    total * shape[3],
  }
}

/** เวลาของ beat ตาม kind — ฟังก์ชันเดียวที่ตัดสินเรื่องเวลา (ห้ามมีที่อื่น) */
export function timingOf(kind) {
  switch (kind) {
    case 'hit':         return phasesOf(BEAT, SHAPE.hit)
    case 'ko':          return phasesOf(BEAT * KO_MULT, SHAPE.ko)
    case 'finish':      return phasesOf(BEAT * FINISH_MULT, SHAPE.finish)
    case 'skillMoment': return phasesOf(BEAT * KO_MULT, SHAPE.ko)
    case 'skill':       return { ...ZERO, hitstop: SKILL_PAUSE }
    case 'openShow':    return phasesOf(OPEN_SHOW_MS, SHAPE.ko)
    case 'skillShow':   return phasesOf(SKILL_SHOW_MS, SHAPE.ko)
    case 'skillMini':   return phasesOf(SKILL_MINI_MS, SHAPE.hit)
    case 'frozenTurn':  return phasesOf(BEAT, SHAPE.hit)   // ❄️ ตาที่ถูกแช่ค้างเท่าหนึ่งหมัด = เห็นว่า "ตีไม่ออก" (29 ก.ย. user)
    // sub · openQuiet · skillQuiet · round/end/ไม่รู้จัก = ผ่านไปเงียบๆ ไม่กินเวลา
    default:            return { ...ZERO }
  }
}

/** ความดังของหมัด 0..1 — มาจากของจริงล้วน ไม่มีอันดับ ไม่มีโควตา */
export function weightOf(e, dmgPct) {
  const ev = e || {}
  const base = clamp01((dmgPct || 0) / WEIGHT_CFG.dmgFull) * WEIGHT_CFG.dmgWeight
  const w = clamp01(base
    + (ev.crit ? WEIGHT_CFG.crit : 0)
    + (ev.eff === 'super' ? WEIGHT_CFG.super : 0))
  // ปัดทศนิยม 3 ตำแหน่ง — ค่านี้ไปโผล่ใน keyframes กับขนาดฟอนต์ ถ้าปล่อยเศษ float ไว้
  // จะได้ .9999999999999999 แทน 1 และค่าเดียวกันอาจต่างกันเล็กน้อยข้ามเครื่อง = เทสเปราะ
  return Math.round(w * 1000) / 1000
}

/** effect ที่ "ไม่ใช่สกิลของเพ็ทที่มันโผล่บน" จึงห้ามถูกกลืนเข้าก้อนจังหวะของเพ็ทตัวนั้น
 *  duoRegen = ของคู่หู 🐳🦭 แต่ยิงบนตัวผู้รับ · ถ้าจัดก้อนด้วย uid เฉยๆ มันจะไปเกาะกับพาสสีฟของเพ็ทใบนั้น
 *    (เช่น regenSelf ของ 🐼) แล้วถูกลดเป็น skillQuiet = ป้าย 💧 หายไปทั้งที่คู่หูทำงานอยู่ (วัดจริง 2 ไฟต์)
 *  teamLifesteal = ออร่าของ 🦇 แต่ยิงบนตัวที่ออกหมัด · ถ้าเพ็ทตัวเดียวมีทั้ง healOnAttack
 *    และ teamLifesteal สองใบจะติดกันบน uid เดียว แล้วกฎก้อนจะปิดเสียงใบแรกทิ้ง
 *  ✅ user เคาะ 3 ก.ย. 2026: "ก้อนหนึ่ง = สกิลของเพ็ทตัวเดียวยิงหลาย part · duoRegen ไม่ใช่แบบนั้น
 *     ให้มันมีโมเมนต์ของตัวเอง" — จึงกันออกจากก้อนตรงนี้ ไม่ใช่ไปยุ่งกับลำดับ event ในเอนจิน */
export const OUT_OF_GROUP_EFFECTS = new Set(['duoRegen', 'teamLifesteal'])

/** คีย์ของ "ก้อน" = เพ็ทหนึ่งตัวยิงสกิลของตัวเองติดกัน · effect ที่ไม่ใช่สกิลของใบนั้นได้คีย์ของตัวเอง */
// duoRegen ของคู่ (🐳🦭 ฟื้นพร้อมกันทั้งคู่) = ก้อนเดียวต่อฝั่ง ⇒ แบนเนอร์ "รางวัลคนเก่ง" ขึ้นครั้งเดียว ไม่ใช่ตัวละใบ
const groupIdOf = (e) => (e.effect === 'duoRegen' ? `${e.side || (e.uid || '')[0]}#duoRegen`
  : OUT_OF_GROUP_EFFECTS.has(e.effect) ? `${e.uid || ''}#${e.effect}` : (e.uid || ''))

/**
 * ตัดกลุ่ม "ยกแรก" ที่ตรงไหน
 *
 * ⚠️ ฉบับก่อนตัดที่ index ของ attack event แรก ซึ่งผิด เพราะ engine push event ของ
 *    runOnAttack (cleave/multiStrike/execute) **ก่อน** log ของหมัดเสมอ (battleEngine.js hit())
 *    ⇒ สกิลโจมตีของตัวที่ตีคนแรก ถูกกลืนเข้ากลุ่มยกแรกทุกไฟต์ แล้วไม่เคยได้ประกาศตอนโปรกจริง
 *    แก้: ตัดที่ passive ตัวแรกที่ "ไม่ใช่ของเปิดไฟต์" หรือที่ attack แรก แล้วแต่อะไรมาก่อน
 */
function openCutOf(evts) {
  for (let i = 0; i < evts.length; i++) {
    const e = evts[i]
    if (!e) continue
    if (e.t === 'attack') return i
    if (e.t === 'passive' && !OPENING_EFFECTS.has(e.effect)) return i
    if (e.t === 'round' || e.t === 'end') return i
  }
  return evts.length
}

/**
 * @param {Array} log  log จาก simulateBattle()
 * @param {Object} maxHpByUid  uid → maxHp (จาก buildCombatant) — uid ที่ขาดถูกมองเป็น 1 กันหารศูนย์
 * @returns {Array} beat[] ยาวเท่า log เสมอ (1 event = 1 beat) เพื่อให้ index ตรงกับของเดิม
 */
// showPets: Set ของ petId ที่ครั้งแรกของสกิลได้โชว์ไทม์ (skillShow) แทน skill · ครั้งเดียวต่อตัวต่อไฟต์
export function buildBeats(log, maxHpByUid, { rng = null, showPets = null, hitSpread = HIT_SPREAD, statsBase = null, bannerByCount = false, duoPairs = null } = {}) {
  const evts = joinDuoOpening(withStatDeltas(Array.isArray(log) ? log : [], statsBase), duoPairs)
  const mh = maxHpByUid || {}

  // ── pass 1: %เลือดที่หายจริงของทุกหมัด ──
  // sub = หมัดลูกของ cleave/multiStrike — อยู่ใน beat ของหมัดหลัก ไม่นับเป็นจังหวะใหม่
  // (ไม่งั้น cerberus ที่โดน 3 ตัว = 3 จังหวะ ⇒ ไฟต์ยืดตามจำนวน passive ในทีม)
  const info = evts.map((e) => {
    const ev = e || {}
    if (ev.t !== 'attack') return null
    const max = mh[ev.target] > 0 ? mh[ev.target] : 1
    return {
      dmgPct: (ev.dmg || 0) / max,
      hpPctAfter: Math.max(0, (ev.targetHpAfter || 0) / max),
    }
  })

  // ── หมัดปิดเกม — **นับหมัดลูกด้วย** (user เคาะ 5 ก.ย.) ────────────────────────────────
  // ⚠️ ฉบับก่อนเขียนว่า "attack ใบสุดท้ายของ log" แล้วอ้างว่าครอบคลุมก้อนสะท้อนเกราะด้วย — **ไม่จริง**
  //    และเป็นบั๊กที่รีวิวจับได้จาก log ไฟต์จริง: `strike()` push attack event ของตัวเอง *ท้ายสุด* เสมอ
  //    (battleEngine.js) ⇒ หมัดสวนของฟีนิกซ์กับหมัดสะท้อนของเกราะ ซึ่งลงจริง "หลัง" หมัดแม่
  //    กลับไปนั่งอยู่ "ก่อน" หมัดแม่ใน log · ลำดับใน log กลับหัวกับความจริงเฉพาะสองตระกูลนี้
  //    (cleave/multiStrike ถูก log ต่อท้ายหมัดแม่ ลำดับตรงกับความจริงอยู่แล้ว = ส่วนที่กฎเดิมคุมได้จริง)
  //
  // กฎ: ใบท้าย log คือหมัดปิดเกม **เว้นแต่** ใบนั้นไม่ได้ฆ่าใครทั้งที่ไฟต์จบด้วยการล้างทีม
  //     ⇒ คนที่ปิดไฟต์คือหมัดสวน/สะท้อนที่ถูก log คร่อมไว้ข้างหน้ามัน
  //   · `dead !== true` ไม่ใช่การเดา — หมัดสวนเกิดได้ต่อเมื่อ runOnDeath "กันตายไว้ได้" เท่านั้น
  //     หมัดแม่ที่มีหมัดสวนตามมาจึงเป็น dead:false เสมอโดยโครงสร้าง · และเงื่อนไขนี้เองที่กันหมัดลูกของ
  //     "บีตก่อนหน้า" (cleave/multiStrike ใส่ลายเซ็นเดียวกันได้เป๊ะ — วัดเจอใน log จริง) ไม่ให้ถูกหยิบผิดตัว
  //   · เช็คล้างทีมจาก end event: จบเพราะหมดรอบ = ไม่มี "หมัดที่ปิดไฟต์" ให้หา ใบท้ายถือบีตไว้ตามเดิม
  //     (ไม่มี end event = ไม่รู้ ⇒ ไม่ขยับ) — ถ้าไม่มีข้อนี้ ไฟต์ที่หมดรอบหลังมีคนตายไปแล้ว
  //     บีตปิดเกมจะกระโดดย้อนไปกลาง log
  //   · ลายเซ็นของสองตระกูล = `sub` + "ผู้ตีคือเป้าของหมัดแม่" (เอนจินยิงทั้งคู่ด้วย strike(tg, …, sub))
  //
  // ✅ P2c-2 (10 ก.ย. 2026) — ข้อจำกัดเดิมตรงนี้ปิดแล้ว: เอนจินบันทึกการตายเงียบ (หนาม · guardian ·
  //    aoeOpener) ลง log เป็นใบ attack แบบ `silent: true` ที่แบก `dead` ครบแล้ว (สเปก 2026-09-10)
  //    ⇒ ไฟต์ที่จบด้วยการตายเงียบไม่มีใบท้าย dead:false ค้างอีกต่อไป และ finishAt ชี้ใบที่ปิดจริงเสมอ
  //    (ด่านวัด: `node scripts/death-audit.mjs` ต้องได้ 0 ไฟต์)
  //
  // `endsFight` = log ก้อนนี้เป็นไฟต์ที่จบจริงหรือเปล่า · เอนจินใส่ `end` ให้ทุกไฟต์เสมอ
  // ใช้เป็นเงื่อนไขของกฎ "อะไรที่อยู่หลังใบปิดเกมต้องเงียบ" (หนี้ §7.6 ข้อ 5) — log ท่อนเดียวจาก
  // เทส/เครื่องมือที่ไม่มี `end` ไม่มีสิทธิ์ตัดสินว่าอะไรอยู่ "หลังไฟต์จบ"
  const endsFight = evts.some(e => e && e.t === 'end')
  let finishAt = -1
  for (let i = evts.length - 1; i >= 0; i--) {
    const ev = evts[i]
    if (ev && ev.t === 'attack') { finishAt = i; break }
  }
  const lastAt = finishAt
  if (finishAt >= 0 && evts[finishAt].dead !== true) {
    const end = evts[evts.length - 1]
    const wiped = !!end && end.t === 'end' && (end.hpPctA === 0 || end.hpPctB === 0)
    const tgt = evts[finishAt].target
    if (wiped) {
      for (let i = finishAt - 1; i >= 0; i--) {
        const ev = evts[i]
        if (!ev || ev.t !== 'attack' || ev.sub !== true || ev.attacker !== tgt) break
        if (ev.dead === true) { finishAt = i; break }
      }
    }
  }

  // ใบอื่นที่อยู่ในบีตเดียวกับหมัดปิดเกม → ยกเวลาให้ใบที่ปิดไฟต์คนเดียว (แพทเทิร์นเดียวกับ openQuiet→openShow)
  const finishGroup = new Set()
  for (let i = finishAt; i >= 0; i--) {
    const ev = evts[i]
    if (!ev || ev.t !== 'attack') break
    if (i !== finishAt) finishGroup.add(i)
    if (!ev.sub) break                    // ถึงหมัดหลักของบีตแล้ว รวมมันด้วยแล้วหยุด
  }
  // หมัดแม่ที่ถูก log ไว้ "หลัง" หมัดปิดเกม (ตระกูลหมัดสวน/สะท้อน) อยู่บีตเดียวกัน ⇒ ห้ามกินเวลาต่อท้าย
  // ไม่งั้นจอเล่นบีตปิดเกม ×4 จบแล้วยังมีหมัดปกติตามมาอีกดอก ทั้งที่ไฟต์จบไปแล้ว
  for (let i = finishAt + 1; i <= lastAt; i++) if (evts[i] && evts[i].t === 'attack') finishGroup.add(i)

  // ── pass 2: แจก kind ให้ passive ──
  // ยกแรกทุกตัวได้ timing 0 ยกเว้น "ตัวสุดท้ายของกลุ่ม" ที่ถือเวลาค้างไว้ทั้งก้อน
  // → replay ยิงป้ายรัวจนครบ (ห่างกัน 0ms = ตาเห็นเป็นพร้อมกัน) แล้วค้างทีเดียว
  // ทำแบบนี้เพราะต้องคง "1 event = 1 beat" ไว้ (index ต้องตรงกับ log)
  const pKind = new Map()
  const openCut = openCutOf(evts)
  const duoOf = new Map()
  for (const [a, b] of duoPairs || []) { duoOf.set(a, a + '&' + b); duoOf.set(b, a + '&' + b) }
  {
    // ยกแรก: ก้อนละเพ็ท (event ติดกันของ uid เดียวกัน) → ใบท้ายก้อนได้ openShow ถือเวลาโชว์ · ใบอื่น openQuiet 0ms
    //   (ผลของใบ openQuiet ถูกพักไว้ลงพร้อมโชว์ของก้อนตัวเอง — ดู BattleReplay.applyPassive)
    for (let i = 0; i < openCut; i++) {
      const e = evts[i]
      if (!e || e.t !== 'passive') continue
      const nx = evts[i + 1]
      const same = (x) => x.uid === e.uid || (duoOf.has(e.uid) && duoOf.get(x.uid) === duoOf.get(e.uid))
      const lastOfChunk = !(i + 1 < openCut && nx && nx.t === 'passive' && same(nx))
      pKind.set(i, lastOfChunk ? 'openShow' : 'openQuiet')
    }

    // ที่เหลือ: ครั้งแรกของสกิลนั้นได้หยุดสั้นๆ · ครั้งซ้ำเงียบ · จังหวะเป็น-ตายได้โมเมนต์เต็ม
    // 🔑 เพ็ทตัวเดียวยิงหลาย part ติดกัน = "ก้อนเดียว" ⇒ ใบสุดท้ายของก้อนถือเวลาคนเดียว
    //    ที่เหลือ 0ms (แพทเทิร์นเดียวกับ openQuiet/openShow ของยกแรก)
    //    ถ้าไม่ทำ เพ็ท 3 part จะได้ SKILL_PAUSE × 3 = หยุด 600ms ติดกันในจังหวะเดียว
    // ⚠️ คีย์ตัวดักซ้ำต้องมีลำดับ part ด้วย ไม่งั้นสอง part ที่ effect เดียวกัน
    //    ใบที่สองจะถูกลดเป็น skillQuiet แล้วหายไปเงียบๆ
    // 🔒 ลำดับที่ใส่ในคีย์ต้องนับ "ใบที่เท่าไรของ effect นี้ในก้อนปัจจุบัน" (nth ต่อ-effect)
    //    ไม่ใช่ตำแหน่งดิบของ event ในก้อน (0,1,2,... ไม่สน effect) — เพราะตำแหน่งดิบขยับได้เวลา
    //    "พาร์ตข้างเคียงในก้อนเดียวกัน" มีเงื่อนไขข้าม ตัวอย่างจริงจาก P2c: 🐍 อูโรโบรอส มี
    //    parts: [regenSelf, stackAtk] บน onRound และ regenSelf ข้ามตัวเองเวลาเลือดเต็ม
    //    (battlePassives.js: `if (u.hp >= u.maxHp) continue`) ⇒ รอบเลือดเต็ม ก้อนมีแค่ [stackAtk]
    //    (ตำแหน่งดิบ 0) รอบเลือดพร่อง ก้อนมี [regenSelf, stackAtk] (stackAtk ตำแหน่งดิบขยับเป็น 1)
    //    ถ้าคีย์ผูกกับตำแหน่งดิบ stackAtk จะได้คนละคีย์ทุกครั้งที่ regenSelf ข้าม/ไม่ข้าม สลับกัน
    //    ⇒ ประกาศซ้ำทุกครั้งที่ข้ามเส้นเลือดเต็ม/พร่อง = หยุด 200ms ที่ไม่ควรมี
    //    นับแยกต่อ-effect แก้ปัญหานี้เพราะ stackAtk เป็น "ใบที่ 0 ของ stackAtk ในก้อน" เสมอ
    //    ไม่ว่า regenSelf จะร่วมก้อนด้วยหรือไม่ — คีย์เดิม ยังถูกจับเป็นครั้งซ้ำถูกต้อง
    const seen = new Set()
    const shown = new Set()    // uid ที่ได้ skillShow ไปแล้ว
    let groupId = null
    let groupEffCount = null   // Map: effect → กี่ใบของ effect นี้แล้วในก้อนปัจจุบัน
    for (let i = openCut; i < evts.length; i++) {
      const e = evts[i]
      if (!e || e.t !== 'passive') { groupId = null; groupEffCount = null; continue }
      // 🔴 หนี้ §7.6 ข้อ 5: event ชนิด passive ไม่ผ่าน finishAt/finishGroup (รับ kind จาก pass นี้แทน)
      //    ⇒ stackAtk (onKill) ของการฆ่าที่ปิดไฟต์ (runOnKill ยิงหลังหมัดที่ปิดเสมอ เพราะการฆ่าที่ปิด
      //    ไฟต์ไม่เคยเข้าลูป while) ได้ 'skill' 200ms = เล่นต่อทั้งที่ไฟต์จบไปแล้ว
      //    ไฟต์จบแล้วไม่มีอะไรเล่นต่อ — เงียบเสมอ ไม่ว่าจะเป็น CLUTCH_EFFECTS หรือไม่
      //    (finishAt คำนวณเสร็จก่อนถึงบล็อกนี้แล้ว — อ่านค่ามาใช้ตรงๆ ห้ามคำนวณซ้ำ)
      // ⚠️ ต้องมี `end` ใน log ด้วย: finishAt คือ "ใบปิดเกม" ก็ต่อเมื่อ log เป็นไฟต์ที่จบจริง
      //    ถ้าไม่มี end (log ท่อนเดียวจากเทส/เครื่องมือ) มันเป็นแค่ "หมัดสุดท้ายเท่าที่เห็น"
      //    ⇒ ไม่มีสิทธิ์ตัดสินว่าอะไร "หลังไฟต์จบ" · เอนจินจริงใส่ end ให้ทุกไฟต์เสมอ
      if (endsFight && finishAt >= 0 && i > finishAt) { pKind.set(i, 'skillQuiet'); groupId = null; groupEffCount = null; continue }
      const uid = e.uid || ''
      const gid = groupIdOf(e)
      if (gid !== groupId) { groupId = gid; groupEffCount = new Map() }
      const eff = e.effect || ''
      const nth = groupEffCount.get(eff) || 0
      groupEffCount.set(eff, nth + 1)
      const key = `${uid}:${eff}:${nth}`
      const first = !seen.has(key)
      seen.add(key)
      const next = evts[i + 1]
      const lastOfGroup = !(next && next.t === 'passive' && groupIdOf(next) === gid)
      // ❄️ ข้ามตา (frozen/fxKind 'skip') ไม่ใช่ "สกิลของเพ็ทตัวนั้นทำงาน" — มันคือตัวที่ถูกแช่แข็ง
      //    เอนจินยังยิงเป็น t:'passive' บน uid ของเหยื่อ (battleEngine.js hit()) ⇒ ถ้าไม่กันไว้ตรงนี้
      //    เพ็ทเลเจนด์ (☀️ ออร่าล้วน) ที่บังเอิญโดนแช่แข็งเป็นครั้งแรกของ uid ตัวเอง จะชิงเอาโชว์ไทม์จริง
      //    (skillShow) ไปให้ตาที่ถูกข้าม — แบนเนอร์ขึ้นชื่อ "แช่แข็ง" พร้อมเสียงประจำตัว แล้วใช้โชว์ไทม์ทิ้ง
      //    ก่อนที่สกิลจริงจะได้พูดอะไรเลย ⇒ ต้องตกไปทาง 'skill'/'skillQuiet' เสมอ และห้ามนับเข้า `shown`
      //    (ตัวเองยังไม่ได้โชว์ไทม์จริง — ครั้งหน้าที่สกิลจริงทำงานต้องยังมีสิทธิ์ได้ skillShow)
      // 🧾 ดาเมจ/ฟื้นจากสถานะท้ายตา (statusTick) ก็เป็นผลบนตัวเหยื่อ ไม่ใช่สกิลของมัน — กันแบบเดียวกัน
      const isFreezeSkip = e.fxKind === 'skip' || e.effect === 'statusTick'
      // 👹 ตาง้างของโอนิ (27 ก.ย. 2026) ไม่มีหมัดตามมา = ต้องเป็น beat ของตัวเองทุกครั้ง (ห้าม skillQuiet 0ms
      //    ไม่งั้นตาง้างครั้งที่ 2+ หายวับ) · ต่างจากตาที่ถูกแช่แข็ง: ง้างคือสกิลจริง ⇒ ครั้งแรกได้โชว์ไทม์
      //    (แบนเนอร์ขึ้นพร้อมชาร์จ — user เคาะ) ครั้งต่อไปได้ 'skill'
      const isWindup = e.fxKind === 'windup'
      if (CLUTCH_EFFECTS.has(e.effect) || e.boo) pKind.set(i, 'skillMoment')   // 👻 แบร่ = โมเมนต์ ค้างจังหวะยาวให้ผีโฉบครบ
      else if (BANNER_EVERY_TIME_EFFECTS.has(e.effect)) { pKind.set(i, lastOfGroup ? 'skillShow' : 'bannerQuiet'); if (lastOfGroup) shown.add(uid) }
      else if (!lastOfGroup && !isWindup) pKind.set(i, 'skillQuiet')
      else if (!isFreezeSkip && first && showPets?.has(e.petId) && !shown.has(uid)) { pKind.set(i, 'skillShow'); shown.add(uid) }
      else pKind.set(i, (first || isWindup) ? 'skill' : 'skillQuiet')
    }
  }

  // ── pass 2.5 (bannerByCount): ขนาดแบนเนอร์ตามจำนวนครั้งที่สกิลของเพ็ทตัวนั้นทำงานทั้งไฟต์ ──
  //   ครั้งเดียว → skillShow (แบนเนอร์ใหญ่) · หลายครั้ง → ครั้งแรก skillMini ส่วนครั้งซ้ำคง skillQuiet
  //   (จอเป็นคนยิงแบนเนอร์เล็กแบบไม่กินเวลาให้เอง) · ยกแรก/skillMoment (ฟื้น/กันตาย) ไม่แตะ = ใหญ่เสมอ
  //   นับ "ก้อน" ไม่ใช่ event (เพ็ทยิงหลาย part ติดกัน = ครั้งเดียว) · ตาถูกแช่แข็งไม่นับ
  if (bannerByCount) {
    const procs = new Map()
    for (let i = openCut; i < evts.length; i++) {
      const e = evts[i]
      if (!e || e.t !== 'passive' || e.fxKind === 'skip' || e.effect === 'statusTick' || !pKind.has(i)) continue
      const nx = evts[i + 1]
      if (nx && nx.t === 'passive' && groupIdOf(nx) === groupIdOf(e)) continue   // ไม่ใช่ใบท้ายก้อน
      const k = pKind.get(i)
      if (k === 'skillQuiet' && endsFight && finishAt >= 0 && i > finishAt) continue
      procs.set(e.uid, (procs.get(e.uid) || 0) + 1)
    }
    for (const [i, k] of pKind) {
      const e = evts[i]
      if (e?.fxKind === 'skip' && i >= openCut && !(endsFight && finishAt >= 0 && i > finishAt)) { pKind.set(i, 'frozenTurn'); continue }
      if (i < openCut || !e || e.fxKind === 'skip') continue
      const many = (procs.get(e.uid) || 0) > 1
      // 👹 ฟาดล้มแล้วตีต่อ = เกิดไม่บ่อยและเป็นโมเมนต์ ⇒ แบนเนอร์ใหญ่เสมอ (29 ก.ย. user)
      if (e.fxKind === 'chain' && k !== 'skillMoment') { pKind.set(i, 'skillShow'); continue }
      // 🌙 เฟสดับ/เสี้ยว ไม่มีแบนเนอร์ — ป้ายนับ 1/3 2/3 บนหัวบอกแทน · เต็มดวงยังใหญ่ (29 ก.ย. user: "คำที่ขึ้นรกไป")
      if (e.effect === 'moonPhase') { pKind.set(i, 'skillQuiet'); continue }
      if (k === 'skill') pKind.set(i, many ? 'skillMini' : 'skillShow')
      else if (k === 'skillShow' && many) pKind.set(i, 'skillMini')
    }
  }

  // ── pass 3: ประกอบ beat ตามลำดับ log จริง (danger/survive ต้องไล่ตามเวลา) ──
  const belowSurvive = new Set()
  const out = evts.map((e, i) => {
    const ev = e || {}
    const inf = info[i]

    if (!inf) {
      const kind = pKind.get(i) || null
      // 🔴 `kind` ที่ใส่ตรงนี้ทับฟิลด์ชื่อเดียวกันของ event เดิมเสมอ — ชนิดผลของ passive
      //    จึงต้องชื่อ `fxKind` (ดู battlePassives.js) ห้ามมีใครส่ง `kind` มากับ event อีก
      return {
        ...ev, kind, weight: 0, timing: timingOf(kind),
        dmgPct: 0, hpPctAfter: 1, kill: false, danger: false, survive: false,
      }
    }

    // หมัดลูกไม่กินเวลา แต่ยังมี weight ของตัวเอง (จึงเบากว่าหมัดหลักโดยอัตโนมัติ ไม่ต้อง hardcode)
    // 🔒 นี่คือจุดที่บั๊กเดิมอยู่: เมื่อก่อน tier=null แล้ว applyImpact ตกลง else ตัวสุดท้าย
    //    = ได้เอฟเฟกต์ระดับหมัดปิดเกม 11.5 ครั้ง/ไฟต์ · ตอนนี้ kind มีค่าเสมอ ไม่มีทางตกท้าย
    const kind = i === finishAt ? 'finish'
      : (finishGroup.has(i) || ev.sub) ? 'sub'
      : (ev.dead === true ? 'ko' : 'hit')

    const alive = inf.hpPctAfter > 0
    const danger = alive && inf.hpPctAfter <= DANGER_PCT
    let survive = false
    if (alive && inf.hpPctAfter < SURVIVE_PCT) {
      if (!belowSurvive.has(ev.target)) { survive = true; belowSurvive.add(ev.target) }
    } else if (alive) {
      belowSurvive.delete(ev.target)     // เผื่อระบบฮีลในอนาคต
    }

    return {
      ...ev,
      kind,
      weight: weightOf(ev, inf.dmgPct),
      timing: timingOf(kind),
      dmgPct: inf.dmgPct,
      hpPctAfter: inf.hpPctAfter,
      kill: ev.dead === true,            // แยกจาก kind — ตายเมื่อไหร่ก็เล่นอนิเมชันน็อกเสมอ
      danger, survive,
    }
  })
  // 💗 แบนเนอร์คู่ (รางวัลคนเก่ง/โลกเอียง) ค้างนาน ×1.5 — ยังสั้นกว่าโชว์สองตัวแยกกัน (29 ก.ย. user)
  const BIG = new Set(['openShow', 'skillShow', 'skillMini'])
  const isDuoBeat = (b) => b.t === 'passive' && BIG.has(b.kind) && duoOf.has(b.uid)
    && (b.effect === 'duoRegen' || OPENING_EFFECTS.has(b.effect))
  for (let i = 0; i < out.length; i++) if (isDuoBeat(out[i])) {
    const t = out[i].timing
    out[i] = { ...out[i], duo: true, timing: { windup: t.windup * DUO_AIR, motion: t.motion * DUO_AIR, hitstop: t.hitstop * DUO_AIR, tail: t.tail * DUO_AIR } }
  }
  // 🤍 หมัดตีซ้ำของมาสก์กระต่าย (echo) — หมัดแรกเล่นปกติ แล้วหมัดซ้ำทั้งหมดแบ่งเวลาของหมัดปกติ 1 หมัดกัน
  //    (user 18 ต.ค. 2026: "ตีกี่ครั้งรวบให้เวลาเท่าหมัดปกติ 1 หมัด") · เดิม sub กินเวลา 0 = หมัดซ้ำลงพร้อมกันหมด
  //    บีตที่มีหมัดปิดไฟต์อยู่ด้วย ปล่อยตามกฎ finishGroup เดิม (เวลาทั้งก้อนเป็นของใบปิดเกม)
  spaceEchoes(out)
  const spread = spreadHits(out, hitSpread)
  return rng ? shuffleOpening(spread, openCut, rng) : spread
}

/** ให้เวลากับหมัด echo ในแต่ละบีต: รวมกันเท่าหมัด hit 1 หมัด แบ่งเท่าๆ กัน (แก้ array เดิม — เรียกจาก buildBeats เท่านั้น) */
export function spaceEchoes(beats) {
  const h = timingOf('hit')
  const total = h.windup + h.motion + h.hitstop + h.tail
  let group = []
  const flush = () => {
    const echoes = group.filter(i => beats[i].echo && beats[i].kind === 'sub')
    if (echoes.length && !group.some(i => beats[i].kind === 'finish')) {
      const each = total / echoes.length
      for (const i of echoes) beats[i] = { ...beats[i], timing: { windup: 0, motion: 0, hitstop: each * 0.35, tail: each * 0.65 } }
    }
    group = []
  }
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i]
    if (b.t !== 'attack') continue
    if (!b.sub) flush()          // หมัดหลักใบใหม่ = เริ่มบีตใหม่
    group.push(i)
  }
  flush()
  return beats
}

/** แบ่งเวลาของหมัดปกติใหม่ตาม weight — ผลรวมเวลาของหมัดปกติทั้งไฟต์เท่าเดิมเป๊ะ (ไม่แก้ array เดิม) */
export function spreadHits(beats, s) {
  // เส้นปกติ (s=0 หรือ W=0): hitMult ต้องมี = 1 เสมอ ตามสเปก "hit ได้ฟิลด์ hitMult (1 เมื่อ s=0)"
  if (!(s > 0)) return beats.map(b => (b.kind === 'hit' ? { ...b, hitMult: 1 } : b))
  const hits = beats.filter(b => b.kind === 'hit')
  const W = hits.reduce((sum, b) => sum + (b.weight || 0), 0) / (hits.length || 1)
  if (!(W > 0)) return beats.map(b => (b.kind === 'hit' ? { ...b, hitMult: 1 } : b))
  const raw = new Map()
  // ⚠️ clamp ล่างใช้ก่อนการปรับขนาด → หลังจาก k×m อาจตกต่ำกว่า HIT_MIN_MULT ได้ ถ้า k<1
  for (const b of hits) raw.set(b, Math.max(HIT_MIN_MULT, (1 - s) + s * ((b.weight || 0) / W)))
  const k = hits.length / [...raw.values()].reduce((a, v) => a + v, 0)
  return beats.map(b => {
    if (b.kind !== 'hit') return b
    const m = raw.get(b) * k
    return { ...b, hitMult: m, timing: phasesOf(BEAT * m, SHAPE.hit) }
  })
}

/** แปลง `statsAfter` (ค่าเต็มของทั้งทีม ณ จุดนั้นใน log) → `statsDelta` (เฉพาะส่วนต่างของตัวที่ขยับ)
 *  🔑 ทำไมต้องเป็นส่วนต่าง: shuffleOpening สลับลำดับยกแรก ⇒ ถ้า UI เอาค่าเต็มไปทับ
 *     ใบที่อยู่ท้าย log แต่ถูกสลับมาเล่นก่อน จะเขียนค่า "อนาคต" ลงการ์ด แล้วใบต้น log มาทับกลับเป็นค่าเก่า
 *     = เลข ATK/HP บนการ์ดถอยหลังและจบยกแรกผิด (บั๊กที่ user เจอ 29 ก.ย.) · บวกส่วนต่างสลับลำดับได้ผลรวมเท่าเดิม
 *  ไม่มี base (log เก่า/เทส) = คืนของเดิมไม่แตะ · ไม่แก้ event เดิม (คืน object ใหม่เฉพาะใบที่มี statsAfter) */
export function withStatDeltas(evts, base) {
  if (!base) return evts
  const cur = {}
  for (const [uid, v] of Object.entries(base)) cur[uid] = { atk: v.atk, maxHp: v.maxHp }
  return evts.map(e => {
    if (!e || !e.statsAfter) return e
    const d = {}
    for (const [uid, v] of Object.entries(e.statsAfter)) {
      const was = cur[uid] || v
      const dAtk = (v.atk ?? was.atk) - was.atk, dHp = (v.maxHp ?? was.maxHp) - was.maxHp
      if (dAtk || dHp) d[uid] = { atk: dAtk, maxHp: dHp }
      cur[uid] = { atk: v.atk ?? was.atk, maxHp: v.maxHp ?? was.maxHp }
    }
    return { ...e, statsDelta: d }
  })
}

/** 💗 คู่หู (รางวัลคนเก่ง · โลกเอียง): ย้ายใบยกแรกของคู่ให้อยู่ติดกัน ⇒ ก้อนเดียว แบนเนอร์เดียว (29 ก.ย. user)
 *  ยกแรกเกิดพร้อมกันทั้งหมด (shuffleOpening สลับได้อยู่แล้ว) จึงย้ายลำดับได้โดยไม่เปลี่ยนผล · statsDelta คิดก่อนหน้านี้แล้ว */
export function joinDuoOpening(evts, pairs) {
  if (!pairs?.length) return evts
  const cut = openCutOf(evts)
  const head = evts.slice(0, cut), tail = evts.slice(cut)
  for (const [a, b] of pairs) {
    const firstA = head.findIndex(e => e?.t === 'passive' && (e.uid === a || e.uid === b))
    if (firstA < 0) continue
    const mine = head.filter(e => e?.t === 'passive' && (e.uid === a || e.uid === b))
    const rest = head.filter(e => !(e?.t === 'passive' && (e.uid === a || e.uid === b)))
    rest.splice(Math.min(firstA, rest.length), 0, ...mine)
    head.splice(0, head.length, ...rest)
  }
  return head.concat(tail)
}

/** สลับลำดับโชว์ของยกแรกทีละก้อน (ก้อน = เพ็ทหนึ่งตัว) — ทุกอย่างในยกแรกเกิดพร้อมกันอยู่แล้ว (aura)
 *  ลำดับบนจอจึงเป็นแค่การแสดงผล สลับได้โดยไม่เปลี่ยนผลไฟต์ · จำนวน beat ยังเท่าเดิม (ก้อนย้ายทั้งก้อน) */
export function shuffleOpening(beats, openCut, rng) {
  const chunks = []
  let cur = []
  for (let i = 0; i < openCut; i++) {
    cur.push(beats[i])
    if (beats[i].kind !== 'openQuiet') { chunks.push(cur); cur = [] }   // openShow ปิดก้อน
  }
  if (cur.length) chunks.push(cur)
  for (let i = chunks.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [chunks[i], chunks[j]] = [chunks[j], chunks[i]]
  }
  return [...chunks.flat(), ...beats.slice(openCut)]
}

/** คูณเวลาตาม pace (รสนิยม) และ ff (กดค้างเร่ง) — ไม่แก้ beat เดิม */
export function scaleTiming(beat, { pace = 1, ff = false } = {}) {
  const t = (beat && beat.timing) || ZERO
  // 🤍 หมัดซ้ำกระต่าย (echo) เร่งตามหมัดปกติ — รวมกันต้องเท่า 1 หมัดทั้งตอนเล่นปกติและตอนเร่ง
  const fk = beat?.echo && beat.kind === 'sub' ? 'hit' : beat?.kind
  const ffK = (ff && fk) ? (FF_SCALE[fk] ?? 1) : 1
  const k = pace * ffK
  return { windup: t.windup * k, motion: t.motion * k, hitstop: t.hitstop * k, tail: t.tail * k }
}

export function beatDuration(beat, opts) {
  const t = scaleTiming(beat, opts)
  return t.windup + t.motion + t.hitstop + t.tail
}

export function totalDuration(beats, opts) {
  return (beats || []).reduce((s, b) => s + beatDuration(b, opts), 0)
}

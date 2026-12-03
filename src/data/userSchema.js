// ════════════════════════════════════════════════════════════
//  User document schema — single source of truth for defaults,
//  new-account seeding, and read-time normalization + migrations.
//
//  Why: fields used to be defaulted ad-hoc with `userData?.x || default`
//  scattered across the app, and migrations lived inline in the snapshot
//  handler. Centralising here means a view never crashes on a missing
//  field, and one-time migrations have a single home.
// ════════════════════════════════════════════════════════════

import { getPetDef } from './index.js'

// NEUTRAL defaults for an existing account that happens to be missing a
// field. NOTE: coins defaults to 0 here (safe) — the 2000 welcome bonus is
// applied only when SEEDING a brand-new account (see newUserDoc).
export const USER_DEFAULTS = {
  customPhoto: null,
  photoMini: null,     // ตัวจิ๋วของ customPhoto — ตัวเดียวที่ขี่ไปกับ roster ได้ (utils/photo.js)
  photoMiniSize: null, // ขนาดของตัวจิ๋ว (px) — ต่างจาก MINI_SIZE = รุ่นเก่า หน้าฉันสร้างใหม่ให้
  coins: 0,
  wishDay: null,       // ⛲ วันที่ขอพรที่น้ำพุล่าสุด (dayKey) · utils/fountainWish.js
  quests: {},          // 🗺️ เควสในสวน { <id>: ขั้น } · data/parkQuests.js
  companion: { bought: 0, buyDay: '', buyN: 0, active: null, owned: {} },   // 🐾 คู่หู (utils/companion.js companionOf กันค่าเพี้ยน)
  wishCoins: 0,        // เงินที่ได้จากการขอพรครั้งล่าสุด
  pets: [],
  activePets: [null, null, null],
  supportPet: null,    // 🎗️ ช่องซัพพอร์ตของทีมที่ใช้อยู่ (species id) · ว่าง = ไม่มีซัพพอร์ต (30 พ.ย. 2026)
  teamSupports: {},     // ซัพพอร์ตของทีม 1/2/3 {"0": id|null} (utils/teamPresets.js)
  pvpVictories: 0,
  studentId: null,
  nickname: null,
  realName: null,
  track: null,
  quizHigh: 0,
  drugHigh: 0,
  ctHigh: 0,
  quizCoinDate: null,   // ⚠️ deprecated 11 ก.ค. (ปลดเพดานเหรียญควิซ) — ไม่มีใครเขียนแล้ว อย่าใช้เป็นเงื่อนไข
  quizCoinsToday: 0,    // ⚠️ deprecated เช่นกัน
  studyCoinDate: null,  // YYYY-MM-DD of last study (SRS) coin earning (daily cap)
  studyCoinsToday: 0,   // study coins earned today (capped)
  towerFloor: 1,
  towerBest: 0,
  towerLastReset: null,
  lastDaily: null,
  contact: { phone: '', ig: '', line: '' },
  likes: 0,
  likedBy: {},
  totalSpent: 0,
  pityClaimedRounds: 0,
  qToday: null,            // { d: dayKey, n } ข้อสอบที่ทำวันนี้ (หลอดเป้าวันนี้หน้าแรก)
  focusSecs: 0,            // lifetime: เวลาโฟกัสสะสม (วินาที) — การ์ดสมาชิก + ความสำเร็จ (useFocusMode 22 พ.ย. 2026)
  focusDay: null,          // { d, secs, coins } ยอดโหมดโฟกัสวันนี้ (โชว์)
  focusBank: null,         // { secs, c } กระปุกเหรียญโฟกัส (เต็ม 2 ชม.) · c = เวลารับครั้งล่าสุด
  focusClaimAt: null,      // serverTimestamp รับครั้งล่าสุด — ยอดรับ ≤ เวลาจริงที่ผ่านไป
  quizDoneTotal: 0,        // lifetime: ข้อสอบที่ทำ (achievement)
  studyReviewedTotal: 0,   // lifetime: แฟลชการ์ดที่ทบทวน (achievement)
  farmSalesTotal: 0,       // lifetime: เหรียญจากการขายฟาร์ม (achievement)
  // ── ตัวนับ achievement ชุด 25 ก.ย. 2026 (นับตั้งแต่ deploy — ย้อนหลังไม่ได้) ──
  pvpWinsTotal: 0,         // ชนะอารีน่าตลอดชีพ (pvp.wins รีทุกซีซั่น)
  gachaPullsTotal: 0,      // อัญเชิญตลอดชีพ (นับตัวที่ได้ · 10 ครั้ง = 11)
  labFuseTotal: 0,         // หลอมสำเร็จ
  quizPerfectTotal: 0,     // ชุดข้อสอบที่ถูกหมด (≥10 ข้อ)
  reportsConfirmed: 0,     // แจ้งข้อผิดที่ทีมยืนยัน (นับตอนกดรับรางวัลในจดหมาย)
  towerChampTotal: 0,      // ซีซั่นที่ติดท็อปหอคอย (นับตอนกดรับรางวัล)
  arenaChampTotal: 0,      // ซีซั่นที่ติดท็อปอารีน่า
  achievementCount: 0,     // denormalized count ของ achievements subcollection
  equipTitle: null,        // docId achievement ที่สวมเป็นฉายา (utils/achievements resolveTitle)
  pinnedAch: [],           // docId ที่ปักขึ้นตู้โชว์ ≤3 (resolveShowcase)
  cosmetics: { owned: [], n: null, f: null, b: null, g: null },  // ร้านตกแต่ง (data/cosmetics.js · utils/cosmetics.js)
  doll: null,              // ตู้เสื้อผ้าตุ๊กตา { owned: [], eq: {…} } · null = ยังไม่เคยแต่ง → utils/doll.js dollOf() คืนชุดเริ่มต้นฟรี (18 พ.ย. 2026)
  dollSeen: false,       // เคยเข้าห้องแต่งตัวแล้ว = ซ่อนบับเบิ้ล "ลองแต่งตัว" หน้าแรก (20 พ.ย. 2026)
  dollSaved: null,        // ชุดโปรด 5 ช่องในห้องแต่งตัว [eq|null ×5] (เดิม 3 → 5 เมื่อ 24 พ.ย.) (19 พ.ย. 2026)
  arenas: { owned: [], on: null, champ: {} },   // สนามประลอง (data/arenas.js · utils/arenas.js) · champ = { 'YYYY-MM': อันดับ }
  // ── v2 fields ──
  role: 'student',                            // 'student' | 'academic' | 'instructor' | 'admin'
  tags: [],                                   // admin-assigned badges
  residence: { level: 1, upgradedAt: null, scene: null },  // scene = ฉากที่เลือกโชว์ (≤ level) null = ตามเลเวล  // ที่อยู่อาศัย (prestige/coin sink)
  farm: { plots: [], plotCount: 4, inventory: {}, lastTick: null, plotsUnlocked: 1, orders: [], harvests: {}, gold: {}, goldFound: {} },  // harvests/gold/goldFound = ดาว+พืชทอง (data/farmMastery.js)
  study: { cards: {}, qcards: {}, cc2: {} },  // SRS: cards = แฟลชการ์ดตัวยา · qcards = ข้อสอบที่เคยตอบผิด
                                              // cc2 = {[caseId]:{g,t,d,n}} บันทึกซ้อม CC2 ล่าสุดต่อเคส (self-learning: ไม่มีเหรียญ/radar — utils/cc2Progress.js)
                                              // ⚠️ เขียนด้วย dot-path `study.cc2.<id>` เท่านั้น
  dailyQuest: { date: null, quiz: 0, farm: 0, gacha: 0, pvp: 0, claimed: false },
  freeGachaTickets: 0,
  antiLoss: 0,            // 💊 ยาแก้แพ้ (utils/antiLoss.js)
  stardust: {},           // 🌟 ประกายดาว {common,rare,epic,legendary} (utils/stardust.js)
  teamPresets: {},        // ทีม 1/2/3 {"0":[ids],...} · ชุดที่ใช้ = activePets (utils/teamPresets.js)
  teamPresetIdx: 0,
  petFavs: [],            // ♥ ตัวโปรดในคลังเพ็ท [speciesId] — ขึ้นบนสุดในคลัง/หน้าเลือกตัว (18 ต.ค. 2026)
  towerClaims: [],        // รางวัลขั้นหอคอยที่รับแล้ว [10,20,…] · ล้างพร้อมรีเซตหอคอยตอนแจกซีซั่น
  welcomeGiftV1: false,   // one-time: ส่งจดหมายของขวัญต้อนรับแล้ว (กัน client ส่งซ้ำ)
  starterLegendV1: false, // 🎁 one-time: เลือกตำนานของขวัญตัวแรกแล้ว (utils/starterGift.js)
  welcomeBoxSeen: false,  // เห็น Welcome box ต้อนรับแล้ว (กัน popup เด้งซ้ำ)
  passiveV2Seen: false,   // ปิดแถบ "พาสสีฟอัปเดต" ในหน้าเพ็ทแล้ว (รอบพาสสีฟ v2 — ครั้งเดียวจบ)
                          // 🔑 ฟิลด์บูลีนระดับบนสุดตามแพทเทิร์น welcomeBoxSeen — ห้ามเขียนแบบ dot-notation
                          //    เพราะ patchUser เอา optimistic ไป merge เข้า state ในเครื่องตรงๆ
  announceSeen: null,     // id จดหมายประกาศ (from:'admin') ฉบับล่าสุดที่เด้งกล่องจดหมายให้ดูแล้ว
                          // ⚠️ คนละเรื่องกับ mail.read — ตัวนี้แปลว่า "เด้งให้ดูแล้ว" ไม่ใช่ "อ่านแล้ว"
                          // (จุดแดงต้องค้างไว้จนกว่าเจ้าตัวจะกดจดหมายจริงๆ)
  // ── gacha (Phase B) ──
  gachaPity: 0,            // จำนวน pull ตั้งแต่ legendary ล่าสุด (soft 76 / hard 100)
  gachaTarget: null,       // species id ของ legendary ที่เลือกเป็นเป้า (null = ไม่เลือก → new-first)
  gachaGuaranteed: false,  // true = legendary ครั้งหน้าการันตีตัวเป้า (จาก lose 50/50)
  gachaThemeTarget: null,  // ตู้ธีม: ตัวเด่นที่เลือกไว้ ⇒ L จาก hard pity ของตู้ธีมได้ตัวนี้แน่นอน
  incomeBuffUntil: null,
  incomeBuffFrom: null,    // ms เริ่มบัฟ (คู่กับ incomeBuffUntil) — รองรับสแตคต่อเวลา
  // ── PvP (สนามประลอง) ──
  pvp: { rating: 1000, wins: 0, losses: 0, seasonId: null },
  // ⚠️ pvpAttackDate/pvpAttacksUsed/pvpBoardNonce/pvpRefreshAt = ฟิลด์ตาย (28 ก.ย. 2026 เปลี่ยนเป็นพลังงาน+สุ่มคู่)
  pvpEnergy: null,       // พลังงาน ณ pvpEnergyAt (null = เต็ม) · utils/pvpEnergy.js
  pvpEnergyAt: null,     // ms จุดเริ่มนับเติมครั้งถัดไป
  mbti: null,
  horo: null,         // 🔮 { sign, dow, asc, ascApprox } ผลคำนวณจากวันเกิด (ข้อมูลเกิดเต็มอยู่ private/horo)
  mbtiQuest: false,   // one-time: รับรางวัลเควสตั้ง MBTI แล้ว   // 🧠 'ENFJ' ฯลฯ (data/mbti.js) · โชว์ในการ์ดโปรไฟล์เท่านั้น
  evt: { id: null, pts: 0, buy: {} },   // 🎃 แต้มอีเวนต์ประจำเดือน (data/events.js · utils/event.js) · id เก่า = เริ่มนับใหม่
  pvpEnergyTicket: 0,    // ⚡ ตั๋วพลังงาน (utils/pvpEnergy.js ENERGY_TICKET)
  pvpLoseStreak: 0,      // แพ้ติดกันกี่ตา — ใช้ตัดสินโอกาสเจอหุ่นซ้อมมือใหม่ (utils/pvpBot.js)
  pvpDaily: null,        // { date, n, claimed } รางวัลตีครบ 5/วัน · utils/pvpDaily.js
  pvpRecent: [],         // uid คู่ล่าสุด 3 คน (กันเจอซ้ำ/สลับ)
  pvpFightsTotal: 0,     // ลงสนามตลอดชีพ (achievement)
  pvpDefWinsTotal: 0,    // ตั้งรับชนะตลอดชีพ (คนบุกเป็นคน +1 · rules เปิดฟิลด์เดียว)
  // ── Expedition (ส่งผจญภัย) ──
  expedition: null,   // { petIds:[3], party:[{id,rarity,element,grade}], missionId, durationId, startedAt, endsAt } | null (1 สายต่อครั้ง)
  minigames: {},   // { [key]: { best, plays } } — คะแนนมินิเกม (ดู data/minigames.js)
  timeAttack: { best4: 0, best15: 0 },   // คะแนนดีสุดโหมดจับเวลา (ดู utils/timeAttack.js)
  petsMigratedV2: false,                      // one-time: เพ็ทเก่า → species-based model ใหม่ (เกรด I-V)
  seenIntro: false,                           // one-time: เคยดูทัวร์แนะนำแอพแล้ว
  seenStudyCoach: false,                      // one-time: เคยดูวิธีใช้แฟลชการ์ดแล้ว
  // ── onboarding / identity (first-run) ──
  consent: { accepted: false, version: null, at: null },  // PDPA
  onboarded: false,        // ผ่าน wizard ผูกตัวตนแล้ว
  accountType: null,       // 'student' | 'guest'
  guestReason: null,       // เหตุผลเข้าชม (เฉพาะ guest)
  guestStatus: null,       // null | 'pending' | 'approved' | 'rejected'
  instructorClaim: false,  // ประกาศตัวเป็นอาจารย์ตอนสมัคร (guestStatus auto-approve ทันที)
                           // — ป้ายช่วยแอดมิน "หา" คนเท่านั้น ไม่ใช่ permission gate (role ต่างหาก)
}

export const STARTER_COINS = 2000
export const WELCOME_GIFT_COINS = 15000
export const WELCOME_GIFT_TICKETS = 50

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)

// เก็บ instance แบบ slim — identity มาจาก catalog ตอนอ่าน (hydratePet)
export function slimPet(p) {
  return { id: p?.id, grade: p?.grade || 0, copies: p?.copies || 0 }
}

// เติม name/emoji/rarity/element จาก catalog (catalog เป็นเจ้าของ = แก้ desync)
// รับได้ทั้ง slim/fat/def หาย (fallback placeholder ไม่ให้ view พัง)
export function hydratePet(p) {
  const def = getPetDef(p?.id) || {}
  return {
    id: p?.id,
    grade: p?.grade || 0,
    copies: p?.copies || 0,
    name:    def.name    ?? p?.name    ?? '?',
    emoji:   def.emoji   ?? p?.emoji   ?? '❓',
    rarity:  def.rarity  ?? p?.rarity  ?? 'common',
    element: def.element ?? p?.element ?? 'scissors',
  }
}

/** Build the Firestore doc for a brand-new account (welcome bonus + identity). */
export function newUserDoc(user, createdAt) {
  return {
    ...USER_DEFAULTS,
    coins: STARTER_COINS,
    uid: user.uid,
    name: user.displayName,
    email: user.email,
    googlePhoto: user.photoURL,
    createdAt,
  }
}

/**
 * Patch ที่ต้องเขียนกลับ เมื่อรูป Google ของเจ้าตัวเปลี่ยนไปจากที่เก็บไว้ใน doc
 *
 * ⚠️ เดิม `googlePhoto` ถูกเขียน "ครั้งเดียว" ตอนสมัคร (newUserDoc) แล้วไม่เคยแตะอีก
 *    URL ของ lh3.googleusercontent.com ผูกกับรูปปัจจุบัน — พอเจ้าตัวเปลี่ยนรูป
 *    URL เดิมตาย (404) → ทุกจอที่โชว์รูปเพื่อน (หน้าสมาชิก/หอคอย) ตกไปเป็นตัวอักษรย่อ
 *    และคนกลุ่มนี้เพิ่มขึ้นเรื่อยๆ ตามเวลา
 *
 * คืน `null` เมื่อไม่ต้องเขียน — รวมถึงกรณี Auth ไม่ส่ง photoURL มา
 * (บัญชีที่ไม่มีรูป / provider ไม่คืนค่า) ซึ่งต้อง "ไม่ทำอะไร" ไม่ใช่ลบของเดิมทิ้ง
 */
export function photoRefreshPatch(authUser, existing) {
  const next = authUser?.photoURL || null
  if (!next) return null
  return next === (existing?.googlePhoto ?? null) ? null : { googlePhoto: next }
}

/**
 * Normalize a raw Firestore user doc into a complete, safe-to-render object:
 * fills every known default, repairs wrong types, deep-defaults nested
 * objects, and runs one-time migrations. Returns null for null/undefined.
 */
export function normalizeUserData(data) {
  if (!data) return null
  const d = { ...USER_DEFAULTS, ...data }

  // migration: legacy single `activePet` → `activePets` slot 0 (once)
  if (data.activePet && !(data.activePets || []).some(Boolean)) {
    d.activePets = [data.activePet, null, null]
  }

  // arrays must be arrays
  d.pets       = Array.isArray(d.pets) ? d.pets : []
  // ⚠️ FIX B1 (fable): hydrate เฉพาะ doc ที่ migrate V2 แล้ว — doc ยังไม่ migrate ต้องอ่าน "ดิบ"
  //    เพราะ migratePets (auth.js) อ่าน p.rarity (refund rarity-nerf) + p.instId (map activePets) ที่ hydrate จะทับ/ตัดทิ้ง
  //    FIX F1: filter entry null/ไม่มี id ทิ้ง กัน {id:undefined} → updateDoc throw (config ไม่ ignoreUndefined)
  if (d.petsMigratedV2 === true) d.pets = d.pets.filter(p => p && p.id).map(hydratePet)
  d.tags       = Array.isArray(d.tags) ? d.tags : []
  // ทีม 3 ตัว: ยาว 3 เสมอ (pad null / ตัดส่วนเกิน)
  const TEAM_SIZE = 3
  d.activePets = (Array.isArray(d.activePets) ? d.activePets : []).slice(0, TEAM_SIZE)
  while (d.activePets.length < TEAM_SIZE) d.activePets.push(null)
  // ซัพพอร์ตต้องไม่ซ้ำกับตัวบนสนาม — ซ้ำ = ถือว่าว่าง (ตัวบนสนามชนะ)
  d.supportPet = typeof d.supportPet === 'string' && d.supportPet && !d.activePets.includes(d.supportPet) ? d.supportPet : null

  // deep-default nested objects so a missing sub-field can't crash a view
  d.contact   = { ...USER_DEFAULTS.contact,   ...(isObj(data.contact)   ? data.contact   : {}) }
  d.residence = { ...USER_DEFAULTS.residence, ...(isObj(data.residence) ? data.residence : {}) }
  d.farm      = { ...USER_DEFAULTS.farm,      ...(isObj(data.farm)      ? data.farm      : {}) }
  d.study     = { ...USER_DEFAULTS.study,     ...(isObj(data.study)     ? data.study     : {}) }
  d.dailyQuest = { ...USER_DEFAULTS.dailyQuest, ...(isObj(data.dailyQuest) ? data.dailyQuest : {}) }
  d.pvp        = { ...USER_DEFAULTS.pvp,        ...(isObj(data.pvp)        ? data.pvp        : {}) }
  d.companion  = { ...USER_DEFAULTS.companion,  ...(isObj(data.companion)  ? data.companion  : {}) }
  d.quests     = isObj(data.quests) ? data.quests : {}
  d.expedition = isObj(data.expedition) ? data.expedition : null
  d.likedBy   = isObj(data.likedBy) ? data.likedBy : {}
  d.minigames = isObj(data.minigames) ? { ...data.minigames } : {}
  d.timeAttack = { ...USER_DEFAULTS.timeAttack, ...(isObj(data.timeAttack) ? data.timeAttack : {}) }

  return d
}

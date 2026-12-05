// ════════════════════════════════════════════════════════════
//  ที่อยู่อาศัย (Residence) — house-upgrade ladder
// ════════════════════════════════════════════════════════════
//  Narrative arc: สู้ชีวิต → สร้างตัว → ประสบความสำเร็จ → (อนาคต) เหนือระดับ
//  15 tiers ปลดครบแล้ว (25 ก.ย. 2026 user สั่งขยายเพดาน 12 → 15 พร้อมชื่อใหม่ 13–15)
//  แปลงฟาร์มขยายถึง 15 แล้ว (28 ก.ย. 2026) — ชั้น 13–15 ปลดแปลง 13/14/15 · 21 พ.ย. 2026 ขยายถึง 20 (ชั้น 16–20 +1 แปลง/ขั้น)
//  `residence.level` drives daily income, farm plots, pet-income bonus %,
//  (battle slots ไม่ผูกเลเวลแล้ว = BATTLE_SLOTS คงที่ 3 · field `battleSlots` ในตารางเป็น legacy)
//  market unlock, seed tier, shop discount, art/frame. All numbers tunable.
// ════════════════════════════════════════════════════════════

export const RESIDENCE_TIERS = [
  // ── 🪙 สู้ชีวิต (เริ่มต้น–ดิ้นรน) ──
  { level: 1,  tierName: 'ปูหนังสือพิมพ์ริมทาง',     art: '📰', upgradeCost: 0,       dailyIncome: 300,    plots: 4,   battleSlots: 1, marketUnlocked: false, maxSeedTier: 'common',  eggSlots: 2, frameColor: '#9ca3af' },
  { level: 2,  tierName: 'เพิงกล่องกระดาษใต้สะพานลอย', art: '📦', upgradeCost: 700,    dailyIncome: 600,    plots: 5,   battleSlots: 1, marketUnlocked: false, maxSeedTier: 'common',  eggSlots: 2, frameColor: '#a8a29e' },
  { level: 3,  tierName: 'ห้องเช่ารูหนู',            art: '🚪', upgradeCost: 1800,   dailyIncome: 1000,   plots: 6,  battleSlots: 1, marketUnlocked: false, maxSeedTier: 'rare',  eggSlots: 2, frameColor: '#84cc16' },
  { level: 4,  tierName: 'ห้องแถวไม้เก่าท้ายซอย',    art: '🏚️', upgradeCost: 4000,   dailyIncome: 1800,   plots: 6,  battleSlots: 2, marketUnlocked: true,  maxSeedTier: 'rare',  eggSlots: 3, frameColor: '#22c55e' },
  // ── 🏢 สร้างตัว (เริ่มลืมตาอ้าปากได้) ──
  { level: 5,  tierName: 'ห้องแบ่งเช่าใต้หลังคา',    art: '🏠', upgradeCost: 8000,   dailyIncome: 3000,   plots: 7,  battleSlots: 2, marketUnlocked: true,  maxSeedTier: 'rare',  eggSlots: 3, frameColor: '#14b8a6' },
  { level: 6,  tierName: 'เซฟเฮาส์ตึกแถวรีโนเวท',    art: '🏢', upgradeCost: 16000,  dailyIncome: 5000,   plots: 8,  battleSlots: 2, marketUnlocked: true,  maxSeedTier: 'rare',  eggSlots: 3, frameColor: '#06b6d4' },
  { level: 7,  tierName: 'คอนโด High-Rise ชั้นสูง',  art: '🏙️', upgradeCost: 32000,  dailyIncome: 8000,   plots: 8,  battleSlots: 2, marketUnlocked: true,  maxSeedTier: 'epic',  eggSlots: 4, frameColor: '#3b82f6' },
  { level: 8,  tierName: 'ทาวน์โฮม 3 ชั้นในเมือง',   art: '🏘️', upgradeCost: 58000,  dailyIncome: 12000,  plots: 9,  battleSlots: 3, marketUnlocked: true,  maxSeedTier: 'epic',  eggSlots: 4, frameColor: '#6366f1' },
  // ── 🏰 ประสบความสำเร็จ (ร่ำรวย–มหาเศรษฐี) ──
  { level: 9,  tierName: 'บ้านพักตากอากาศริมทะเล',   art: '🏖️', upgradeCost: 105000, dailyIncome: 18000,  plots: 10,  battleSlots: 3, marketUnlocked: true,  maxSeedTier: 'epic',  eggSlots: 4, frameColor: '#8b5cf6' },
  { level: 10, tierName: 'คฤหาสน์หรูพร้อมสระว่ายน้ำ', art: '🏛️', upgradeCost: 190000, dailyIncome: 26000,  plots: 10,  battleSlots: 3, marketUnlocked: true,  maxSeedTier: 'epic',  eggSlots: 5, frameColor: '#a855f7' },
  { level: 11, tierName: 'เพนต์เฮาส์ลอยฟ้า',         art: '🌆', upgradeCost: 350000, dailyIncome: 38000,  plots: 11, battleSlots: 4, marketUnlocked: true,  maxSeedTier: 'legendary',  eggSlots: 5, frameColor: '#ec4899' },
  { level: 12, tierName: 'คฤหาสน์บนเกาะส่วนตัว',     art: '🏝️', upgradeCost: 650000, dailyIncome: 55000,  plots: 12, battleSlots: 4, marketUnlocked: true,  maxSeedTier: 'legendary', eggSlots: 6, frameColor: '#f59e0b' },
  // ── 🚀 เหนือระดับ (ปลดแล้ว) ──
  { level: 13, tierName: 'คฤหาสน์ลอยตัวกลางมหาสมุทร', art: '🌊', upgradeCost: 1100000, dailyIncome: 75000,  plots: 13, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 7, frameColor: '#f43f5e' },
  { level: 14, tierName: 'มหานครใต้บาดาล',           art: '🔱', upgradeCost: 1900000, dailyIncome: 100000, plots: 14, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 7, frameColor: '#a21caf' },
  { level: 15, tierName: 'สวนสวรรค์เหนือน่านฟ้า',     art: '☁️', upgradeCost: 3200000, dailyIncome: 140000, plots: 15, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 8, frameColor: '#fbbf24' },
  // ── 🌌 เหนือจักรวาล (20 พ.ย. 2026 ขยาย 15 → 20) · ราคาคงที่ 3.2M/ขั้น · รายได้ +10k/ขั้น · perk อื่นเท่าขั้น 15 ──
  { level: 16, tierName: 'วิมานบนดวงจันทร์',           art: '🌙', upgradeCost: 3200000, dailyIncome: 150000, plots: 16, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 8, frameColor: '#a78bfa' },
  { level: 17, tierName: 'สถานีอวกาศแห่งดวงดาว',      art: '🛸', upgradeCost: 3200000, dailyIncome: 160000, plots: 17, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 8, frameColor: '#60a5fa' },
  { level: 18, tierName: 'วังคริสตัลวงแหวนดาวเสาร์',   art: '🪐', upgradeCost: 3200000, dailyIncome: 170000, plots: 18, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 8, frameColor: '#e879f9' },
  { level: 19, tierName: 'มหานครเนบิวลาสีรุ้ง',         art: '🌌', upgradeCost: 3200000, dailyIncome: 180000, plots: 19, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 8, frameColor: '#f472b6' },
  { level: 20, tierName: 'อาณาจักรสุริยะนิรันดร์',      art: '☀️', upgradeCost: 3200000, dailyIncome: 190000, plots: 20, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 8, frameColor: '#facc15' },
  // ── ⏳ มิติ & ตำนาน (5 ธ.ค. 2026 ขยาย 20 → 25) · ราคา 3.2M/ขั้น · รายได้ +10k/ขั้น · แปลงคงที่ 20 (= MAX_PLOTS ฟาร์ม) ──
  { level: 21, tierName: 'หอสมุดแห่งกาลเวลา', art: '⏳', upgradeCost: 3200000, dailyIncome: 200000, plots: 20, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 8, frameColor: '#d4a373' },
  { level: 22, tierName: 'ปราสาทผลึกออโรร่า', art: '❄️', upgradeCost: 3200000, dailyIncome: 210000, plots: 20, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 8, frameColor: '#7dd3c0' },
  { level: 23, tierName: 'เกาะมังกรเหนือเมฆา', art: '🐉', upgradeCost: 3200000, dailyIncome: 220000, plots: 20, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 8, frameColor: '#94a3b8' },
  { level: 24, tierName: 'นครพฤกษาโลกา', art: '🌳', upgradeCost: 3200000, dailyIncome: 230000, plots: 20, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 8, frameColor: '#84cc16' },
  { level: 25, tierName: 'วิหารสายฟ้าสวรรค์', art: '⚡', upgradeCost: 3200000, dailyIncome: 240000, plots: 20, battleSlots: 4, marketUnlocked: true, maxSeedTier: 'legendary', eggSlots: 8, frameColor: '#c4b5fd' },
]

export const MIN_RESIDENCE_LEVEL = 1
// ⚠️ ต้องตรงกับ firestore.rules (residence.level <= 25) — แก้ที่นี่แล้วต้องแก้ rules + deploy ด้วย
export const MAX_RESIDENCE_LEVEL = 25

// ── Lookups (all clamp the level into range, accept missing/undefined) ──
export function clampLevel(level) {
  const n = Number(level) || MIN_RESIDENCE_LEVEL
  return Math.min(MAX_RESIDENCE_LEVEL, Math.max(MIN_RESIDENCE_LEVEL, Math.floor(n)))
}

/** Tier object for a given level (1-based, clamped). */
export function getTier(level) {
  return RESIDENCE_TIERS[clampLevel(level) - 1]
}

/** The next tier up, or null if already at the released max. */
export function nextTier(level) {
  const l = clampLevel(level)
  return l >= MAX_RESIDENCE_LEVEL ? null : RESIDENCE_TIERS[l]
}

export const isMaxResidence = (level) => clampLevel(level) >= MAX_RESIDENCE_LEVEL

// ── Per-level accessors ──
export const residenceDailyIncome  = (level) => getTier(level).dailyIncome
export const residencePlots        = (level) => getTier(level).plots
// ทีมต่อสู้ = 3 ช่องคงที่ทุกเลเวลบ้าน (เลิกเป็น perk บ้าน) — source เดียวคือ BATTLE_SLOTS
export const BATTLE_SLOTS = 3
// 🎗️ ช่องซัพพอร์ต (30 พ.ย. 2026) — ช่องที่ 4 ไม่ลงสนาม · index ของมันใน uid = BATTLE_SLOTS (A3/B3)
export const BATTLE_SUPPORT_SLOT = BATTLE_SLOTS
export const SUPPORT_SHARE = 0.15   // ให้เพื่อนบนสนาม 15% ของ ATK/เลือดของตัวเอง (user เคาะ)
export const residenceEggSlots     = (level) => getTier(level).eggSlots
export const residenceMarketOpen   = (level) => getTier(level).marketUnlocked

/** Cost to upgrade FROM `level` to `level+1` (null if maxed). */
export function upgradeCostFrom(level) {
  const nt = nextTier(level)
  return nt ? nt.upgradeCost : null
}

/** Cumulative coins spent to reach a level from Lv1 (for migration mapping). */
export function cumulativeCost(level) {
  const l = clampLevel(level)
  let sum = 0
  for (let i = 1; i < l; i++) sum += RESIDENCE_TIERS[i].upgradeCost
  return sum
}

/** Highest residence level affordable with a given wealth (migration mapping). */
export function residenceLevelForWealth(wealth) {
  let lvl = MIN_RESIDENCE_LEVEL
  for (let l = MIN_RESIDENCE_LEVEL + 1; l <= MAX_RESIDENCE_LEVEL; l++) {
    if (wealth >= cumulativeCost(l)) lvl = l
    else break
  }
  return lvl
}

/** ฉากที่โชว์: เลือกได้ทุกขั้นที่ผ่านมาแล้ว (residence.scene) · ไม่ได้เลือก/เกินเลเวล = ฉากของเลเวลปัจจุบัน */
export function sceneOf(residence) {
  const lv = clampLevel(residence?.level)
  const sc = Math.floor(Number(residence?.scene) || 0)
  return sc >= 1 && sc <= lv ? sc : lv
}

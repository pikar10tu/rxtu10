// 🐾 คู่หู (3 ธ.ค. 2026) — แยกจาก "เพ็ท" ต่อสู้ ไม่มีบัฟ · สเปก docs/superpowers/specs/2026-12-03-companion-design.md
// key = '<ลำดับชนิด>_<ลำดับสี>' — ผูกกับ user doc ห้ามเปลี่ยน · สี 6,7 = ซีเครต · dir = ทิศที่ภาพต้นฉบับหัน (1 ขวา)
const SPECIES = [
  ['mimi', 'Mimi', -1, 'lavender_berry strawberry_milk calico_honey matcha_latte blueberry_cream tuxedo_mocha porcelain_gold twilight_nebula'],
  ['piro', 'Piro', 1, 'peach_ember sapphire_spark sakura_blaze mint_matcha lavender_soda honey_citrus aurora_wisp solar_opal'],
  ['pipo', 'Pipo', 1, 'coral_berry snowy_sky sakura_peach matcha_cream taro_velvet caramel_latte imperial_jade sunset_phoenix'],
  ['kuma', 'Kuma', -1, 'silver_husky honey_shiba sakura_mochi mint_husky cocoa_bear lilac_dream moonstone_pearl aurora_wolf'],
  ['poko', 'Poko', 1, 'matcha_sprout strawberry_matcha blueberry_mint peach_sakura taro_lemon lemon_mint crystal_dew golden_yuzu'],
  ['mochi', 'Mochi', 1, 'matcha_ribbon strawberry_ribbon blueberry_milk lavender_ribbon peach_caramel choco_mint porcelain_rose starry_velvet'],
  ['bramble', 'Bramble', 1, 'moss_garden sakura_bush autumn_maple frost_pine lavender_field honey_wheat rose_quartz bioluminescent'],
  ['yuki', 'Yuki', 1, 'glacier_snow sakura_kitsune amber_inari amethyst_spirit matcha_spirit midnight_fox divine_pearl aurora_kitsune'],
]
const title = (s) => s.split('_').map(w => w[0].toUpperCase() + w.slice(1)).join(' ')
const RENAME = { cocoa_bear: 'Cocoa Pup' }   // Kuma เป็นหมา ไม่ใช่หมี (ชื่อไฟล์คงเดิม)
export const COMPANIONS = SPECIES.flatMap(([id, name, dir, vs], sp) => vs.split(' ').map((v, i) => ({
  key: `${sp}_${i}`, sp, species: id, name, dir, variant: RENAME[v] || title(v), secret: i >= 6, rate: i >= 6 ? 3.5 : 15.5,
  file: `companions/0${sp + 1}_${id}_0${i + 1}_${v}.webp`,
})))
export const COMPANION = Object.fromEntries(COMPANIONS.map(c => [c.key, c]))
/** พืชที่ป้อนได้ (โตเร็ว 5–60 นาที) · likes = ชนิดที่ชอบ (ได้แต้ม 2 เท่า) */
export const COMPANION_FOOD = [
  { id: 'lettuce', likes: [5, 4] }, { id: 'strawberry', likes: [0, 7] }, { id: 'mushroom', likes: [2, 6] }, { id: 'tomato', likes: [1, 3] },
]

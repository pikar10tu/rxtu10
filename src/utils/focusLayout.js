// ผังห้องโฟกัส (พิกเซลฉาก 160×100) — ใช้ร่วม FocusView/FocusPill
// ที่นั่ง = กลางเคาน์เตอร์ x · ขอบบน y · เคาน์เตอร์ยาวซ้าย/ขวา 2 แถว กลางห้องโล่งไว้เดิน · ประตู = ล่างกลาง
export const SEATS = [[18, 66], [42, 66], [118, 66], [142, 66], [18, 90], [42, 90], [118, 90], [142, 90]]
export const COUNTERS = [[30, 66], [30, 90], [130, 66], [130, 90]]
export const DOOR = [80, 98]
export const seatFoot = (i) => [SEATS[i][0], SEATS[i][1] + 3]   // จุดเท้าตอนนั่ง (หลังเคาน์เตอร์)
export function freeSeat(taken) {
  const free = SEATS.map((_, i) => i).filter(i => !taken.has(i))
  return free.length ? free[Math.floor(Math.random() * free.length)] : -1   // -1 = เต็ม → ยืนกลางห้อง
}

// ── 🌳 สวนสาธารณะ = ห้องหลัก (1 ธ.ค. 2026 user) — โลก 320×200 กล้องตามตัว เห็นทีละ 224×140 ──
// ห้องอื่นยังเป็น 160×100 เท่าเดิม (vw/vh = w/h = ไม่มีกล้อง) · พิกัดทุกอย่างของห้องนั้นอิงขนาดโลกของห้องนั้น
// ⚠️ key ยังเป็น 'forest' (ชุดภารกิจ/แมวประจำห้อง/presence เก่าอ้างชื่อนี้) — เปลี่ยนแค่ป้ายกับฉาก
// ผังอ้างอาร์ต pixel-art/park/build.py (พุ่มรั้ว 7px · น้ำพุกลาง · บ่อซ้ายล่าง · ต้นไม้ TREES · ม้านั่ง 4 ตัว)
const PARK_TREES = [[30,30],[62,24],[100,42],[40,70],[125,24],[210,30],[250,52],[292,28],[232,74],[282,150],[244,178],[214,168],[104,168],[34,134],[96,182],[292,182],[272,136]]
const PARK_BENCH = [[120, 76], [200, 76], [120, 126], [200, 126]]
export const PARK_LAMPS = [[134, 80], [186, 80], [134, 121], [186, 121],
  // 3 ธ.ค. เพิ่มตามทางเดิน (กลางคืนมืด) — ไม่มีในภาพพื้น วาดจากสไปรต์อย่างเดียว
  [62, 90], [100, 90], [222, 90], [285, 90], [40, 116], [90, 116], [230, 116], [290, 116], [149, 34], [171, 34], [149, 168], [171, 168]]
const PARK_BEDS = [[124, 64], [197, 64], [124, 136], [197, 136]]
// ม้านั่งละ 2 ที่ ซ้าย/ขวา · จุดเท้าต่ำกว่ากลางม้านั่งนิดเดียว (ตัวทับม้านั่ง = นั่งอยู่)
// 🔍 ขยายภาพเดิม K เท่า (1 ธ.ค. user: "ใช้ภาพเดิมแต่ขยายใหญ่ขึ้น" — คนเล็กลงเทียบม้านั่ง แมพกว้าง)
//    พิกัดอาร์ตข้างบนเป็นหน่วยภาพ 320×200 · พิกัดโลก = หน่วยภาพ × K
const K = 3   // 3 ธ.ค. 2026 user: 2 → 3 · presence.mk บอกสเกลพิกัด (useFocusRoom แปลงของเวอร์ชันเก่า)
export const PARK_K = K
export const PARK_HERDER = [245, 81]   // 🥚 คนเลี้ยงสัตว์ใต้ต้นไม้ (หน่วยภาพ)
export const PARK_FAIRY = [82, 81]     // 🧚 นางฟ้า ฝั่งซ้ายเหนือทางเดิน สะท้อนคนเลี้ยงสัตว์ (10 ธ.ค. 2026)
const PARK_SEATS = PARK_BENCH.flatMap(([x, y]) => [[(x - 4) * K, (y + 3) * K], [(x + 4) * K, (y + 3) * K]])
function parkWalkable(wx, wy) {
  const x = wx / K, y = wy / K
  if (x < 8 || x > 312 || y < 12 || y > 192) return false
  if (((x - 160) / 22) ** 2 + ((y - 101) / 15) ** 2 < 1) return false        // อ่างน้ำพุ
  if (((x - PARK_HERDER[0]) / 6) ** 2 + ((y - PARK_HERDER[1]) / 3) ** 2 < 1) return false   // คนเลี้ยงสัตว์
  if (((x - PARK_FAIRY[0]) / 6) ** 2 + ((y - PARK_FAIRY[1]) / 3) ** 2 < 1) return false   // นางฟ้า
  if (((x - 58) / 18) ** 2 + ((y - 160) / 11) ** 2 < 1) return false         // บ่อ
  if (PARK_BEDS.some(([bx, by]) => ((x - bx) / 10) ** 2 + ((y - by) / 5) ** 2 < 1)) return false   // แปลงดอกไม้
  if (PARK_BENCH.some(([bx, by]) => x > bx - 9 && x < bx + 9 && y > by - 5 && y < by + 2)) return false   // ตัวม้านั่ง (จุดนั่งอยู่ใต้ขอบ y+3 · BFS ยอมให้จุดหมายอยู่ในที่บล็อกได้)
  if (PARK_LAMPS.some(([lx, ly]) => x > lx - 3 && x < lx + 3 && y > ly - 3 && y < ly + 2)) return false   // เสาไฟ
  return !PARK_TREES.some(([tx, ty]) => x > tx - 4 && x < tx + 4 && y > ty - 4 && y < ty + 1)   // โคนต้นไม้
}
// จุดยืน (คนที่ไม่ได้ม้านั่ง · ห้องจุ 40): กระจายทั้งลานรอบน้ำพุ ไม่กองวงเดียว
function parkStand() {
  for (let i = 0; i < 20; i++) {
    const a = Math.random() * Math.PI * 2, r = 25 + Math.random() * 10
    const x = Math.round((160 + Math.cos(a) * r) * K), y = Math.round((103 + Math.sin(a) * r * 0.9) * K)
    if (parkWalkable(x, y)) return [x, y]
  }
  return [160 * K, 130 * K]
}
// 🌳 ของสูงในสวนเป็นชั้นจริง (3 ธ.ค. 2026) — สไปรต์วางทับตำแหน่งเดิมในภาพพื้นเป๊ะ · เรียงหน้า/หลังด้วยโคน (base) เทียบเท้าคน
// x = กลาง · y = ขอบล่างสไปรต์ · w/h = ขนาด · base = แนวโคน (หน่วยโลกทั้งหมด)
const TREE_B = new Set([1, 3, 5, 7, 9, 11, 13, 15])   // ลำดับใน PARK_TREES ที่เป็น tree_b (ตาม build.py)
const prop = (art, left, top, w, h, base) => ({ art, x: (left + w / 2) * K, y: (top + h) * K, w: w * K, h: h * K, base: base * K })
export const PARK_PROPS = [
  ...PARK_TREES.map(([x, y], i) => prop(TREE_B.has(i) ? 'park_tree_b' : 'park_tree_a', x - 11, y - 24, 22, 26, y - 1)),
  ...PARK_LAMPS.map(([x, y]) => prop('park_lamp', x - 3, y - 14, 7, 16, y)),
  prop('fountain', 140, 55, 40, 52, 101)   // วาดสด ParkFountain.vue (เสาฐาน y 46 ของภาพ = 101),
]
/** คนที่จุดเท้า (x,y) อยู่หลังของชิ้นนี้และถูกบังไหม → ทำให้ชิ้นนั้นโปร่ง */
export const hiddenBehind = (p, x, y) => y < p.base && y > p.y - p.h && Math.abs(x - p.x) < p.w / 2 + 4

const DEFAULT_GEO = { w: 160, h: 100, vw: 160, vh: 100, door: DOOR, seats: SEATS, foot: seatFoot }
export const ZONE_GEO = {
  // speed: แมพกว้าง เดินเร็วขึ้นหน่อย (ห้องอื่น 45)
  // zooms = ความกว้างที่กล้องเห็น (หน่วยโลก) สลับด้วยปุ่ม 🔍 · [0] = ค่าเริ่มต้น (ไกล) · สูงตามสัดส่วนจอ 160:100
  // fountain = จุดกลางอ่างน้ำพุ · wishR = เดินเข้าใกล้แค่ไหนถึงขึ้นป้ายขอพร (หน่วยโลก)
  forest: { w: 320 * K, h: 200 * K, vw: 400, vh: 250, zooms: [400, 288], speed: 95, fountain: [160 * K, 101 * K], wishR: 44 * K, door: [160 * K, 190 * K], seats: PARK_SEATS, foot: (i) => PARK_SEATS[i], walkable: parkWalkable,
            // ไม่มีที่นั่งว่าง = ยืนรอบลานน้ำพุ
            stand: parkStand },
}
export const geoOf = (z) => ZONE_GEO[z] || DEFAULT_GEO
export const seatSpot = (z, i) => geoOf(z).foot(i)
export function freeSeatOf(z, taken) {
  const seats = geoOf(z).seats
  const free = seats.map((_, i) => i).filter(i => !taken.has(i))
  return free.length ? free[Math.floor(Math.random() * free.length)] : -1
}
export const standOf = (z) => (geoOf(z).stand ? geoOf(z).stand() : [80, 80])

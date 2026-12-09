import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { COMPANIONS, COMPANION_FOOD } from '../data/companions.js'
import { NPCS } from '../data/parkQuests.js'
import { PART } from '../data/dollParts.js'
import { CROPS } from '../data/crops.js'
import * as C from './companion.js'

// ป้อนซ้ำทีละมื้อจนป้อนไม่ได้
const feedAll = (u, key, food, d) => { let n = 0, up = false, r; while ((r = C.feedCompanion(u, key, food, d))) { n++; up ||= r.up; u.companion.owned[key] = r.o; Object.assign(u.farm.inventory, r.inv) } return { n, up, xp: u.companion.owned[key].xp } }
const U = (c = {}, x = {}) => ({ coins: 1e6, companion: c, ...x })
test('64 ตัว รูปครบ · พืชมีจริง · ชิ้นอวาตาร์ NPC มีจริง', () => {
  assert.equal(COMPANIONS.length, 64)
  for (const c of COMPANIONS) assert.ok(existsSync(new URL('../../public/' + c.file, import.meta.url)), c.file)
  for (const f of COMPANION_FOOD) assert.ok(CROPS.some(c => c.id === f.id))
  assert.deepEqual([...new Set(COMPANION_FOOD.flatMap(f => f.likes))].sort(), [0, 1, 2, 3, 4, 5, 6, 7])
  for (const n of Object.values(NPCS)) for (const [k, id] of Object.entries(n.eq)) if (k !== 's' && k !== 'c') assert.equal(PART[id]?.slot, k, id)
})
test('สุ่มไม่ซ้ำจนครบ 64 แล้ว null', () => {
  for (let n = 0; n < 100; n++) {
    const o = {}
    for (let i = 0; i < 64; i++) { const k = C.rollCompanion(o); assert.ok(k && !o[k]); o[k] = 1 }
    assert.equal(C.rollCompanion(o), null)
  }
})
test('ซีเครตฟองแรก ~7%', () => {
  let s = 0
  for (let i = 0; i < 20000; i++) if (Number(C.rollCompanion({})[2]) >= 6) s++
  assert.ok(Math.abs(s / 20000 - .07) < .01)
})
test('เควส: ต้อง found ถึงได้ไข่ · รับซ้ำไม่ได้ · ฟรี', () => {
  assert.equal(C.takeEgg(U({ quest: 'searching' }), 'quest', 'd1').error, 'quest', 'd1')
  const r = C.takeEgg(U({ quest: 'found' }, { coins: 0 }), 'quest', 'd1')
  assert.equal(r.price, 0); assert.equal(r.patch['quests.old_egg'], 'done'); assert.equal(r.patch['companion.active'], r.key)
  assert.equal(C.takeEgg(U({ quest: 'done' }), 'quest', 'd1').error, 'quest', 'd1')
})
test('ซื้อ: ราคา เหรียญ เพดาน · ไม่เปลี่ยนตัวที่พาอยู่ ไม่ทับตัวเดิม', () => {
  const own = { '0_0': { xp: 300, day: '', fed: 0 } }
  const r = C.takeEgg(U({ quest: 'done', owned: own, active: '0_0' }), 'buy', 'd1')
  assert.equal(r.price, 300000); assert.notEqual(r.key, '0_0'); assert.ok(!('companion.active' in r.patch)); assert.equal(r.patch['companion.bought'], 1)
  assert.equal(C.takeEgg(U({ quest: 'done' }, { coins: 299999 }), 'buy', 'd1').error, 'coins')
  assert.equal(C.takeEgg(U({ quest: 'done', bought: 63 }), 'buy', 'd1').error, 'full')
  assert.equal(C.takeEgg(U({ quest: 'none' }), 'buy', 'd1').error, 'quest', 'd1')
})
test('ป้อน: ของชอบ 10 มื้อ = ★★ วันแรก · ★★★ วันที่ 3 · เพดานวัน/ข้ามวัน', () => {
  const u = U({ owned: { '0_0': {} } }, { farm: { inventory: { strawberry: 99, lettuce: 99 } } })
  const day = (d) => feedAll(u, '0_0', 'strawberry', d)
  const r = day('d1'); assert.equal(r.xp, 200); assert.equal(r.n, 10); assert.ok(r.up)
  assert.equal(C.feedCompanion(u, '0_0', 'strawberry', 'd1'), null)
  assert.equal(day('d2').xp, 400)
  assert.equal(day('d3').xp, 600); assert.equal(C.starOf(600), 3)
  assert.equal(day('d4').n, 0)
  assert.equal(u.farm.inventory.strawberry, 69); assert.equal(u.farm.inventory.lettuce, 99)
})
test('ป้อน: คลังไม่ติดลบ · พืชอื่น/ไม่มีน้อง = ไม่ได้', () => {
  const u = U({ owned: { '0_0': {} } }, { farm: { inventory: { strawberry: 2, tomato: 1, corn: 5, lettuce: -3 } } })
  assert.equal(feedAll(u, '0_0', 'strawberry', 'd').n, 2); assert.equal(feedAll(u, '0_0', 'tomato', 'd').xp, 50)
  assert.equal(u.farm.inventory.strawberry, 0); assert.equal(C.feedCompanion(u, '0_0', 'lettuce', 'd'), null)
  assert.equal(C.feedCompanion(u, '0_0', 'full', 'd'), null)
  assert.equal(C.feedCompanion(u, '0_0', 'corn', 'd'), null)
  assert.equal(C.feedCompanion(u, '0_1', 'strawberry', 'd'), null)
})
test('แถบเติบโตทีละขั้น', () => {
  assert.deepEqual(C.stageOf(0), { now: 0, need: 200 }); assert.deepEqual(C.stageOf(190), { now: 190, need: 200 })
  assert.deepEqual(C.stageOf(200), { now: 0, need: 400 }); assert.deepEqual(C.stageOf(590), { now: 390, need: 400 })
  assert.deepEqual(C.stageOf(600), { now: 400, need: 400 })
})
test('เก็บน้องไว้ ซื้อไข่แล้วไม่เด้งออกมา · มีน้องแต่เก็บ = ปุ่มคู่หู', () => {
  const u = U({ quest: 'done', owned: { '0_0': {} }, active: null })
  assert.ok(!('companion.active' in C.takeEgg(u, 'buy', 'd').patch)); assert.equal(C.encodeCompanion(u), '')
  assert.deepEqual(C.sceneProps(C.companionOf(u)), { stowed: true })
  assert.deepEqual(C.sceneProps(C.companionOf({})), { stowed: false })
})
test('ค่าเพี้ยน + รหัส presence', () => {
  assert.deepEqual(C.companionOf({ companion: { quest: 'x', active: '9_9', owned: { '9_9': {}, '1_1': null }, bought: -4 } }), { bought: 0, buyDay: '', buyN: 0, active: null, owned: { '1_1': { xp: 0, day: '', fed: 0 } }, sinceSecret: 1 })
  assert.deepEqual(C.companionOf(null).owned, {})
  const u = U({ active: '7_7', owned: { '7_7': { xp: 200 } } })
  assert.deepEqual(C.decodeCompanion(C.encodeCompanion(u)), { key: '7_7', star: 2 })
  for (const b of ['', null, '9_9.1', '0_0.4', '<b>']) assert.equal(C.decodeCompanion(b), null)
})
test('ซื้อวันละ 5 ฟอง ข้ามวันซื้อต่อได้ · ไข่เควสไม่นับ', () => {
  const buy = (c, d) => C.takeEgg(U({ quest: 'done', ...c }), 'buy', d)
  const r = buy({ bought: 3, buyDay: 'd1', buyN: 4 }, 'd1')
  assert.equal(r.patch['companion.buyN'], 5); assert.equal(r.patch['companion.buyDay'], 'd1')
  assert.equal(buy({ bought: 10, buyDay: 'd1', buyN: 5 }, 'd1').error, 'daily')
  const n = buy({ bought: 10, buyDay: 'd1', buyN: 5 }, 'd2')
  assert.equal(n.price, 300000); assert.equal(n.patch['companion.buyN'], 1)
  assert.ok(C.takeEgg(U({ quest: 'found', buyDay: 'd1', buyN: 5 }), 'quest', 'd1').key)
})

// ── การันตีซีเครตฟองที่ 10 (9 ธ.ค.) ──
const DONE = { quests: { old_egg: 'done' } }
const isSec = (k) => Number(k[2]) >= 6
test('การันตี: 9 ฟองไม่ได้ซีเครต → ฟองที่ 10 ได้ซีเครตแน่ · แล้วนับใหม่', () => {
  for (let n = 0; n < 200; n++) {
    const u = U({ sinceSecret: 0 }, DONE)
    let since = 0
    for (let i = 0; i < 40; i++) {
      const r = C.takeEgg(u, 'buy', 'd' + i)
      assert.ok(!r.error, r.error)
      if (since === 9) assert.ok(isSec(r.key), 'ฟองที่ 10 ต้องซีเครต')
      since = isSec(r.key) ? 0 : since + 1
      assert.equal(r.patch['companion.sinceSecret'], since)
      u.companion = { ...u.companion, bought: i + 1, sinceSecret: since, owned: { ...u.companion.owned, [r.key]: { xp: 0 } } }
    }
  }
})
test('ย้อนหลัง: บัญชีเก่ามี 9 ตัวไม่มีซีเครต → ฟองถัดไปซีเครต · มีซีเครตแล้วเริ่ม 0', () => {
  const nine = Object.fromEntries(COMPANIONS.filter(c => !c.secret).slice(0, 9).map(c => [c.key, { xp: 0 }]))
  assert.equal(C.eggsToSecret(C.companionOf({ companion: { owned: nine } })), 1)
  for (let i = 0; i < 50; i++) assert.ok(isSec(C.takeEgg(U({ owned: nine, bought: 9 }, DONE), 'buy', 'd').key))
  const withSec = { ...nine, [COMPANIONS.find(c => c.secret).key]: { xp: 0 } }
  assert.equal(C.companionOf({ companion: { owned: withSec } }).sinceSecret, 0)
})
test('ซีเครตหมดแล้ว → ไม่การันตี สุ่มปกติ', () => {
  const owned = Object.fromEntries(COMPANIONS.filter(c => c.secret).map(c => [c.key, { xp: 0 }]))
  const c = C.companionOf({ companion: { owned, sinceSecret: 20 } })
  assert.equal(C.eggsToSecret(c), null)
  assert.ok(!isSec(C.takeEgg(U({ owned, sinceSecret: 20, bought: 16 }, DONE), 'buy', 'd').key))
})

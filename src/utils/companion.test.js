import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { COMPANIONS, COMPANION_FOOD, HERDER, GODDESS } from '../data/companions.js'
import { PART } from '../data/dollParts.js'
import { CROPS } from '../data/crops.js'
import * as C from './companion.js'

const U = (c = {}, x = {}) => ({ coins: 1e6, companion: c, ...x })
test('64 ตัว รูปครบ · พืชมีจริง · ชิ้นอวาตาร์ NPC มีจริง', () => {
  assert.equal(COMPANIONS.length, 64)
  for (const c of COMPANIONS) assert.ok(existsSync(new URL('../../public/' + c.file, import.meta.url)), c.file)
  for (const f of COMPANION_FOOD) assert.ok(CROPS.some(c => c.id === f.id))
  assert.deepEqual([...new Set(COMPANION_FOOD.flatMap(f => f.likes))].sort(), [0, 1, 2, 3, 4, 5, 6, 7])
  for (const n of [HERDER, GODDESS]) for (const [k, id] of Object.entries(n.eq)) if (k !== 's' && k !== 'c') assert.equal(PART[id]?.slot, k, id)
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
  assert.equal(r.price, 0); assert.equal(r.patch['companion.quest'], 'done'); assert.equal(r.patch['companion.active'], r.key)
  assert.equal(C.takeEgg(U({ quest: 'done' }), 'quest', 'd1').error, 'quest', 'd1')
})
test('ซื้อ: ราคา เหรียญ เพดาน · ไม่เปลี่ยนตัวที่พาอยู่ ไม่ทับตัวเดิม', () => {
  assert.equal(C.eggPrice(9), 50000); assert.equal(C.eggPrice(10), 100000)
  const own = { '0_0': { xp: 300, day: '', fed: 0 } }
  const r = C.takeEgg(U({ quest: 'done', owned: own, active: '0_0' }), 'buy', 'd1')
  assert.equal(r.price, 50000); assert.notEqual(r.key, '0_0'); assert.ok(!('companion.active' in r.patch)); assert.equal(r.patch['companion.bought'], 1)
  assert.equal(C.takeEgg(U({ quest: 'done' }, { coins: 49999 }), 'buy', 'd1').error, 'coins')
  assert.equal(C.takeEgg(U({ quest: 'done', bought: 63 }), 'buy', 'd1').error, 'full')
  assert.equal(C.takeEgg(U({ quest: 'none' }), 'buy', 'd1').error, 'quest', 'd1')
})
test('ป้อน: ของชอบ 10 มื้อ = ★★ วันแรก · ★★★ วันที่ 3 · เพดานวัน/ข้ามวัน', () => {
  const u = U({ owned: { '0_0': {} } }, { farm: { inventory: { strawberry: 99, lettuce: 99 } } })
  const day = (d) => { const r = C.feedCompanion(u, '0_0', 'full', d); if (r) { u.companion.owned['0_0'] = r.o; Object.assign(u.farm.inventory, r.inv) } return r }
  let r = day('d1'); assert.equal(r.o.xp, 200); assert.equal(r.n, 10); assert.ok(r.up)
  assert.equal(day('d1'), null)
  assert.equal(C.feedCompanion(u, '0_0', 'strawberry', 'd1'), null)
  assert.equal(day('d2').o.xp, 400)
  r = day('d3'); assert.equal(r.o.xp, 600); assert.equal(C.starOf(600), 3)
  assert.equal(day('d4'), null)
  assert.equal(u.farm.inventory.strawberry, 69); assert.equal(u.farm.inventory.lettuce, 99)
})
test('ป้อน: คลังไม่ติดลบ · พืชอื่น/ไม่มีน้อง = ไม่ได้', () => {
  const u = U({ owned: { '0_0': {} } }, { farm: { inventory: { strawberry: 2, tomato: 1, corn: 5, lettuce: -3 } } })
  const r = C.feedCompanion(u, '0_0', 'full', 'd')
  assert.equal(r.n, 3); assert.equal(r.gain, 50); assert.deepEqual(r.inv, { strawberry: 0, tomato: 0 })
  assert.equal(C.feedCompanion(u, '0_0', 'corn', 'd'), null)
  assert.equal(C.feedCompanion(u, '0_1', 'full', 'd'), null)
})
test('ค่าเพี้ยน + รหัส presence', () => {
  assert.deepEqual(C.companionOf({ companion: { quest: 'x', active: '9_9', owned: { '9_9': {}, '1_1': null }, bought: -4 } }), { quest: 'none', bought: 0, buyDay: '', buyN: 0, active: null, owned: { '1_1': { xp: 0, day: '', fed: 0 } } })
  assert.deepEqual(C.companionOf(null).owned, {})
  const u = U({ active: '7_7', owned: { '7_7': { xp: 200 } } })
  assert.deepEqual(C.decodeCompanion(C.encodeCompanion(u)), { key: '7_7', star: 2 })
  for (const b of ['', null, '9_9.1', '0_0.4', '<b>']) assert.equal(C.decodeCompanion(b), null)
})
test('ซื้อวันละ 10 ฟอง ข้ามวันซื้อต่อได้ · ไข่เควสไม่นับ', () => {
  const buy = (c, d) => C.takeEgg(U({ quest: 'done', ...c }), 'buy', d)
  const r = buy({ bought: 3, buyDay: 'd1', buyN: 9 }, 'd1')
  assert.equal(r.patch['companion.buyN'], 10); assert.equal(r.patch['companion.buyDay'], 'd1')
  assert.equal(buy({ bought: 10, buyDay: 'd1', buyN: 10 }, 'd1').error, 'daily')
  const n = buy({ bought: 10, buyDay: 'd1', buyN: 10 }, 'd2')
  assert.equal(n.price, 100000); assert.equal(n.patch['companion.buyN'], 1)
  assert.ok(C.takeEgg(U({ quest: 'found', buyDay: 'd1', buyN: 10 }), 'quest', 'd1').key)
})

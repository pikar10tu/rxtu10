// 🎗️ ช่องซัพพอร์ต + 🦖 ทีเร็กซ์ร่างใหม่ + 🔥 บาฮามุทลุกไหม้ 2 ขั้น (user เคาะ 30 พ.ย. 2026)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { simulateBattle } from './battleEngine.js'
import { SUPPORT_SHARE } from '../data/residence.js'
import { PET_PASSIVES } from '../data/petPassives.js'

const pet = (id, extra = {}) => ({ id, rarity: 'legendary', element: 'paper', grade: 3, ...extra })
const foe = [pet('blank')]
const atk0 = (r) => r.base.A0.atk
const hp0 = (r) => r.base.A0.maxHp

test('ซัพพอร์ต: ทุกตัวบนสนามได้ +15% ของ ATK/เลือดของตัวซัพพอร์ต (เลขบนการ์ดตั้งต้นรวมแล้ว)', () => {
  const plain = simulateBattle([pet('blank'), pet('blank')], foe, 1)
  const sup = simulateBattle([pet('blank'), pet('blank')], foe, 1, { supA: pet('blank') })
  for (const uid of ['A0', 'A1']) {
    assert.ok(Math.abs(sup.base[uid].atk - plain.base[uid].atk * (1 + SUPPORT_SHARE)) <= 1)
    assert.ok(Math.abs(sup.base[uid].maxHp - plain.base[uid].maxHp * (1 + SUPPORT_SHARE)) <= 1)
  }
})

test('ซัพพอร์ต: ไม่ลงสนาม — ไม่อยู่ใน units ไม่โดนตี · คืน result.support ให้จอวาด', () => {
  const r = simulateBattle([pet('blank')], foe, 2, { supA: pet('whale') })
  assert.equal(r.units.A3, undefined)
  assert.ok(r.support.A3 && r.support.A3.id === 'whale')
  assert.ok(!r.log.some(e => e.t === 'attack' && e.target === 'A3'), 'ศัตรูต้องไม่ตีตัวซัพพอร์ต')
})

test('ซัพพอร์ต: เว้นว่าง = ไฟต์เหมือนเดิมเป๊ะ', () => {
  const a = simulateBattle([pet('lion'), pet('sol')], [pet('virus')], 7)
  const b = simulateBattle([pet('lion'), pet('sol')], [pet('virus')], 7, { supA: null })
  assert.deepEqual(a.log, b.log)
})

test('ซัพพอร์ตมีป้าย: สกิลทำงาน (คุณวาฬ เลือดทั้งทีม) · ไม่มีป้าย: ได้แค่ค่าพลัง', () => {
  assert.equal(PET_PASSIVES.whale.support, true)
  assert.ok(!PET_PASSIVES.sol.support)   // 🦁 สิงโตซัพพอร์ตได้แล้ว (2 ธ.ค. 2026) · ☀️ โซลต้องอยู่บนสนาม
  const share = simulateBattle([pet('blank')], foe, 3, { supA: pet('blank', { rarity: 'epic' }) })
  const whale = simulateBattle([pet('blank')], foe, 3, { supA: pet('whale', { rarity: 'epic' }) })
  assert.ok(whale.units.A0.maxHp > share.units.A0.maxHp * 1.1, 'วาฬจากช่องซัพพอร์ตต้องบวกเลือดทั้งทีม')
  assert.ok(whale.log.some(e => e.t === 'passive' && e.uid === 'A3' && e.effect === 'teamHp'))
})

test('ซัพพอร์ต: สิงโตนับเฉพาะ 3 สายบนสนาม · โซลไม่บัฟตัวซัพพอร์ต', () => {
  const two = [pet('lion', { element: 'fist' }), pet('blank', { element: 'paper' })]
  const r = simulateBattle(two, foe, 4, { supA: pet('blank', { element: 'scissors' }) })
  assert.ok(!r.log.some(e => e.t === 'passive' && e.effect === 'elementTrinity' && e.statsAfter &&
    e.statsAfter.A0.atk > r.base.A0.atk), 'สายในช่องซัพพอร์ตไม่นับครบ 3 สาย')
  // 🦁 สิงโตในช่องซัพพอร์ต (มีป้ายแล้ว 2 ธ.ค. 2026): บนสนามครบ 3 สาย = ยิงสกิล · ☀️ โซล (ไม่มีป้าย) ไม่ยิง
  const three = [pet('blank', { element: 'fist' }), pet('blank', { element: 'paper' }), pet('blank', { element: 'scissors' })]
  const r2 = simulateBattle(three, foe, 4, { supA: pet('lion') })
  assert.ok(r2.log.some(e => e.uid === 'A3' && e.effect === 'elementTrinity'))
  const r3 = simulateBattle(three, foe, 4, { supA: pet('sol') })
  assert.ok(!r3.log.some(e => e.uid === 'A3'))
})

test('ซัพพอร์ต: แมวน้ำบนสนาม + คุณวาฬในช่องซัพพอร์ต = คอมโบคู่หูทำงาน', () => {
  const duo = simulateBattle([pet('seal')], foe, 5, { supA: pet('blank') })
  const withWhale = simulateBattle([pet('seal')], foe, 5, { supA: pet('whale') })
  // ซัพพอร์ตระดับเดียวกัน ⇒ ค่าพลังที่แบ่งให้เท่ากัน · ต่างกันแค่คอมโบ 6% → 10%
  assert.ok(withWhale.units.A0.atk > duo.units.A0.atk * 1.03, 'มีคุณวาฬในช่องซัพพอร์ต = แมวน้ำได้ขั้นคู่หู')
})

test('🦖 ทีเร็กซ์: ตีแล้วเป้าติดอ่อนแรง · ดาเมจ +20%/ชนิดสถานะร้าย (ไวรัสกี่ชั้นก็ 1)', () => {
  const r = simulateBattle([pet('trex', { grade: 0 })], [pet('blank'), pet('blank')], 11)
  const first = r.log.find(e => e.t === 'passive' && e.uid === 'A0' && e.effect === 'predator')
  assert.ok(first, 'ต้องมี event predator')
  assert.equal(first.amount, 1, 'หมัดแรก = อ่อนแรง 1 ชนิด')
  const ap = r.log.find(e => e.t === 'passive' && e.uid === 'A0' && e.effect === 'statusApply' && e.statusId === 'weaken')
  assert.ok(ap && ap.stacks, 'ต้องมี statusApply weaken ให้จอแปะป้าย 🥀')
})

test('🔥 บาฮามุท: เริ่มเกมติดลุกไหม้ 2 ขั้น', () => {
  const r = simulateBattle([pet('bahamut')], [pet('blank')], 12)
  const e = r.log.find(x => x.t === 'passive' && x.effect === 'aoeOpener')
  assert.ok(e && e.burn && e.burn.B0)
  assert.equal(e.burn.B0.inst, 2, 'ต้องมี 2 ก้อน')
})

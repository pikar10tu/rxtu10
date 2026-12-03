import test from 'node:test'
import assert from 'node:assert/strict'
import { allocateFx, spread, stepFx, newFxState, tierOf, FX_TIERS } from './roomFx.js'

const P = (n, parts = 10) => Array.from({ length: n }, (_, i) => ({ uid: 'u' + i, n: parts, comp: true, d: i }))
test('คนน้อยได้ครบ · คนแน่นไม่เกินงบ · ใกล้ได้ก่อน', () => {
  assert.equal(allocateFx(P(5), FX_TIERS[0]).parts.u4, 10)
  const r = allocateFx(P(40).reverse(), FX_TIERS[0])
  assert.equal(Object.values(r.parts).reduce((a, b) => a + b), 80)
  assert.equal(r.parts.u0, 10); assert.equal(r.parts.u39, 0); assert.equal(r.full.size, 10); assert.ok(r.full.has('u0'))
  assert.equal(allocateFx(P(40), tierOf('full', 2)).parts.u39, 10)
  assert.equal(allocateFx(P(3), tierOf('smooth', 0)).parts.u0, 0)
})
test('spread กระจาย ไม่ซ้ำ', () => {
  assert.deepEqual(spread([0, 1, 2, 3, 4, 5], 3), [0, 2, 4]); assert.deepEqual(spread([1, 2], 9), [1, 2]); assert.deepEqual(spread([1, 2], 0), [])
})
test('ปรับเอง: กระตุกแวบเดียวไม่ลด · ช้าต่อเนื่องลด · ลื่นนานคืน · คืนแล้วตกอีกรอนานขึ้น', () => {
  const run = (s, fps, n) => { for (let i = 0; i < n; i++) s = stepFx(s, fps); return s }
  let s = run(newFxState(), 15, 3); s = stepFx(s, 60); assert.equal(run(s, 15, 3).level, 0)
  s = run(newFxState(), 15, 4); assert.equal(s.level, 1)
  s = run(s, 35, 60); assert.equal(s.level, 1)
  s = run(s, 60, 20); assert.equal(s.level, 0)
  s = run(s, 15, 4); assert.equal(s.level, 1); assert.equal(s.wait, 40)
  assert.equal(run(s, 15, 99).level, 2)
})

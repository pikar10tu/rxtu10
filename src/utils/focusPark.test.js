import test from 'node:test'
import assert from 'node:assert/strict'
import { PARK_PROPS, hiddenBehind, ZONE_GEO } from './focusLayout.js'

test('เท้าใต้โคนที่เดินได้ = อยู่หน้าต้นไม้ · เหนือโคน = อยู่หลัง', () => {
  for (const p of PARK_PROPS.filter(t => t.art.startsWith('park_tree'))) {
    const front = p.base + 2 * 2, back = p.base - 2 * 4
    assert.ok(front > p.base && !hiddenBehind(p, p.x, front))
    assert.ok(hiddenBehind(p, p.x, back))
    assert.ok(!hiddenBehind(p, p.x + 100, back))
  }
})

test('นั่งม้านั่ง/เกิดที่ประตู ไม่โดนของบัง', () => {
  const g = ZONE_GEO.forest
  for (const [x, y] of [...g.seats, g.door]) assert.ok(!PARK_PROPS.some(p => hiddenBehind(p, x, y)), `${x},${y}`)
})

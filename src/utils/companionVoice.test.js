import test from 'node:test'
import assert from 'node:assert/strict'
import { VOICES, render, SR, pickOther } from './companionVoice.js'

test('เสียงครบ 8 ชนิด ไม่แตก ไม่เงียบ ไม่ยาวเกิน 1 วิ', () => {
  assert.equal(VOICES.length, 8)
  for (const v of VOICES) {
    const d = render(v)
    assert.ok(d.every(Number.isFinite))
    const pk = d.reduce((a, x) => Math.max(a, Math.abs(x)), 0)
    assert.ok(pk > 0.2 && pk <= 0.86, String(pk))
    assert.ok(d.length / SR < 1)
  }
})
test('สุ่มสัตว์ร้อง: ครบทุกตัว ไม่ซ้ำติดกัน', () => {
  const seen = new Set(); let last = -1
  for (let i = 0; i < 2000; i++) { const x = pickOther(9, last); assert.notEqual(x, last); assert.ok(x >= 0 && x < 9); seen.add(x); last = x }
  assert.equal(seen.size, 9)
})

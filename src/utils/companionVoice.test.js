import test from 'node:test'
import assert from 'node:assert/strict'
import { VOICES, render, SR } from './companionVoice.js'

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

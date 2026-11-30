import { test } from 'node:test'
import assert from 'node:assert/strict'
import { wishedToday, rollWish, wishPatch, WISH_MIN, WISH_MAX } from './fountainWish.js'

test('ขอพรวันละครั้ง: วันเดียวกัน = ขอแล้ว · วันใหม่ = ขอได้ · ไม่มีวัน = ยังไม่ขอ', () => {
  assert.equal(wishedToday({ wishDay: '2026-12-01' }, '2026-12-01'), true)
  assert.equal(wishedToday({ wishDay: '2026-11-30' }, '2026-12-01'), false)
  assert.equal(wishedToday({}, '2026-12-01'), false)
  assert.equal(wishedToday(null, '2026-12-01'), false)
})

test('เงินที่ได้อยู่ในช่วง 1–10,000 เป็นจำนวนเต็ม รวมขอบ', () => {
  assert.equal(rollWish(() => 0), WISH_MIN)
  assert.equal(rollWish(() => 0.9999999999), WISH_MAX)
  for (let i = 0; i < 2000; i++) {
    const v = rollWish()
    assert.ok(Number.isInteger(v) && v >= 1 && v <= 10000)
  }
})

test('patch: หัก 1 เหรียญแล้วบวกที่ได้ · จดวันที่ขอ', () => {
  assert.deepEqual(wishPatch({ coins: 100 }, '2026-12-01', 50), { wishDay: '2026-12-01', wishCoins: 50, coins: 149 })
})

// ล้มหมดพร้อมกันในสนามเดือด ต้องไม่ยกให้ฝั่งบุกเสมอ (3 ธ.ค. 2026)
import test from 'node:test'
import assert from 'node:assert/strict'
import { simulateBattle } from './battleEngine.js'
import { getPetDef } from '../data/index.js'

const mk = id => ({ ...getPetDef(id), grade: 5 })
const team = ['robot', 'seal', 'whale']

test('ทีมเดียวกันชนกัน ฝั่งบุกชนะใกล้ 50%', () => {
  let a = 0, both = 0
  const n = 400
  for (let i = 0; i < n; i++) {
    const r = simulateBattle(team.map(mk), team.map(mk), i * 7919 + 11, { supA: mk('comet'), supB: mk('comet') })
    const e = r.log.at(-1)
    if (e.hpPctA === 0 && e.hpPctB === 0) both++
    if (r.winner === 'A') a++
  }
  assert.ok(both > 0, 'เคสล้มพร้อมกันต้องเกิดจริง')
  assert.ok(a / n > 0.4 && a / n < 0.6, `A ชนะ ${a}/${n}`)
})

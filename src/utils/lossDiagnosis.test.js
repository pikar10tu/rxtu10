import test from 'node:test'
import assert from 'node:assert/strict'
import { diagnoseLoss } from './lossDiagnosis.js'
import { buildLoseTip } from './loseTip.js'

const units = { B0: { maxHp: 100 }, B1: { maxHp: 100 }, B2: { maxHp: 100 } }
const foes = (...ids) => ids.map(id => ({ id }))
const healLog = (n) => [{ t: 'passive', fxKind: 'heal', targets: ['B0'], amount: n }]
const hit = (attacker, dmg) => ({ t: 'attack', attacker, target: 'A0', dmg })
const F = (log, o = {}) => ({ result: { winner: 'B', rounds: 12, units, log }, playerTeam: foes('cat', 'mouse', 'owl'), botTeam: foes('robot', 'seal', 'whale'), ...o })

test('ศัตรูฮีลเด่น → จิ้งจอก (มี/ไม่มีในคลัง) · พาจิ้งจอกอยู่แล้ว = ไม่แนะนำซ้ำ', () => {
  assert.equal(diagnoseLoss(F(healLog(200)), ['fox']).team, true)
  assert.equal(diagnoseLoss(F(healLog(200)), []).team, false)
  assert.equal(diagnoseLoss(F(healLog(200), { playerSupport: { id: 'fox' } }), ['fox']), null)
  assert.equal(diagnoseLoss(F(healLog(50)), ['fox']), null)
})

test('โดนสายจู่โจมจบไว → ตัวหนาที่มี · จบช้า/ไม่ใช่จู่โจม = null', () => {
  const log = [hit('B0', 90), hit('B1', 10)]
  const f = (rounds, bot) => ({ ...F(log, { botTeam: bot }), result: { winner: 'B', rounds, units, log } })
  const r = diagnoseLoss(f(4, foes('kirin', 'owl', 'cat')), ['mammoth'])
  assert.equal(r.kind, 'rush')
  assert.match(r.text, /แมมมอธ/)
  assert.equal(diagnoseLoss(f(4, foes('kirin', 'owl', 'cat')), []).team, false)
  assert.equal(diagnoseLoss(f(12, foes('kirin', 'owl', 'cat')), []), null)
  assert.equal(diagnoseLoss(f(4, foes('owl', 'kirin', 'cat')), []), null)
})

test('ชนะ/ไม่มี log = null · ข้อความไม่มีตัวเลข', () => {
  assert.equal(diagnoseLoss({ result: { winner: 'A', log: healLog(999), units } }), null)
  assert.equal(diagnoseLoss(), null)
  for (const own of [['fox'], []]) assert.doesNotMatch(diagnoseLoss(F(healLog(200)), own).text, /\d/)
})

test('buildLoseTip: มีไฟต์ → ใช้คำแนะนำ + ปุ่มจัดทีมเมื่อมีตัวนั้น · ไม่มีไฟต์ = ข้อความเดิม', () => {
  const t = buildLoseTip('arena', { pets: [{ id: 'fox' }] }, F(healLog(200)))
  assert.match(t.text, /จิ้งจอก/)
  assert.equal(t.actions[0].to, '/team')
  assert.match(buildLoseTip('arena', {}).text, /เสริมทีม/)
})

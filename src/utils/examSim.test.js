import test from 'node:test'
import assert from 'node:assert/strict'
import { examQuotas, examMinutes, loadExamState, saveExamState, clearExamState, gradeExam, examSourceOf, examSourceSets } from './examSim.js'

test('เวลา 1.5 นาที/ข้อ', () => {
  assert.equal(examMinutes(20), 30)
  assert.equal(examMinutes(120), 180)
})

test('สัดส่วนรวมเท่า n · กฎหมาย ≥5% · สังคม+กฎหมาย 10% · ผู้ป่วยราว 50%', () => {
  for (const n of [20, 40, 60, 120]) for (let k = 0; k < 200; k++) {
    const q = examQuotas(n)
    assert.equal(q.care + q.sci + q.sap + q.law, n)
    assert.ok(q.law >= Math.ceil(n * 0.05), `law ${n}`)
    assert.equal(q.sap + q.law, Math.round(n * 0.1))
    assert.ok(Math.abs(q.care - n / 2) <= 1)
    assert.ok(q.sap >= 0 && q.sci > 0)
  }
})

test('แหล่งข้อสอบ: แบ่งตามชื่อชุด', () => {
  assert.equal(examSourceOf('PLE-CC1 2562 วันที่ 1'), 'ple')
  for (const n of ['ข้อสอบ จาก มช.', 'ข้อสอบแยกบท สนภท.', 'เภสัชจุฬาฯ 2560 ชุด MCQ 11', 'เภสัช มศว 2555']) assert.equal(examSourceOf(n), 'uni', n)
  for (const n of ['ข้อสอบเก่า 2556 (20 เคส)', 'ตัวอย่างข้อสอบสภาฯ PLE-CC1 2560', 'สรุปเพื่อน', '', null]) assert.equal(examSourceOf(n), null)
  const meta = [{ name: 'PLE-CC1 2567', count: 116 }, { name: 'ข้อสอบ จาก มช.', count: 766 }, { name: 'ข้อสอบเก่า 2556', count: 9 }, { name: 'PLE-CC1 2599', count: 0 }]
  assert.deepEqual(examSourceSets('ple', meta), ['PLE-CC1 2567'])
  assert.deepEqual(examSourceSets('uni', meta), ['ข้อสอบ จาก มช.'])
  assert.deepEqual(examSourceSets('mix', meta), ['PLE-CC1 2567', 'ข้อสอบ จาก มช.'])
  assert.equal(examSourceSets('all', meta), null)
})

test('20 ข้อ: กฎหมาย 1–2 ข้อ', () => {
  const seen = new Set()
  for (let k = 0; k < 300; k++) seen.add(examQuotas(20).law)
  assert.deepEqual([...seen].sort(), [1, 2])
})

test('บันทึก/โหลด/ล้างในเครื่อง', () => {
  const m = new Map()
  const st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }
  assert.equal(loadExamState(st, 'u'), null)
  saveExamState(st, 'u', { qs: [{ id: 'a' }, { id: 'b' }], ans: [1, null], star: [false, true], i: 1, deadline: 5 })
  const s = loadExamState(st, 'u')
  assert.deepEqual(s.ans, [1, null]); assert.equal(s.i, 1)
  clearExamState(st, 'u')
  assert.equal(loadExamState(st, 'u'), null)
  m.set('rx-exam-sim:u', '{bad')
  assert.equal(loadExamState(st, 'u'), null)
})

test('ตรวจคะแนน: ข้อที่ไม่ตอบไม่เข้า answers แต่นับในทั้งหมด', () => {
  const qs = [{ id: 'a', answer: 0 }, { id: 'b', answer: 1 }, { id: 'c', answer: 2 }]
  const r = gradeExam(qs, [0, 0, null])
  assert.equal(r.correct, 1); assert.equal(r.answered, 2); assert.equal(r.total, 3)
  assert.deepEqual(r.answers.map(a => a.correct), [true, false])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { PARK_QUESTS, NPCS } from '../data/parkQuests.js'
import { stepOf, isDone, canAdvance, sceneFor } from './parkQuest.js'

test('ข้อมูลเควสครบ: ขั้น/NPC/next/after มีจริง id ไม่ซ้ำ', () => {
  assert.equal(new Set(PARK_QUESTS.map(q => q.id)).size, PARK_QUESTS.length)
  for (const q of PARK_QUESTS) {
    for (const a of q.after || []) assert.ok(PARK_QUESTS.some(x => x.id === a))
    for (const [npc, scenes] of Object.entries(q.talk)) {
      assert.ok(NPCS[npc], npc)
      for (const [step, s] of Object.entries(scenes)) {
        assert.ok(q.steps.includes(step)); assert.ok(s.lines.length)
        for (const n of [s.next, ...(s.ask?.options || []).map(o => o.next)]) if (n) assert.ok(q.steps.indexOf(n) > q.steps.indexOf(step))
        if (s.ask) assert.ok(s.ask.options.some(o => o.next))
      }
    }
  }
})
test('ขั้น: ค่าเพี้ยน = เริ่มใหม่ · อ่านของเดิม · เดินหน้าอย่างเดียว', () => {
  assert.equal(stepOf(null, 'old_egg'), 'none')
  assert.equal(stepOf({ quests: { old_egg: 'zzz' } }, 'old_egg'), 'none')
  assert.equal(stepOf({ quests: { old_egg: 'found' }, companion: { quest: 'searching' } }, 'old_egg'), 'found')
  const old = { companion: { quest: 'done' } }
  assert.ok(isDone(old, 'old_egg')); assert.equal(canAdvance(old, 'old_egg', 'found'), false)
  assert.equal(canAdvance({}, 'old_egg', 'searching'), true)
})
test('ฉาก: เทพธิดาโผล่เฉพาะตอนตามหา · เควสต่อ (after) เปิดหลังจบ', () => {
  assert.equal(sceneFor({}, 'goddess'), null)
  assert.ok(sceneFor({ quests: { old_egg: 'searching' } }, 'goddess').ask)
  assert.equal(sceneFor({}, 'herder').next, 'searching')
  assert.equal(sceneFor({ quests: { old_egg: 'done' } }, 'herder'), null)
  const list = [...PARK_QUESTS, { id: 'q2', after: ['old_egg'], steps: ['none', 'done'], talk: { herder: { none: { mark: '!', next: 'done', lines: [['n', 'x']] } } } }]
  assert.equal(sceneFor({}, 'herder', list).quest, 'old_egg')
  assert.equal(sceneFor({ quests: { old_egg: 'done' } }, 'herder', list).quest, 'q2')
  assert.equal(sceneFor({ quests: { old_egg: 'done', q2: 'done' } }, 'herder', list), null)
})

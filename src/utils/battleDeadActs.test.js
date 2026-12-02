// 💀 "จอบอกตายแล้วแต่ยังตี" (เพื่อนรายงาน 3 ธ.ค. 2026 · แมวน้ำ/ทีมกระดาษ) — เล่นหลอดเลือดแบบรีเพลย์คู่กับ log
// กฎ: ตัวที่หลอดเป็น 0 ห้ามเป็นผู้ตีของหมัดหลักอีก (ยกเว้นวิญญาณผีน้อย) และตัวที่ฟื้นต้องมี event ยกหลอดก่อน
import test from 'node:test'
import assert from 'node:assert/strict'
import { simulateBattle } from './battleEngine.js'
import { PET_PASSIVES } from '../data/petPassives.js'
import * as data from '../data/index.js'

const cat = Object.values(data).find(v => Array.isArray(v) && v.some(x => x?.id === 'seal'))
const ids = cat.map(p => p.id).filter(id => PET_PASSIVES[id])
const sups = ids.filter(id => PET_PASSIVES[id].support)
let s = 424242
const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
const pickN = (pool, n) => { const a = [...pool], o = []; while (o.length < n) o.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return o }
const mk = id => ({ ...cat.find(p => p.id === id), grade: 3 + Math.floor(rnd() * 4), passiveLv: 1 + Math.floor(rnd() * 5) })

function offenders(r) {
  const max = {}, hp = {}, wraith = new Set(), bad = []
  for (const u in r.units) { max[u] = Math.round(r.units[u].maxHp) || 1; hp[u] = 100 }
  const set = (u, v) => { if (u in hp) hp[u] = v }
  r.log.forEach((e, i) => {
    if (e.t === 'attack') {
      if (!e.sub && !e.silent && hp[e.attacker] <= 0 && !wraith.has(e.attacker)) bad.push(i)
      const v = e.targetHpAfter / max[e.target] * 100
      set(e.target, v > 0 ? Math.max(0.01, v) : 0)
    } else if (e.t === 'passive') {
      const on = e.targets?.length ? e.targets : [e.uid]
      if (/^wraith/.test(e.effect || '')) wraith.add(e.uid)
      if (typeof e.hpPct === 'number') set(on[0], e.hpPct)
      for (const u in e.hpMap || {}) set(u, e.hpMap[u])
      if (e.guardUid && typeof e.guardHpPct === 'number') set(e.guardUid, e.guardHpPct)
      if ((e.effect === 'aoeOpener' || e.fxKind === 'thorns') && typeof e.hpPct !== 'number' && e.amount > 0) {
        for (const t of on) if (max[t]) { const v = hp[t] - e.amount / max[t] * 100; set(t, v > 0 ? Math.max(0.01, v) : 0) }
      }
    }
  })
  return bad
}

const sweep = (name, N, teamA, teamB) => test(`หลอด 0 แล้วห้ามออกหมัดหลัก — ${name}`, () => {
  const bad = []
  for (let k = 0; k < N; k++) {
    const a = teamA(), b = teamB()
    const r = simulateBattle(a.map(mk), b.map(mk), k * 7919 + 1, { supA: mk(pickN(sups, 1)[0]), supB: mk(pickN(sups, 1)[0]) })
    const o = offenders(r)
    if (o.length) bad.push(`${a}|${b} seed ${k * 7919 + 1} @${o[0]}`)
  }
  assert.equal(bad.length, 0, `${bad.length}/${N} ไฟต์: ${bad.slice(0, 3).join(' ; ')}`)
})

const paper = cat.filter(p => p.element === 'paper' && PET_PASSIVES[p.id] && p.id !== 'seal').map(p => p.id)
const papers = () => ['seal', ...pickN(paper, 2)]
const others = (id) => [id, ...pickN(ids.filter(x => x !== id), 2)]
sweep('กระดาษชนกระดาษ (สนามเดือด)', 800, papers, papers)
sweep('เจอเม่น (หนาม)', 600, papers, () => others('hedgehog'))
sweep('เจอแมมมอธ (เกราะสะท้อน)', 600, papers, () => others('mammoth'))
sweep('สุ่มทั้งตู้', 800, () => pickN(ids, 3), () => pickN(ids, 3))

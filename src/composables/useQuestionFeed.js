/**
 * ดึงโจทย์สุ่มจากคลัง — ใช้ร่วมโดย QuizView (ทั่วไป/Zen) และ TimeAttackView
 *
 * วิธีสุ่ม: ทุกข้อมีฟิลด์ `rand` (0..1) → เปิดหน้าต่างที่ `startAt(Math.random())`
 * ถ้าได้ไม่ครบ (ชนปลายช่วง) ค่อยวนกลับไปดึงจากต้นแล้วผสมด้วย `quizSample`
 * ⇒ ไม่ต้องอ่านคลังทั้งก้อน · 1 query = n reads
 *
 * ⚠️ ต้องมี composite index: isPublished + rand (และ isPublished + examSets CONTAINS + rand)
 * approvedOnly=true เพิ่ม where('reviewStatus','==','passed') ⇒ ต้องมี index เพิ่ม:
 * isPublished + reviewStatus + rand (และ + domain / + examSets CONTAINS ตามหลัง)
 */
import { collection, getDocs, query, where, orderBy, startAt, limit } from 'firebase/firestore'
import { db } from '../firebase/config.js'
import { useUsageStore } from '../stores/usage.js'
import { quizSample } from '../utils/quizSample.js'

export function useQuestionFeed() {
  const usage = useUsageStore()

  /**
   * @param n            จำนวนข้อที่ขอ (ได้จริงอาจน้อยกว่าถ้าคลัง/หมวดมีไม่พอ)
   * @param domain       '__all' = ทุกหมวด
   * @param examSet      ชื่อชุดย้อนหลัง (สลับกับ domain — ใส่แล้ว domain ถูกมองข้าม)
   * @param group        pleGroup (กลุ่มโรค) — ใส่แล้วใช้แทน domain · index isPublished+(reviewStatus+)pleGroup+rand
   * @param sets         ชื่อชุดหลายชุด (จำกัด 30) ซ้อนกับ domain/group ได้ · index isPublished+(domain|pleGroup+)examSets+rand
   * @param approvedOnly true = ดึงเฉพาะข้อที่ reviewStatus==='passed'
   */
  async function fetchQuestions(n, { domain = '__all', group = null, examSet = null, sets = null, approvedOnly = false } = {}) {
    const R = Math.random()
    const base = [where('isPublished', '==', true)]
    if (approvedOnly) base.push(where('reviewStatus', '==', 'passed'))
    // ชุดย้อนหลังมาก่อน (สลับกับหมวด) — ใช้ composite index isPublished+(reviewStatus+)examSets(CONTAINS)+rand
    if (examSet) base.push(where('examSets', 'array-contains', examSet))
    else if (group) base.push(where('pleGroup', '==', group))
    else if (domain && domain !== '__all') base.push(where('domain', '==', domain))
    if (sets?.length && !examSet) base.push(where('examSets', 'array-contains-any', sets.slice(0, 30)))
    const col = collection(db, 'questions')
    const firstSnap = await getDocs(query(col, ...base, orderBy('rand'), startAt(R), limit(n)))
    usage.track(firstSnap.size)
    const first = firstSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    let wrap = []
    if (first.length < n) {
      const wrapSnap = await getDocs(query(col, ...base, orderBy('rand'), limit(n)))
      usage.track(wrapSnap.size)
      wrap = wrapSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    }
    return quizSample(first, wrap, n).filter(q => Array.isArray(q.choices) && q.choices.length >= 2)
  }

  /**
   * โหลดข้อ published ทั้งชุดย้อนหลัง (ชุดละ ~100–350 ข้อ) — ใช้กรองชุด × หมวด/กลุ่มโรคฝั่งเครื่อง
   * (เพื่อนขอ 20 พ.ย.: เลือกชุดแล้วเจาะเรื่องได้) · ไม่ต้องเพิ่ม composite index
   */
  async function fetchSetPool(examSet) {
    const snap = await getDocs(query(collection(db, 'questions'),
      where('isPublished', '==', true), where('examSets', 'array-contains', examSet)))
    usage.track(snap.size)
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .filter(q => Array.isArray(q.choices) && q.choices.length >= 2)
  }

  return { fetchQuestions, fetchSetPool }
}

<template>
  <div class="tab-content">
    <div class="sv-head">
      <div class="sv-head-row">
        <div class="sv-title"><Emoji char="📚" /> เตรียมสอบ</div>
        <HelpButton topic="study" />
      </div>
      <div class="sv-sub">CC2 11 ธ.ค. · CC1 12–13 ธ.ค.</div>
    </div>

    <template v-if="!authStore.isLoggedIn">
      <div class="sv-empty">เข้าสู่ระบบเพื่อเริ่มทบทวน</div>
    </template>

    <!-- ── HOME ── แท็บ ข้อสอบ | แฟลชการ์ด (แบบ B — user เลือก 25 ก.ย. 2026) -->
    <template v-else-if="mode === 'home'">
      <!-- ── หน้าแรก: ค้นหา + 4 ประตู (แบบ B — user เลือก 3 ต.ค. 2026) ── -->
      <template v-if="tab === 'home'">
        <input v-model="search" class="sv-search" type="search" placeholder="ค้นหายา เคส CC2 สรุป โหมด หรือเครื่องคำนวณ" aria-label="ค้นหาในหน้าเตรียมสอบ">
        <div v-if="search.trim()" class="sv-results">
          <template v-for="r in results" :key="r.key">
            <RouterLink v-if="r.to" :to="r.to" class="sv-res">
              <span class="sv-res-em"><Emoji :char="r.emoji" /></span>
              <span class="sv-res-t"><b>{{ r.title }}</b><small>{{ r.sub }}</small></span>
            </RouterLink>
            <button v-else type="button" class="sv-res" :class="{ off: r.off }" :disabled="r.off" @click="openDoor(r.door)">
              <span class="sv-res-em"><Emoji :char="r.emoji" /></span>
              <span class="sv-res-t"><b>{{ r.title }}</b><small>{{ r.sub }}</small></span>
            </button>
          </template>
          <!-- ค้นหารวม ยา · เคส CC2 (0 read — public/search-index.json) · สรุปค้นเองข้างบนแล้ว -->
          <GlobalSearchPanel v-model="search" hide-input :exclude="['sums']" />
        </div>
        <!-- ── หน้าแรกแบบจัดกลุ่ม (user เคาะ 11 พ.ย. 2026): ทำวันนี้ → ฝึกทำ → อ่าน+ค้น → ผลฝึก ── -->
        <template v-else>
          <!-- เตรียมสอบแบบ A (user เคาะ 20 พ.ย. 2026): เป็นคลังล้วน · "ทำวันนี้" ย้ายไปอยู่หน้าแรกที่เดียว (เดิมซ้ำ 2 ที่) -->
          <!-- 🌅 ข้อสอบประจำวัน — แบนเนอร์ยาวบนหัวข้อฝึกทำ (user 20 พ.ย. 2026 · เดิมอยู่ในกล่องทำวันนี้ที่ย้ายออกไป) -->
          <!-- 🎯 ทางเข้าโหมดโฟกัส แบบ A (user เคาะ 22 พ.ย. 2026 · เปิดทุกคน) -->
          <FocusEntry variant="A" class="sv-focus" />
          <button type="button" class="sv-daily" :class="{ done: playedToday }" @click="openDoor('daily')">
            <span class="sv-daily-em"><Emoji char="🌅" /></span>
            <span class="sv-daily-t">
              <b>ข้อสอบประจำวัน</b>
              <small>{{ playedToday ? 'วันนี้เล่นแล้ว · ดูอันดับในรุ่น' : '5 ข้อวันละรอบ · ลุ้นท็อป 10 ของรุ่น' }}</small>
            </span>
            <span class="sv-daily-go">{{ playedToday ? 'ดูอันดับ ›' : 'เล่นเลย ›' }}</span>
          </button>
          <div class="sv-sec-h"><Emoji char="✍️" /> ฝึกทำ <span class="sv-days">อีก {{ daysLeft }} วันสอบ</span></div>
          <div class="sv-doors big">
            <button v-for="d in PRACTICE" :key="d.key" type="button" class="sv-door" :class="'d-' + d.key" @click="openDoor(d.key)">
              <span v-if="d.badge" class="sv-door-badge">{{ d.badge }}</span>
              <span class="sv-door-em"><Emoji :char="d.emoji" /></span>
              <span class="sv-door-t"><b>{{ d.title }}</b><small>{{ d.sub }}</small></span>
            </button>
          </div>

          <div class="sv-sec-h"><Emoji char="📖" /> อ่าน + ค้น</div>
          <div class="sv-doors small">
            <button v-for="d in READ" :key="d.key" type="button" class="sv-door" :class="['d-' + d.key, { soon: d.soon }]" :disabled="d.soon" @click="openDoor(d.key)">
              <span v-if="d.soon" class="sv-door-soon">เร็วๆ นี้</span>
              <span class="sv-door-em"><Emoji :char="d.emoji" /></span>
              <span class="sv-door-t"><b>{{ d.short || d.title }}</b><small>{{ d.tile }}</small></span>
            </button>
          </div>

          <button type="button" class="sv-stats" @click="openDoor('stats')">
            <span class="sv-stats-em"><Emoji char="📊" /></span>
            <span class="sv-stats-t">
              <b>ผลฝึกของฉัน</b>
              <small v-if="statLine">{{ statLine }}</small>
              <small v-else>ทำข้อสอบสักหน่อย แล้วจะเห็นว่าหมวดไหนแม่น หมวดไหนควรฝึก</small>
            </span>
            <span class="sv-today-go">›</span>
          </button>
        </template>
      </template>
      <div v-else class="sv-doorhead">
        <BackButton aria-label="กลับหน้าเตรียมสอบ" @click="openDoor('home')" />
        <span><Emoji :char="doorOf(tab).emoji" /> {{ doorOf(tab).title }}</span>
      </div>

      <SummaryLibrary v-if="tab === 'sum'" />
      <div v-else-if="tab === 'tool'" class="sv-modes">
        <QuizModeCard v-for="t in TOOLS" :key="t.title" :emoji="t.emoji" :title="t.title" :subtitle="t.sub" :to="t.to" :coming-soon="!t.to" />
      </div>
      <template v-else-if="tab === 'quiz'">
        <RouterLink v-if="redoDue" to="/quiz?mode=redo" class="sv-feat">
          <span class="sv-feat-em"><Emoji char="🔁" /></span>
          <span class="sv-feat-t"><b>กองข้อผิดรวมรออยู่ {{ redoDue }} ข้อ</b><small>รวมจากทุกชุด · ข้อผิดรายชุดดูได้ใน 📊 ประวัติของฉัน</small></span>
          <span class="sv-feat-go">เริ่มเลย ›</span>
        </RouterLink>
        <div class="sv-modes">
          <QuizModeCard emoji="📝" title="ทั่วไป" :badge="X2" subtitle="เลือกหมวด + จำนวนข้อ (5/10/15/20) ได้เหรียญ" to="/quiz" />
          <!-- 28 พ.ย. 2026 user: การ์ด Zen → จำลองสอบจริง (Zen ยังเลือกได้ในหน้าทำข้อสอบ) -->
          <QuizModeCard emoji="📋" title="จำลอง ExamPod (Monk)" :badge="X2" subtitle="ฝึกบนหน้าจอแบบวันสอบ · จับเวลาเท่าจริง" to="/quiz?mode=exam" />
          <!-- 🔖 ข้อที่บันทึกไว้ (user 20 พ.ย. 2026: ใต้ Zen เหนือข้อที่ผิด) -->
          <QuizModeCard emoji="🔖" title="ข้อที่บันทึกไว้" :badge="X2" :subtitle="savedN ? `${savedN} ข้อ · ทำทวนข้อที่กดบันทึกไว้` : 'กด 🔖 ระหว่างทำข้อสอบเพื่อเก็บข้อไว้ทวน'" to="/quiz?mode=saved" />
          <QuizModeCard emoji="🔁" title="กองข้อผิดรวม" :badge="X2" :subtitle="redoSubtitle" to="/quiz?mode=redo" />
          <QuizModeCard emoji="⏱️" title="Time Attack" :badge="X2" subtitle="แข่งกับเวลา 4 / 15 นาที · มีอันดับในรุ่น" to="/study/time-attack" />
        </div>

        <!-- ทางเข้าจัดการคลังข้อสอบ — เฉพาะทีมวิชาการ -->
        <RouterLink v-if="authStore.isQuestionEditor" to="/questions" class="sv-quizlink sv-acadlink">
          <span class="sv-quizlink-emoji"><Emoji char="🛠️" /></span>
          <span class="sv-quizlink-text">
            <b>จัดการคลังข้อสอบ</b>
            <small>เพิ่ม/แก้/เผยแพร่ข้อสอบ · เฉพาะทีมวิชาการ</small>
          </span>
          <span class="sv-quizlink-go">›</span>
        </RouterLink>

        <RouterLink v-if="authStore.isQuestionEditor" to="/review" class="sv-quizlink sv-acadlink">
          <span class="sv-quizlink-emoji"><Emoji char="🔍" /></span>
          <span class="sv-quizlink-text">
            <b>ตรวจข้อสอบ (วิชาการ)</b>
            <small>ระบบสุ่มข้อให้ช่วยตรวจความถูกต้อง · เฉพาะทีมวิชาการ</small>
          </span>
          <span class="sv-quizlink-go">›</span>
        </RouterLink>
      </template>

      <!-- ── ประตูแฟลชการ์ด ── -->
      <div v-else-if="tab === 'flash'" class="sv-flash">
        <!-- คนยังไม่เคยเปิดเลย: บอกก่อนว่ามันคืออะไร ใช้เวลาแค่ไหน (เดิมเจอแต่ตัวเลข 0 สามช่อง) -->
        <p v-if="!seenCount" class="sv-intro">
          การ์ดตัวยา {{ DECK.length }} ตัว ทายกลุ่มยา ข้อบ่งใช้ และขนาดยา ·
          ระบบเลือกใบที่ใกล้ลืมมาให้เองทุกวัน ใช้เวลาวันละไม่กี่นาที
        </p>

        <div class="sv-donut" role="img" :aria-label="`เรียนไปแล้ว ${seenCount} จาก ${DECK.length} ตัวยา`">
          <svg viewBox="0 0 150 150" aria-hidden="true">
            <circle cx="75" cy="75" :r="DONUT_R" class="sv-donut-bg" />
            <circle cx="75" cy="75" :r="DONUT_R" class="sv-donut-fg" :stroke-dasharray="DONUT_C" :stroke-dashoffset="DONUT_C * (1 - seenPct / 100)" />
          </svg>
          <div class="sv-donut-c"><b>{{ seenPct }}%</b><small>{{ seenCount }}/{{ DECK.length }} ตัวยา</small></div>
        </div>

        <div class="sv-pills">
          <span class="sv-pill due">ครบกำหนด {{ dueCount }}</span>
          <span class="sv-pill new">ยังไม่เคยเรียน {{ newCount }}</span>
          <span class="sv-pill mast">แม่นแล้ว {{ masteredCount }}</span>
        </div>

        <template v-if="queueSize">
          <button class="sv-start" @click="beginReview()">
            เริ่มทบทวน {{ queueSize }} ใบ
            <small class="sv-start-sub">ประมาณ {{ estMin(queueSize) }} นาที</small>
          </button>
          <!-- กองใหญ่ = คนไม่กล้าเริ่ม · ให้ทางเลือกทำสั้นๆ ก่อน (ใบที่ครบกำหนดมาก่อน ที่เหลือรอพรุ่งนี้) -->
          <button v-if="queueSize > QUICK_SIZE" class="sv-freebtn" @click="beginReview(QUICK_SIZE)">
            มีเวลาน้อย? ทำแค่ {{ QUICK_SIZE }} ใบ (~{{ estMin(QUICK_SIZE) }} นาที)
          </button>
        </template>
        <template v-else>
          <button class="sv-start" disabled><Emoji char="🎉" /> วันนี้ทบทวนครบแล้ว</button>
          <div class="sv-allclear">กลับมาใหม่พรุ่งนี้ หรือฝึกแบบสุ่มด้านล่าง</div>
          <button class="sv-freebtn" @click="startSession(true)">ฝึกอิสระ (สุ่มทั้งเด็ค · นับความคืบหน้าตามปกติ) <Emoji char="🎲" /></button>
        </template>

        <div class="sv-caphint">ทบทวนได้เหรียญ +{{ COIN_PER_CARD }}/ใบ (สูงสุด {{ STUDY_DAILY_CAP }}<Emoji char="🪙" />/วัน)</div>
        <button class="sv-howto" @click="openCoach()"><Emoji char="💡" /> ดูวิธีใช้แฟลชการ์ดอีกครั้ง</button>
      </div>
    </template>

    <!-- ── COACH: วิธีใช้แฟลชการ์ด (โหมดในหน้า ไม่ใช่ overlay — StudyView อยู่ใต้ RouterView ดู CLAUDE.md ข้อ 6) ── -->
    <template v-else-if="mode === 'coach'">
      <div class="sv-coach">
        <div class="sv-coach-dots">
          <span v-for="n in 3" :key="n" class="sv-coach-dot" :class="{ on: n === coachStep }"></span>
        </div>

        <template v-if="coachStep === 1">
          <div class="sv-coach-ico"><Emoji char="🤔" /></div>
          <div class="sv-coach-title">พยายามนึกก่อน</div>
          <p class="sv-coach-body">เห็นชื่อยาแล้วอย่าเพิ่งเปิดเฉลย — ลองนึกให้ได้ก่อน การพยายามนึกคือสิ่งที่ทำให้จำได้จริง ไม่ใช่การอ่านซ้ำ</p>
        </template>

        <template v-else-if="coachStep === 2">
          <div class="sv-coach-ico"><Emoji char="🔍" /></div>
          <div class="sv-coach-title">เปิดแล้วเทียบ</div>
          <p class="sv-coach-body">พลิกการ์ดแล้วดูว่านึกได้ครบไหม — กลุ่มยา · ข้อบ่งใช้ · ขนาดผู้ใหญ่</p>
        </template>

        <template v-else>
          <div class="sv-coach-ico"><Emoji char="🎯" /></div>
          <div class="sv-coach-title">ตอบตามจริง</div>
          <p class="sv-coach-body">ปุ่มที่กดเป็นตัวกำหนดว่าการ์ดใบนี้จะกลับมาให้ทบทวนเมื่อไหร่ · ตอบเกินจริงตอนนี้ = ไปลืมเอาตอนสอบ</p>
        </template>

        <button class="sv-start" @click="coachStep < 3 ? coachStep++ : finishCoach()">
          {{ coachStep < 3 ? 'ต่อไป →' : (coachThenStart ? 'เริ่มทบทวนเลย' : 'เข้าใจแล้ว') }}
        </button>
        <button class="sv-coach-skip" @click="finishCoach()">ข้ามไปก่อน</button>
      </div>
    </template>

    <!-- ── REVIEW ── -->
    <template v-else-if="mode === 'review'">
      <div class="sv-rev-top">
        <button class="sv-quit" @click="endSession">✕</button>
        <div class="sv-rev-bar"><div class="sv-rev-fill" :style="{ width: revPct + '%' }"></div></div>
        <span class="sv-rev-count">{{ doneInSession }}/{{ sessionTotal }}</span>
      </div>

      <div class="sv-card" :class="{ flipped }" @click="flipCard">
        <div class="sv-card-tag">{{ flipped ? 'เฉลย' : 'ตัวยา' }}</div>
        <div class="sv-card-front">{{ current?.n }}</div>
        <template v-if="flipped">
          <div class="sv-card-divider"></div>
          <div class="sv-card-back">{{ current?.a }}</div>
          <div class="sv-card-detail">
            <div class="sv-detail-row"><span class="sv-detail-k"><Emoji char="💊" /> ข้อบ่งใช้</span><span class="sv-detail-v">{{ current?.ind }}</span></div>
            <div class="sv-detail-row"><span class="sv-detail-k"><Emoji char="📐" /> ขนาด (ผู้ใหญ่)</span><span class="sv-detail-v">{{ current?.dose }}</span></div>
          </div>
          <button class="sv-report" @click.stop="openReport(current)"><Emoji char="🚩" /> แจ้งข้อมูลผิด</button>
        </template>
        <div v-else class="sv-recall">
          <div class="sv-recall-lead">ลองนึกให้ได้ก่อนเปิด</div>
          <div class="sv-recall-items">กลุ่มยา · ข้อบ่งใช้ · ขนาดผู้ใหญ่</div>
          <div class="sv-card-hint">แตะเพื่อดูเฉลย</div>
        </div>
      </div>

      <div v-if="flipped" class="sv-grade-wrap">
        <div class="sv-grade-note">ตอบตามจริง — ปุ่มที่เลือกกำหนดว่าการ์ดนี้จะกลับมาเมื่อไหร่</div>
        <div class="sv-grades">
          <button class="sv-grade again" @click="grade(1)"><b>ลืม</b><i>นึกไม่ออก</i><small>&lt; 1 วัน</small></button>
          <button class="sv-grade hard"  @click="grade(3)"><b>ยาก</b><i>ต้องคิดนาน</i><small>{{ preview(3) }}</small></button>
          <button class="sv-grade good"  @click="grade(4)"><b>จำได้</b><i>นึกออกปกติ</i><small>{{ preview(4) }}</small></button>
          <button class="sv-grade easy"  @click="grade(5)"><b>ง่าย</b><i>ตอบได้ทันที</i><small>{{ preview(5) }}</small></button>
        </div>
      </div>
      <div v-else class="sv-flip-spacer">เปิดเฉลยก่อน แล้วค่อยเลือกว่านึกได้แค่ไหน</div>
    </template>

    <!-- ── DONE ── -->
    <template v-else-if="mode === 'done'">
      <div class="sv-done">
        <div class="sv-done-emoji"><Emoji char="🎓" /></div>
        <div class="sv-done-title">จบรอบทบทวน!</div>
        <div class="sv-done-line">ทบทวนไป <b>{{ sessionTotal }}</b> ใบ · จำได้ <b>{{ sessionCorrect }}</b> ใบ</div>
        <div v-if="sessionCoins" class="sv-done-coins">+{{ sessionCoins.toLocaleString() }} <Emoji char="🪙" /></div>
        <button class="sv-start" @click="mode = 'home'">กลับหน้าหลัก</button>
      </div>
    </template>

    <!-- ── REPORT modal ── — Teleport ไป body: #main-content stacking context, z-index สู้ #bottom-nav ไม่ได้ (ดู CLAUDE.md) -->
    <Teleport to="body">
    <div v-if="reportOpen" class="sv-rep-ov" @click.self="reportOpen = false">
      <div class="sv-rep-box">
        <div class="sv-rep-head">
          <span><Emoji char="🚩" /> แจ้งข้อมูลผิด</span>
          <button class="sv-rep-x" @click="reportOpen = false">✕</button>
        </div>
        <div class="sv-rep-drug">{{ reportTarget?.n }} — {{ reportTarget?.a }}</div>
        <textarea
          v-model="reportText"
          :maxlength="LIMITS.report"
          class="sv-rep-input"
          rows="4"
          placeholder="ระบุสิ่งที่ผิด/ควรแก้ เช่น ขนาดยา ข้อบ่งใช้ หรือกลุ่มยาไม่ตรง…"
        ></textarea>
        <button class="sv-rep-send" :disabled="!reportText.trim() || reportBusy" @click="sendReport">
          {{ reportBusy ? 'กำลังส่ง…' : 'ส่งรายงาน' }}
        </button>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<script setup>
import FocusEntry from '../components/focus/FocusEntry.vue'
import BackButton from '../components/shared/BackButton.vue'
import GlobalSearchPanel from '../components/search/GlobalSearchPanel.vue'
import { useEscapeKey } from '../composables/useEscapeKey.js'
import Emoji from '../components/shared/Emoji.vue'
import HelpButton from '../components/help/HelpButton.vue'
import QuizModeCard from '../components/study/QuizModeCard.vue'
import SummaryLibrary from '../components/study/SummaryLibrary.vue'
import { SUMMARIES } from '../data/summaryIndex.js'
import { ref, computed, onUnmounted } from 'vue'
import { increment, addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db, PLE_CC_DATE } from '../firebase/config.js'
import { dayKey } from '../utils/dailyChallenge.js'
import { useAuthStore } from '../stores/auth.js'
import { useRouter } from 'vue-router'
import { useAppConfig } from '../composables/useAppConfig.js'
import { isFeatureOpen } from '../utils/featureFlags.js'
import { useToast } from '../composables/useToast.js'
import { bumpGlobalStat } from '../composables/useGlobalStats.js'
import { DRUGS } from '../data/index.js'
import { sm2Update, newSrsCard } from '../utils/sm2.js'
import { dueCount as qcardsDueCount } from '../utils/srsQuestions.js'   // ชนกับ dueCount ของแฟลชการ์ดตัวยาด้านล่าง
import { cleanText, LIMITS } from '../utils/text.js'
import { axisStats, suggestAxes, MIN_ANSWERED } from '../utils/practiceStats.js'

const authStore = useAuthStore()
const { toast } = useToast()

import { examFestMulti } from '../utils/examFest.js'
const X2 = examFestMulti() > 1 ? 'เหรียญ ×2' : ''   // 📚 ป้ายหายเองหลัง 31 ธ.ค.
const DECK = DRUGS
const NEW_PER_SESSION = 5
const MATURE_DAYS = 21
const COIN_PER_CARD = 5 * examFestMulti()   // 📚 เทศกาลสอบ ×2 ถึงสิ้น ธ.ค.
const STUDY_DAILY_CAP = 150 * examFestMulti()  // เพดานเหรียญจากการทบทวน/วัน (กันฟาร์ม "ฝึกอิสระ" วนไม่จำกัด)

// ── persistent SRS state: userData.study.cards keyed by drug name ──
const study = computed(() => authStore.userData?.study || { cards: {} })
const cards = computed(() => study.value.cards || {})

// ── กองข้อสอบที่เคยตอบผิด (คนละกองกับแฟลชการ์ดตัวยา) — นับจาก user doc ที่โหลดอยู่แล้ว = 0 reads ──
const redoDue = computed(() => qcardsDueCount(study.value.qcards, Date.now()))
const redoSubtitle = computed(() => redoDue.value
  ? `ครบกำหนดทบทวน ${redoDue.value} ข้อ · ตอบใหม่จนถูก 3 ครั้งติดแล้วหลุดกอง`
  : 'ยังไม่มีข้อค้าง — ตอบผิดเมื่อไหร่จะเก็บมาที่นี่')

const isDue = (c) => (c?.nextReviewDate || 0) <= Date.now()
const dueList   = computed(() => DECK.filter(d => cards.value[d.n] && isDue(cards.value[d.n])))
const newList   = computed(() => DECK.filter(d => !cards.value[d.n]))
const dueCount  = computed(() => dueList.value.length)
const newCount  = computed(() => newList.value.length)
const seenCount = computed(() => DECK.filter(d => cards.value[d.n]).length)
const seenPct   = computed(() => Math.round((seenCount.value / DECK.length) * 100))
const masteredCount = computed(() =>
  DECK.filter(d => (cards.value[d.n]?.interval || 0) >= MATURE_DAYS).length
)
const queueSize = computed(() => dueCount.value + Math.min(newCount.value, NEW_PER_SESSION))

// ── แท็บหน้าหลัก (ข้อสอบ | แฟลชการ์ด) — จำแท็บล่าสุดไว้ในเครื่อง (ของสะดวกล้วน อ่าน/เขียนพังก็ไม่เป็นไร) ──
// ── 4 ประตู (3 ต.ค. 2026) — เปิดหน้ามาเจอหน้าแรกเสมอ · ?tab=sum|tool|… (ปุ่มย้อนจากหน้าอ่านสรุป/เครื่องคำนวณ) พากลับเข้าประตูเดิม ──
const tab = ref((location.hash.match(/[?&]tab=(quiz|sum|flash|tool)/) || [])[1] || 'home')
const search = ref('')
const router = useRouter()
const { rawConfig } = useAppConfig()
// ฐานข้อมูลยา — ปิดด้วย flag drugDbOpen (แอดมินเห็นก่อน) · คนอื่นเห็นป้าย Coming soon
const drugDbOpen = computed(() => isFeatureOpen(rawConfig.value, 'drugDbOpen', { isAdmin: authStore.isAdmin }))
function openDoor(t) { if (t === 'cc2') { router.push('/study/cc2'); return } if (t === 'drug') { router.push('/study/drugs'); return } if (t === 'stats') { router.push('/me'); return } if (t === 'daily') { router.push('/daily'); return } tab.value = t; search.value = ''; document.getElementById('main-content')?.scrollTo?.(0, 0) }
const daysLeft = Math.max(0, Math.ceil((new Date(PLE_CC_DATE).getTime() - Date.now()) / 86400000))
const playedToday = computed(() => authStore.userData?.dc?.last === dayKey())
const savedN = computed(() => Object.keys(authStore.userData?.study?.saved || {}).length)
const DOORS = computed(() => [
  { key: 'daily', emoji: '🌅', title: 'ข้อสอบประจำวัน', sub: playedToday.value ? 'เล่นแล้ว · ดูอันดับ' : '5 ข้อวันละรอบ · ลุ้นท็อป 10', badge: playedToday.value ? 0 : 'ใหม่' },
  { key: 'quiz',  emoji: '📝', title: 'ข้อสอบ',      sub: 'ทั่วไป · จำลองสอบ · Time Attack · ข้อที่ผิด', badge: redoDue.value || 0 },
  { key: 'cc2',   emoji: '🩺', title: 'CC2 OSPE', sub: 'คลังเคส · ซ้อม 16 สถานี · ซ้อมคู่กับเพื่อน', badge: 'ใหม่' },
  { key: 'sum',   emoji: '📚', title: 'สรุป',        sub: 'สรุปโรคจากเพื่อน RxTU10', badge: 0 },
  { key: 'flash', emoji: '🧠', title: 'แฟลชการ์ด',   sub: `ทบทวนกลุ่มยา ${DECK.length} ตัว`, badge: queueSize.value || 0 },
  { key: 'tool',  emoji: '🧮', title: 'เครื่องคำนวณ', sub: 'CrCl · ยาน้ำเด็ก', badge: 0 },
  { key: 'stats', emoji: '📊', title: 'ผลฝึกของฉัน', sub: 'หมวดไหนแม่น หมวดไหนควรฝึก · ข้อที่ผิดบ่อย', badge: 0 },
  { key: 'drug',  emoji: '💊', title: 'ฐานข้อมูลยา', sub: 'ข้อมูลยาภาษาไทย จากฐานข้อมูล DailyMed (US FDA)', badge: 0, soon: !drugDbOpen.value },
])
const doorOf = (k) => DOORS.value.find(d => d.key === k) || DOORS.value[0]
const pick = (...keys) => keys.map(k => doorOf(k))
const PRACTICE = computed(() => pick('quiz', 'cc2'))   // ป้ายเลขบนข้อสอบ = ข้อที่ผิดรอทบทวน (แถบทำวันนี้ถูกถอดแล้ว 20 พ.ย.)
const READ = computed(() => pick('sum', 'drug', 'tool').map(d => ({ ...d, ...READ_TILE[d.key] })))
const READ_TILE = {
  sum: { tile: `${SUMMARIES.filter(x => x.ready).length} เรื่อง` },
  drug: { short: 'ฐานข้อมูลยา', tile: 'DailyMed' },
  tool: { short: 'คำนวณ', tile: 'CrCl · เด็ก' },
}
// สรุปผลฝึกบรรทัดเดียว: หมวดแม่นสุด · หมวดควรฝึก (0 reads — study.gs)
const statLine = computed(() => {
  const rows = axisStats(authStore.userData?.study?.gs).filter(r => r.t >= MIN_ANSWERED)
  if (!rows.length) return ''
  const best = rows.reduce((a, b) => (b.pct > a.pct ? b : a))
  const weak = suggestAxes(rows, 1)[0]
  const parts = [`แม่น ${best.label} ${best.pct}%`]
  if (weak && weak.key !== best.key) parts.push(`ควรฝึก ${weak.label} ${weak.pct}%`)
  return parts.join(' · ')
})
const TOOLS = [
  { emoji: '🧮', title: 'คำนวณ CrCl', sub: 'Cockcroft-Gault · ใส่ส่วนสูงได้ IBW/AdjBW', to: '/study/crcl' },
  { emoji: '👶', title: 'ขนาดยาน้ำเด็ก', sub: 'ใส่น้ำหนัก ได้ขนาดเป็น mL ต่อครั้ง · 19 ยา', to: '/study/ped-dose' },
  { emoji: '⚖️', title: 'IBW / ABW / BMI / BSA', sub: 'เร็วๆ นี้', to: null },
  { emoji: '💉', title: 'IV rate + แปลง mEq', sub: 'เร็วๆ นี้', to: null },
]
// ค้นหาข้ามทุกประตู: โหมดข้อสอบ · เครื่องคำนวณ · ชื่อเรื่องสรุป (ชื่อ+ผู้จัดทำ) · แฟลชการ์ด
const SEARCH_ITEMS = [
  { key: 'm-quiz', emoji: '📝', title: 'ข้อสอบทั่วไป', sub: 'ข้อสอบ', to: '/quiz', words: 'quiz ข้อสอบ ทั่วไป' },
  { key: 'm-zen', emoji: '♾️', title: 'Zen', sub: 'ข้อสอบ', to: '/quiz?mode=zen', words: 'zen เซน' },
  { key: 'm-exam', emoji: '📋', title: 'จำลอง ExamPod (Monk)', sub: 'ข้อสอบ', to: '/quiz?mode=exam', words: 'จำลอง สอบจริง exampod mock exam' },
  { key: 'm-redo', emoji: '🔁', title: 'กองข้อผิดรวม', sub: 'ข้อสอบ', to: '/quiz?mode=redo', words: 'ผิด redo ทบทวน' },
  { key: 'm-ta', emoji: '⏱️', title: 'Time Attack', sub: 'ข้อสอบ', to: '/study/time-attack', words: 'time attack จับเวลา' },
  { key: 'm-flash', emoji: '🧠', title: 'แฟลชการ์ด', sub: 'ทบทวนกลุ่มยา', door: 'flash', words: 'flash แฟลช การ์ด กลุ่มยา' },
  ...TOOLS.map(t => ({ key: 't-' + t.title, emoji: t.emoji, title: t.title, sub: 'เครื่องคำนวณ' + (t.to ? '' : ' · เร็วๆ นี้'), to: t.to, off: !t.to, words: 'คำนวณ calculator ped pediatric เด็ก dose' })),
  ...SUMMARIES.map(x => ({ key: 's-' + x.id, emoji: '📖', title: x.title, sub: x.ready ? `สรุป · โดย ${x.authors.join(', ') || '-'}` : 'สรุป · กำลังดำเนินการ', to: x.ready ? `/study/summary/${x.id}` : null, off: !x.ready, words: x.authors.join(' ') })),
]
const results = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return []
  return SEARCH_ITEMS.filter(r => `${r.title} ${r.words}`.toLowerCase().includes(q))
    .sort((a, b) => (a.off ? 1 : 0) - (b.off ? 1 : 0)).slice(0, 20)
})

const QUICK_SIZE = 10               // รอบสั้น "มีเวลาน้อย"
const SEC_PER_CARD = 12             // เวลาเฉลี่ยต่อใบ (นึก+พลิก+ให้คะแนน) ใช้โชว์ประมาณการเท่านั้น
const estMin = (n) => Math.max(1, Math.round(n * SEC_PER_CARD / 60))
const DONUT_R = 63
const DONUT_C = 2 * Math.PI * DONUT_R

// ── session state ──
const mode = ref('home')          // home | coach | review | done
const queue = ref([])             // array of drug names left to review
const flipped = ref(false)
const sessionTotal = ref(0)
const sessionCorrect = ref(0)
const sessionCoins = ref(0)
const rewarded = ref(new Set())   // card ids already rewarded this session

// พลิกการ์ดดูเฉลย — รวบยอดในเครื่องแล้วยิงเข้า Firestore ทีเดียวตอนจบ session
// (เดิมยิงทุกครั้งที่พลิก — session ยาวๆ 30+ ใบ = 30+ write เข้า doc เดียวกับควิซ/PvP)
// พลิกซ้ำใบเดิมก็นับ ไม่ dedupe — เลขรวมเท่าเดิม แค่เปลี่ยนจังหวะที่ยิงออกไป
let pendingFlips = 0
function flipCard() {
  if (flipped.value) return
  flipped.value = true
  pendingFlips++
}
function flushFlips() {
  if (pendingFlips > 0) {
    bumpGlobalStat('flashcardFlips', pendingFlips)
    pendingFlips = 0
  }
}
onUnmounted(flushFlips)   // เผื่อออกจากหน้านี้กลางคันโดยไม่กดปุ่ม ✕ (เช่นกดเมนูล่างออกไป)

const coachStep = ref(1)          // 1..3
const coachThenStart = ref(false) // จบจอสอนแล้วเข้าเซสชันต่อไหม (ครั้งแรกเท่านั้น · เปิดดูซ้ำ = กลับหน้าหลัก)

// เข้าเซสชันปกติ — คนที่ยังไม่เคยเห็นวิธีใช้ ให้ดูจอสอนก่อนแล้วค่อยเข้าเซสชันต่อ
// limit = รอบสั้น (null = ทั้งคิว)
let pendingLimit = null
function beginReview(limit = null) {
  pendingLimit = limit
  if (!authStore.userData?.seenStudyCoach) {
    coachStep.value = 1
    coachThenStart.value = true
    mode.value = 'coach'
    return
  }
  startSession(false, limit)
}

// เปิดดูวิธีใช้ซ้ำจากหน้าหลัก — จบแล้วกลับหน้าหลัก ไม่เข้าเซสชัน
function openCoach() {
  coachStep.value = 1
  coachThenStart.value = false
  mode.value = 'coach'
}

// จบ/ข้ามจอสอน — ประทับ flag ครั้งเดียว แล้วไปต่อตามเส้นทางที่มา
async function finishCoach() {
  const wasFirstRun = coachThenStart.value
  if (wasFirstRun) {
    startSession(false, pendingLimit)
    if (mode.value === 'coach') mode.value = 'home'   // คิวว่างระหว่างเปิดจอสอน → อย่าค้างบนจอสอน
  }
  else mode.value = 'home'
  if (!authStore.userData?.seenStudyCoach) {
    await authStore.patchUser({ seenStudyCoach: true }, { seenStudyCoach: true })
  }
}

const current = computed(() => DECK.find(d => d.n === queue.value[0]) || null)
const doneInSession = computed(() => sessionTotal.value - queue.value.length)
const revPct = computed(() => sessionTotal.value ? Math.round((doneInSession.value / sessionTotal.value) * 100) : 0)

function shuffle(arr) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] }
  return a
}

function startSession(free = false, limit = null) {
  let ids
  if (free) {
    ids = shuffle(DECK.map(d => d.n)).slice(0, 20)
  } else {
    const due = shuffle(dueList.value.map(d => d.n))
    const fresh = shuffle(newList.value.map(d => d.n)).slice(0, NEW_PER_SESSION)
    ids = [...due, ...fresh]
    if (limit) ids = ids.slice(0, limit)   // ครบกำหนดมาก่อนใบใหม่เสมอ · ที่เหลือยังครบกำหนดอยู่ พรุ่งนี้มาต่อ
  }
  if (!ids.length) return
  queue.value = ids
  sessionTotal.value = ids.length
  sessionCorrect.value = 0
  sessionCoins.value = 0
  rewarded.value = new Set()
  flipped.value = false
  pendingFlips = 0
  mode.value = 'review'
}

// human label for the next interval at a given quality (preview on buttons)
function preview(q) {
  const c = cards.value[current.value?.n] || newSrsCard(current.value?.n)
  const { interval } = sm2Update(c, q)
  if (interval <= 1) return '1 วัน'
  if (interval < 30) return `${interval} วัน`
  const m = Math.round(interval / 30)
  return `${m} เดือน`
}

async function grade(q) {
  const drug = current.value
  if (!drug) return
  const id = drug.n
  const prev = cards.value[id] || newSrsCard(id)
  const u = sm2Update(prev, q)
  const updated = {
    cardId: id,
    easeFactor: u.easeFactor,
    interval: u.interval,
    repetitions: u.repetitions,
    nextReviewDate: u.nextReviewDate.getTime(),   // store as epoch ms
    lapses: (prev.lapses || 0) + (q < 3 ? 1 : 0),
    totalReviews: (prev.totalReviews || 0) + 1,
    lastReviewDate: Date.now(),
  }

  // first time this card is graded in the session → reward (daily-capped) + count
  let reward = 0
  let dailyTotal = null
  let reviewedInc = 0
  const today = new Date().toISOString().slice(0, 10)
  if (!rewarded.value.has(id)) {
    rewarded.value.add(id)
    reviewedInc = 1
    const earnedToday = authStore.userData?.studyCoinDate === today ? (authStore.userData?.studyCoinsToday || 0) : 0
    reward = Math.max(0, Math.min(COIN_PER_CARD, STUDY_DAILY_CAP - earnedToday))
    dailyTotal = earnedToday + reward
    sessionCoins.value += reward
    if (q >= 3) sessionCorrect.value++
  }

  // advance queue: drop the card; if forgotten, requeue near the end to relearn
  const rest = queue.value.slice(1)
  queue.value = q < 3 ? [...rest, id] : rest
  flipped.value = false

  const newCards = { ...cards.value, [id]: updated }
  await commit(newCards, reward, today, dailyTotal, reviewedInc)

  if (!queue.value.length) finishSession()
}

function finishSession() {
  mode.value = 'done'
  flushFlips()
  if (sessionCoins.value) toast(`ทบทวนจบ +${sessionCoins.value}🪙`, 'success')
}

function endSession() {
  if (queue.value.length && doneInSession.value > 0) finishSession()
  else { flushFlips(); mode.value = 'home' }
}

async function commit(newCards, reward, today, dailyTotal, reviewedInc = 0) {
  const newStudy = { ...study.value, cards: newCards, lastStudied: Date.now() }
  const optimistic = { study: newStudy }
  // dot-path เท่านั้น — ส่ง study ทั้งก้อนจะทับ study.qcards / study.cc2 ที่หน้าอื่นเพิ่งเขียน (11 พ.ย. 2026)
  const patch = { 'study.cards': newCards, 'study.lastStudied': newStudy.lastStudied }
  if (reward) {
    optimistic.coins = (authStore.userData?.coins || 0) + reward
    optimistic.studyCoinDate = today
    optimistic.studyCoinsToday = dailyTotal
    patch.coins = increment(reward)
    patch.studyCoinDate = today
    patch.studyCoinsToday = dailyTotal
  }
  if (reviewedInc > 0) {
    optimistic.studyReviewedTotal = (authStore.userData?.studyReviewedTotal || 0) + reviewedInc
    patch.studyReviewedTotal = increment(reviewedInc)
  }
  const ok = await authStore.patchUser(optimistic, patch)
  if (!ok) toast('บันทึกการทบทวนไม่สำเร็จ', 'error')
}

// ── report wrong drug data → Firestore `drugReports` (admin reviews later) ──
const reportOpen = ref(false)
useEscapeKey(reportOpen, () => { reportOpen.value = false })
const reportTarget = ref(null)
const reportText = ref('')
const reportBusy = ref(false)

function openReport(drug) {
  reportTarget.value = drug
  reportText.value = ''
  reportOpen.value = true
}

async function sendReport() {
  const note = cleanText(reportText.value, LIMITS.report)
  const d = reportTarget.value
  if (!note || !d || reportBusy.value) return
  reportBusy.value = true
  try {
    await addDoc(collection(db, 'drugReports'), {
      drug: d.n,
      currentClass: d.a,
      currentInd: d.ind || null,
      currentDose: d.dose || null,
      note,
      reporterUid: authStore.currentUser?.uid || null,
      reporterName: authStore.userData?.nickname || authStore.userData?.name || null,
      status: 'open',
      ts: serverTimestamp(),
    })
    reportOpen.value = false
    toast('ส่งรายงานแล้ว ขอบคุณที่ช่วยตรวจสอบ 🙏', 'success')
  } catch (e) {
    console.error('[drugReport]', e)
    toast('ส่งรายงานไม่สำเร็จ', 'error')
  } finally {
    reportBusy.value = false
  }
}
</script>

<style scoped>
.sv-daily { width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px 14px; margin: 0 0 14px; border: var(--bw) solid var(--line); border-radius: 18px;
  background: linear-gradient(120deg, #ffe7c2, #ffd3e2 60%, #e3e6ff); box-shadow: var(--pop); font: inherit; color: var(--ink); text-align: left; cursor: pointer; }
.sv-daily:active { transform: translateY(1px); }
.sv-daily.done { background: linear-gradient(120deg, #fff4e3, #fbe9f0 60%, #eef0ff); }
.sv-daily-em { font-size: 1.9rem; line-height: 1; flex: none; }
.sv-daily-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.sv-daily-t b { font-size: 1rem; font-weight: 800; }
.sv-daily-t small { font-size: .74rem; color: var(--muted); font-weight: 700; }
.sv-daily-go { flex: none; font-size: .8rem; font-weight: 800; color: #fff; background: #f08a4b; border-radius: 999px; padding: 6px 12px; }
.sv-daily.done .sv-daily-go { background: #fff; color: var(--primary-dark); border: var(--bw) solid var(--line); }
.sv-head { margin-bottom: 14px; }
.sv-head-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.sv-title { font-family: var(--font-display); font-weight: 400; font-size: 1.5rem; color: var(--ink); line-height: 1.1; }
.sv-sub { font-size: .7rem; color: rgba(0,0,0,.45); margin-top: 2px; }
.sv-empty { text-align: center; color: rgba(0,0,0,.4); padding: 36px 0; font-size: .85rem; }

/* home */
/* ── 4 ประตู (3 ต.ค. 2026) ── */
.sv-search { width: 100%; box-sizing: border-box; padding: 11px 14px; border: var(--bw) solid var(--line); border-radius: 14px; font: inherit; font-size: .9rem; background: #fff; margin-bottom: 12px; }
.sv-doors { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.sv-door { position: relative; display: flex; flex-direction: column; justify-content: space-between; gap: 14px; min-height: 140px; padding: 16px 14px; border: var(--bw) solid var(--line); border-radius: 20px; box-shadow: var(--pop); text-align: left; font: inherit; color: var(--ink); cursor: pointer; transition: transform .12s; }
.sv-door:active { transform: translateY(1px); }
.sv-door:focus-visible, .sv-back:focus-visible, .sv-res:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.d-quiz { background: var(--primary-light); } .d-sum { background: var(--accent-light); } .d-flash { background: var(--mint-light); } .d-tool { background: #fff6e0; }
.d-daily, .d-stats { grid-column: 1 / -1; min-height: 0; flex-direction: row; align-items: center; justify-content: flex-start; }
.d-stats { background: #f3efff; }
.d-daily { background: linear-gradient(135deg, #fff4d6, #ffe3ec); }
.d-drug { background: #eef3f7; }
.sv-door.soon { cursor: default; opacity: .7; }
.sv-door.soon:active { transform: none; }
.sv-door-soon { position: absolute; top: 10px; right: 10px; padding: 1px 8px; border-radius: 999px; background: var(--ink); color: #fff; font-size: .7rem; font-weight: 700; letter-spacing: .02em; }
.sv-door-em { font-size: 2.1rem; line-height: 1; }
.sv-door-t { display: flex; flex-direction: column; gap: 2px; }
.sv-door-t b { font-size: 1.05rem; }
.sv-door-t small { font-size: .74rem; color: var(--muted); line-height: 1.35; }
/* ── จัดกลุ่ม 11 พ.ย. 2026 ── */
.sv-sec-h { font-size: .8rem; font-weight: 800; color: var(--muted); margin: 16px 2px 8px; }
.sv-today .sv-sec-h { margin-top: 0; }
.sv-today { background: linear-gradient(135deg, var(--primary-light), var(--accent-light)); border: var(--bw) solid var(--line); border-radius: 18px; box-shadow: var(--pop); padding: 12px; }
.sv-today-list { display: flex; flex-direction: column; gap: 6px; }
.sv-days { font-weight: 600; margin-left: 4px; }
.sv-today-row, .sv-stats { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; border: none; border-radius: 12px; background: #fff; font: inherit; color: var(--ink); text-align: left; cursor: pointer; }
.sv-today-row:focus-visible, .sv-stats:focus-visible, .sv-today-free:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.sv-today-em, .sv-stats-em { font-size: 1.5rem; line-height: 1; }
.sv-today-t, .sv-stats-t { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.sv-today-t b, .sv-stats-t b { font-size: .9rem; }
.sv-today-t small, .sv-stats-t small { font-size: .72rem; color: var(--muted); line-height: 1.35; }
.sv-today-go { font-size: 1.3rem; color: var(--primary-dark); }
.sv-today-clear { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: .86rem; font-weight: 700; }
.sv-today-free { border: var(--bw) solid var(--line); background: var(--mint-light); border-radius: 999px; padding: 6px 12px; font: inherit; font-size: .78rem; font-weight: 700; cursor: pointer; color: var(--ink); }
.sv-doors.small { grid-template-columns: repeat(3, 1fr); gap: 8px; }
.sv-doors.small .sv-door { min-height: 0; padding: 14px 8px 12px; gap: 8px; align-items: center; text-align: center; border-radius: 16px; }
.sv-doors.small .sv-door-em { font-size: 1.7rem; }
.sv-doors.small .sv-door-t b { font-size: .86rem; }
.sv-doors.small .sv-door-soon { top: -8px; right: 50%; transform: translateX(50%); white-space: nowrap; }
.d-cc2 { background: #ffeef3; }
.sv-stats { margin-top: 14px; background: #f3efff; border: var(--bw) solid var(--line); border-radius: 16px; box-shadow: var(--pop); padding: 12px 14px; }
.sv-door-badge { position: absolute; top: 10px; right: 10px; min-width: 22px; padding: 1px 7px; border-radius: 999px; background: #ef4444; color: #fff; font-size: .72rem; font-weight: 800; text-align: center; }
.sv-results { display: flex; flex-direction: column; gap: 6px; }
.sv-res { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: #fff; border: var(--bw) solid var(--line); border-radius: 12px; text-decoration: none; color: var(--ink); font: inherit; text-align: left; cursor: pointer; }
.sv-res.off { opacity: .55; cursor: default; }
.sv-res-em { font-size: 1.3rem; }
.sv-res-t { display: flex; flex-direction: column; min-width: 0; }
.sv-res-t b { font-size: .88rem; }
.sv-res-t small { font-size: .72rem; color: var(--muted); }
.sv-res-none { text-align: center; color: var(--muted); font-size: .84rem; padding: 16px; }
.sv-doorhead { display: flex; align-items: center; gap: 8px; font-size: 1.05rem; font-weight: 800; margin-bottom: 12px; }
.sv-back { all: unset; cursor: pointer; font-size: 1.6rem; line-height: 1; padding: 0 6px 2px 0; color: var(--ink); }
.sv-feat { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; padding: 14px; border-radius: 18px; background: linear-gradient(120deg, var(--primary), var(--primary-2)); color: #fff; text-decoration: none; box-shadow: var(--pop); }
.sv-feat-em { font-size: 1.9rem; }
.sv-feat-t { flex: 1; display: flex; flex-direction: column; }
.sv-feat-t b { font-size: .95rem; }
.sv-feat-t small { font-size: .74rem; opacity: .92; }
.sv-feat-go { font-size: .8rem; font-weight: 800; background: #fff; color: var(--primary-dark); border-radius: 10px; padding: 5px 10px; white-space: nowrap; }
.sv-modes { display: flex; flex-direction: column; gap: 10px; margin-bottom: 4px; }
/* ── แท็บ ข้อสอบ | แฟลชการ์ด ── */

/* ── แท็บแฟลชการ์ด ── */
.sv-flash { background: #fff; border: var(--bw) solid var(--line); border-radius: 20px; box-shadow: var(--pop); padding: 18px 16px; text-align: center; }
.sv-intro { margin: 0 0 14px; font-size: .8rem; line-height: 1.5; color: var(--muted); background: var(--primary-light); border-radius: 12px; padding: 10px 12px; text-align: left; }
.sv-donut { position: relative; width: 150px; height: 150px; margin: 0 auto 12px; }
.sv-donut svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.sv-donut-bg { fill: none; stroke: rgba(43,53,80,.08); stroke-width: 12; }
.sv-donut-fg { fill: none; stroke: var(--mint); stroke-width: 12; stroke-linecap: round; transition: stroke-dashoffset .5s; }
.sv-donut-c { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.sv-donut-c b { font-size: 1.8rem; line-height: 1; font-variant-numeric: tabular-nums; }
.sv-donut-c small { font-size: .72rem; color: var(--muted); margin-top: 3px; }
.sv-pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-bottom: 16px; }
.sv-pill { font-size: .72rem; font-weight: 700; padding: 3px 10px; border-radius: 999px; }
.sv-pill.due  { background: #ffe8ef; color: #b8326a; }
.sv-pill.new  { background: var(--primary-light); color: var(--primary-dark); }
.sv-pill.mast { background: var(--mint-light); color: #1f7a5c; }
.sv-start-sub { display: block; font-size: .72rem; font-weight: 600; opacity: .85; margin-top: 2px; }
.sv-start { width: 100%; border: var(--bw) solid var(--line); border-radius: 14px; padding: 16px; font-family: inherit; font-size: .95rem; font-weight: 800; color: #fff; background: var(--primary); box-shadow: var(--pop); cursor: pointer; transition: transform .12s, box-shadow .12s; }
.sv-start:active:not(:disabled) { transform: translate(2px,2px); box-shadow: 0 0 0 var(--ink); }
.sv-start:disabled { background: #cbd5e1; cursor: default; color: #fff; box-shadow: none; }
.sv-allclear { text-align: center; font-size: .7rem; color: rgba(0,0,0,.45); margin-top: 12px; }
.sv-freebtn { width: 100%; margin-top: 8px; border: 1px solid rgba(0,0,0,.12); background: #fff; border-radius: 12px; padding: 11px; font-family: inherit; font-size: .8rem; font-weight: 700; color: #475569; cursor: pointer; }
.sv-caphint { text-align: center; font-size: .7rem; color: rgba(0,0,0,.4); margin-top: 10px; }
.sv-howto { display: block; margin: 10px auto 0; background: none; border: none; font-family: inherit; font-size: .74rem; color: var(--primary); text-decoration: underline; cursor: pointer; padding: 6px; }
.sv-quizlink { display: flex; align-items: center; gap: 12px; margin-top: 18px; padding: 14px; border-radius: 16px; background: var(--primary-light); border: var(--bw) solid var(--line); box-shadow: var(--pop); text-decoration: none; transition: transform .12s, box-shadow .12s; }
.sv-quizlink:active { transform: translate(2px,2px); box-shadow: 0 0 0 var(--ink); }
.sv-quizlink-emoji { font-size: 1.6rem; }
.sv-quizlink-text { flex: 1; display: flex; flex-direction: column; }
.sv-quizlink-text b { font-size: .88rem; color: #3730a3; }
.sv-quizlink-text small { font-size: .7rem; color: var(--primary-2); }
.sv-quizlink-go { font-size: 1.4rem; color: var(--primary-2); }
/* ทางเข้าทีมวิชาการ — โทนอำพัน แยกจากปุ่มทำข้อสอบของนักศึกษา */
.sv-acadlink { background: #fff7ed; border-color: #b45309; margin-top: 10px; }
.sv-acadlink .sv-quizlink-text b { color: #9a3412; }
.sv-acadlink .sv-quizlink-text small,
.sv-acadlink .sv-quizlink-go { color: #c2680c; }

/* coach */
.sv-coach { background: #fff; border: var(--bw) solid var(--line); border-radius: 18px; box-shadow: var(--pop); padding: 22px 18px; text-align: center; margin-top: 10px; }
.sv-coach-dots { display: flex; gap: 6px; justify-content: center; margin-bottom: 14px; }
.sv-coach-dot { width: 7px; height: 7px; border-radius: 50%; background: rgba(0,0,0,.15); }
.sv-coach-dot.on { background: var(--primary); }
.sv-coach-ico { font-size: 2.4rem; margin-bottom: 6px; }
.sv-coach-title { font-family: var(--font-display); font-weight: 400; font-size: 1.25rem; color: var(--ink); margin-bottom: 8px; }
.sv-coach-body { font-size: .84rem; color: rgba(0,0,0,.65); line-height: 1.6; margin: 0 0 16px; }
.sv-coach-skip { background: none; border: none; color: var(--muted); font-size: .76rem; margin-top: 10px; padding: 8px; cursor: pointer; font-family: inherit; }

/* review */
.sv-rev-top { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
.sv-quit { border: none; background: rgba(0,0,0,.06); border-radius: 8px; width: 30px; height: 30px; cursor: pointer; flex-shrink: 0; font-size: .85rem; }
.sv-rev-bar { flex: 1; height: 7px; background: rgba(0,0,0,.08); border-radius: 999px; overflow: hidden; }
.sv-rev-fill { height: 100%; background: linear-gradient(90deg,var(--primary),var(--primary-2)); transition: width .3s; }
.sv-rev-count { font-size: .7rem; font-weight: 700; color: rgba(0,0,0,.5); flex-shrink: 0; }
.sv-card { background: #fff; border: var(--bw) solid var(--line); border-radius: 20px; box-shadow: var(--pop-lg); min-height: 240px; padding: 26px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; cursor: pointer; }
.sv-card.flipped { cursor: default; }
.sv-card-tag { font-size: .7rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--primary-2); background: #eef2ff; padding: 3px 10px; border-radius: 999px; }
.sv-card-front { font-size: 1.5rem; font-weight: 800; color: #1e293b; }
.sv-card-divider { width: 40px; height: 2px; background: rgba(0,0,0,.1); border-radius: 2px; }
.sv-card-back { font-size: 1.05rem; font-weight: 600; color: var(--primary-dark); }
.sv-card-detail { width: 100%; display: flex; flex-direction: column; gap: 8px; margin-top: 6px; }
.sv-detail-row { display: flex; flex-direction: column; gap: 2px; background: #f8fafc; border: 1px solid rgba(0,0,0,.05); border-radius: 10px; padding: 8px 11px; text-align: left; }
.sv-detail-k { font-size: .7rem; font-weight: 700; color: #64748b; }
.sv-detail-v { font-size: .78rem; color: #1e293b; line-height: 1.35; }
.sv-report { margin-top: 4px; border: none; background: none; color: #ef4444; font-family: inherit; font-size: .7rem; font-weight: 600; cursor: pointer; padding: 4px; }
.sv-report:active { opacity: .6; }
.sv-card-hint { font-size: .7rem; color: rgba(0,0,0,.35); margin-top: 4px; }
.sv-recall { display: flex; flex-direction: column; align-items: center; gap: 3px; }
.sv-recall-lead { font-size: .7rem; color: rgba(0,0,0,.45); }
.sv-recall-items { font-size: .8rem; font-weight: 800; color: var(--primary); line-height: 1.4; }
.sv-grades { display: grid; grid-template-columns: repeat(4,1fr); gap: 7px; }
.sv-grade { border: var(--bw) solid var(--line); border-radius: 12px; padding: 12px 4px; font-family: inherit; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 3px; color: #fff; box-shadow: var(--pop); transition: transform .1s, box-shadow .1s; }
.sv-grade:active { transform: translate(2px,2px); box-shadow: 0 0 0 var(--ink); }
.sv-grade b { font-size: .82rem; }
.sv-grade small { font-size: .7rem; opacity: .9; }
.sv-grade-wrap { margin-top: 16px; }
.sv-grade-note { font-size: .7rem; color: rgba(0,0,0,.5); text-align: center; margin-bottom: 7px; line-height: 1.4; }
.sv-grade i { font-style: normal; font-size: .7rem; opacity: .85; line-height: 1.25; }
.sv-grade.again { background: #ef4444; }
.sv-grade.hard  { background: #f59e0b; }
.sv-grade.good  { background: #22c55e; }
.sv-grade.easy  { background: #3b82f6; }
.sv-grade:active { transform: scale(.96); }
.sv-flip-spacer { margin-top: 18px; text-align: center; font-size: .7rem; color: rgba(0,0,0,.35); }

/* done */
.sv-done { text-align: center; padding: 30px 0; }
.sv-done-emoji { font-size: 3rem; }
.sv-done-title { font-size: 1.3rem; font-weight: 800; margin: 8px 0; }
.sv-done-line { font-size: .85rem; color: rgba(0,0,0,.6); margin-bottom: 6px; }
.sv-done-coins { font-size: 1.1rem; font-weight: 800; color: #d97706; margin-bottom: 20px; }
.sv-done .sv-start { max-width: 260px; margin: 0 auto; }

/* report modal */
.sv-rep-ov { position: fixed; inset: 0; z-index: 240; background: rgba(0,0,0,.5); display: flex; align-items: center; justify-content: center; padding: 18px; }
.sv-rep-box { background: #fff; width: 100%; max-width: 380px; border-radius: 18px; padding: 16px; max-height: 88vh; overflow-y: auto; }
.sv-rep-head { display: flex; justify-content: space-between; align-items: center; font-weight: 800; font-size: .92rem; margin-bottom: 10px; }
.sv-rep-x { border: none; background: rgba(0,0,0,.06); border-radius: 8px; width: 30px; height: 30px; cursor: pointer; }
.sv-rep-drug { font-size: .74rem; color: #475569; background: #f1f5f9; border-radius: 10px; padding: 8px 11px; margin-bottom: 10px; }
.sv-rep-input { width: 100%; box-sizing: border-box; border: 1px solid rgba(0,0,0,.12); border-radius: 12px; padding: 10px 12px; font-family: inherit; font-size: .82rem; resize: vertical; }
.sv-rep-input:focus { outline: 2px solid var(--primary-2)aa; border-color: transparent; }
.sv-rep-send { width: 100%; margin-top: 10px; border: none; border-radius: 12px; padding: 12px; font-family: inherit; font-size: .85rem; font-weight: 800; color: #fff; background: linear-gradient(135deg,#ef4444,#dc2626); cursor: pointer; }
.sv-rep-send:disabled { background: #cbd5e1; cursor: default; }
.sv-focus { margin-bottom: 10px; }
</style>

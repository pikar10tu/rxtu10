<template>
  <div class="tab-content">
    <div class="page-title me-pagetitle"><Emoji char="👤" /> ฉัน</div>

    <div v-if="!auth.isLoggedIn" class="me-empty">กรุณาเข้าสู่ระบบ</div>

    <template v-else>
      <!-- การ์ดโปรไฟล์: พื้นย้อมสีกรอบบ้าน (frameColor ของเลเวล) · ชื่อบ้าน · ทีมเฝ้าบ้าน · ตัวเลขหลัก -->
      <!-- 🏠 ฉากบ้านเป็นปกการ์ด อวาตาร์ยืนในฉาก (20 พ.ย. 2026 · พื้นการ์ดร้านตกแต่งเลิกแล้ว) · แตะอวาตาร์ = ห้องแต่งตัว -->
      <section class="me-card" :style="{ '--tier': tier.frameColor }">
      <ResidenceScene v-slot="{ headX, headY, k, compDx }" class="me-scene" :comp="compOpen && compProps.ckey ? compProps : null" :scene="myScene" :eq="myDoll" doll-to="/doll" label="อวาตาร์ของฉัน">
        <SceneCompanion v-if="compOpen" v-bind="compProps" to="/companion" :head-x="headX" :head-y="headY" :k="k" :dx="compDx" />
        <button type="button" class="place-tag me-place" :style="{ '--tier': sceneTier.frameColor }" @click="pickOpen = true"><Emoji :char="sceneTier.art" /> {{ sceneTier.tierName }} <b>›</b></button>
        <!-- 🪪 ป้ายชื่อลอยบนฟ้า (แบบ 1 เหมือนการ์ดโปรไฟล์ · user 20 พ.ย. 2026) -->
        <div class="me-plate">
          <div class="me-av-box">
            <CosFrame :id="myCos.f">
              <img class="me-avatar" :src="previewPhoto" alt="me" referrerpolicy="no-referrer" @error="(e) => fallbackAvatar(e, auth.userData?.nickname)" @click="pokeMirror" />
            </CosFrame>
            <button class="me-cam" aria-label="เปลี่ยนรูป" @click="fileEl?.click()"><Emoji char="📷" /></button>
            <input ref="fileEl" type="file" accept="image/*" hidden @change="onFile" />
          </div>
          <div class="me-plate-txt">
            <div class="me-nick"><CosName :name="auth.userData?.nickname || 'ฉัน'" :cos="myCos" /></div>
            <div class="me-chips">
              <button class="me-title" :class="{ empty: !auth.userData?.equipTitle }" @click="goTab('ach')">
                <TitlePill :label="auth.userData?.equipTitle ? titleLabel : 'เลือกฉายา'" icon="🎖️" :base="0.7" :fit="18" />
              </button>
              <span v-if="myTrack" class="me-chip" :style="{ background: myTrack[1] }">{{ myTrack[0] }}</span>
              <span v-if="myMbti" class="me-chip" :style="{ background: myMbti.color }"><Emoji :char="MBTI_ICON[myMbti.code]" /> {{ myMbti.code }}</span>
            </div>
          </div>
        </div>
      </ResidenceScene>
      <ResidenceSheet v-model:open="pickOpen" />
      <div class="me-hero">
        <!-- ปุ่มบันทึกต้องอยู่ใกล้รูป ไม่ใช่ในกล่อง "ข้อมูลติดต่อ" ที่พับอยู่ —
             เดิมเลือกรูปแล้วเห็นรูปเปลี่ยนบนจอ แต่หาปุ่มบันทึกไม่เจอ ⇒ รีเฟรชแล้วรูปเด้งกลับ -->
        <div v-if="newPhoto" class="me-photo-save">
          <button class="me-btn-sm on" :disabled="saving" @click="save">
            <template v-if="saving">กำลังบันทึก…</template>
            <template v-else><Emoji char="💾" /> บันทึกรูปนี้</template>
          </button>
          <button class="me-btn-sm ghost" :disabled="saving" @click="cancelPhoto">ยกเลิก</button>
        </div>
      </div>

      <MockScoreCard />
      <TeamPicker v-model:open="teamOpen" context="ทีมนี้ใช้ทั้งบุกและตั้งรับ" done-label="เสร็จ" @done="teamOpen = false" />

      <div class="me-stats">
        <div class="me-stat"><Emoji char="🪙" /><b>{{ (auth.userData?.coins || 0).toLocaleString() }}</b><small>เหรียญ</small></div>
        <div class="me-stat"><Emoji char="🐾" /><b>{{ (auth.userData?.pets || []).length }}</b><small>สัตว์เลี้ยง</small></div>
        <div class="me-stat"><Emoji char="🏅" /><b>{{ auth.userData?.achievementCount || 0 }}</b><small>ความสำเร็จ</small></div>
        <div class="me-stat"><Emoji char="⚔️" /><b>{{ (auth.userData?.pvp?.rating || 1000).toLocaleString() }}</b><small>แต้มประลอง</small></div>
      </div>
      <TagChips :member="auth.userData" class="me-tags" />
      </section>
      <!-- MBTI + ดวงของฉัน อยู่คู่กันด้านบนเสมอ (user 9 พ.ย. 2026) -->
      <MbtiPicker class="me-mbti-top" />
      <!-- ดวงของฉัน — ข้าง MBTI ด้านบนเสมอ (user 9 พ.ย. 2026) -->
      <HoroRow />

      <!-- แท็บ: ผลฝึก · ต่อสู้ (รวมท้าสู้กระชับมิตร) · ข่าวรุ่น · ความสำเร็จ — จำแท็บไว้ใน ?tab= กดย้อนกลับแล้วไม่เด้งกลับแท็บแรก -->
      <div ref="tabsEl" class="me-tabs" role="tablist">
        <button v-for="t in TABS" :key="t.k" class="me-tab" :class="{ on: tab === t.k }" role="tab" :aria-selected="tab === t.k" @click="tab = t.k">
          <Emoji :char="t.icon" /> {{ t.label }}
        </button>
      </div>
      <PracticeStats v-if="tab === 'stats'" class="me-panel" />
      <template v-else-if="tab === 'fight'">
        <!-- ทีมเฝ้าบ้านย้ายจากการ์ดหัวมาอยู่แท็บต่อสู้ (20 พ.ย. 2026) — การ์ดหัวเหลือแค่ตัวตน -->
        <!-- ทีมเฝ้าบ้าน + ปุ่มจัดทีม (เปิดแผ่นจัดทีมตัวเดียวกับหน้าเพ็ท/หอคอย/อารีน่า) -->
        <div class="me-guard">
          <span class="me-guard-cap">ทีมเฝ้าบ้าน</span>
          <span v-for="(g, i) in guard" :key="i" class="me-guard-pet"><Emoji :char="g" /></span>
          <span v-if="guardSup" class="me-guard-pet sup" title="ซัพพอร์ต" aria-label="ซัพพอร์ต"><Emoji :char="guardSup" /></span>
          <span v-if="!guard.length" class="me-guard-none">ยังไม่ได้จัด</span>
          <button class="me-guard-edit" @click="teamOpen = true"><Emoji char="⚙️" /> จัดทีม</button>
        </div>
        <PvpHistory start-open class="me-panel" @open="openProfile" />
      </template>
      <NewsBoard v-else-if="tab === 'news'" start-open class="me-panel" />
      <template v-else>
        <ShowcaseEditor ref="showcaseEl" :items="achItems" />
        <p class="me-ach-hint">แตะความสำเร็จเพื่อใช้เป็นฉายา หรือใส่ตู้โชว์</p>
        <AchievementGrid :items="achItems" owner class="me-panel" @pin="(id) => showcaseEl?.pick(id)" @unpin="unpin" />
      </template>
      <ProfileModal :member="profileOf" @close="profileOf = null" />

      <!-- เมนูรวมเป็นการ์ดเดียว (เดิมเป็นปุ่มแยกหลายก้อน) -->
      <nav class="me-menu" aria-label="เมนู">
        <RouterLink to="/quiz?view=history" class="me-link"><Emoji char="📝" /> ประวัติการทำข้อสอบ <span class="me-go">›</span></RouterLink>
        <RouterLink to="/fun-facts" class="me-link"><Emoji char="🌐" /> สถิติรวมทั้งเว็บ <span class="me-go">›</span></RouterLink>
        <!-- เปิด/ปิดเสียง — จำในเครื่องนี้ (localStorage) ไม่แตะ Firestore -->
        <button class="me-link me-sound" data-sfx="none" :aria-pressed="soundOn" @click="toggleSound">
          <Emoji :char="soundOn ? '🔊' : '🔇'" /> เสียงในเว็บ
          <span class="me-switch" :class="{ on: soundOn }" aria-hidden="true"><i></i></span>
        </button>
      </nav>

      <!-- MBTI ตั้งแล้ว = อยู่ล่างนี้ · ยังไม่ตั้ง = ขึ้นไปอยู่บนสุดใต้การ์ดโปรไฟล์ (user 25 ต.ค. 2026) -->

      <!-- ข้อมูลติดต่อ (งานธุรการ → พับเก็บล่าง) -->
      <details class="me-contact-fold">
        <summary><Emoji char="📞" /> ข้อมูลติดต่อ <span class="me-fold-go">›</span></summary>
        <div class="me-contact">
          <div class="me-crow"><span><Emoji char="📞" /></span><input v-model="phone" :maxlength="LIMITS.contact" class="me-input" placeholder="เบอร์โทร" /></div>
          <div class="me-crow"><span><Emoji char="📷" /></span><input v-model="ig" :maxlength="LIMITS.contact" class="me-input" placeholder="Instagram" /></div>
          <div class="me-crow"><span><Emoji char="💬" /></span><input v-model="line" :maxlength="LIMITS.contact" class="me-input" placeholder="LINE ID" /></div>
        </div>
        <button class="me-save" :disabled="saving" @click="save">
          <template v-if="saving">กำลังบันทึก…</template>
          <template v-else><Emoji char="💾" /> บันทึก</template>
        </button>
      </details>

      <button class="me-feedback" @click="fbOpen = true"><Emoji char="💡" /> ส่งข้อเสนอแนะ / รายงานปัญหา</button>
      <button class="me-logout" @click="auth.logout()">ออกจากระบบ</button>
    </template>

    <FeedbackModal v-model="fbOpen" />
  </div>
</template>

<script setup>
import HoroRow from '../components/horo/HoroRow.vue'
import MbtiPicker from '../components/members/MbtiPicker.vue'
import Emoji from '../components/shared/Emoji.vue'
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { RouterLink } from 'vue-router'
import { doc, updateDoc, increment } from 'firebase/firestore'
import { db } from '../firebase/config.js'
import { useAuthStore } from '../stores/auth.js'
import { useToast } from '../composables/useToast.js'
import { avatarUrl, fallbackAvatar } from '../utils/avatar.js'
import { makePhotoMini, MINI_SIZE } from '../utils/photo.js'
import { useRosterSync } from '../composables/useRosterSync.js'
import { cleanText, LIMITS } from '../utils/text.js'
import TagChips from '../components/shared/TagChips.vue'
import AchievementGrid from '../components/shared/AchievementGrid.vue'
import PracticeStats from '../components/study/PracticeStats.vue'
import MockScoreCard from '../components/me/MockScoreCard.vue'
import PvpHistory from '../components/battle/PvpHistory.vue'
import NewsBoard from '../components/home/NewsBoard.vue'
import ProfileModal from '../components/members/ProfileModal.vue'
import { useMembersStore } from '../stores/members.js'
import { getTier, sceneOf } from '../data/residence.js'
import { getPetDef } from '../data/index.js'
import { resolveBattleTeam, resolveSupport } from '../utils/petTeam.js'
import { toMember } from '../utils/roster.js'
import FeedbackModal from '../components/shared/FeedbackModal.vue'
import ShowcaseEditor from '../components/shared/ShowcaseEditor.vue'
import TeamPicker from '../components/battle/TeamPicker.vue'
import { fetchAchievementItems } from '../composables/useAchievementItems.js'
import { makeStreak } from '../utils/gags.js'
import { grantSecret } from '../composables/useAchievements.js'
import CosFrame from '../components/cosmetics/CosFrame.vue'
import CosName from '../components/cosmetics/CosName.vue'
import { mbtiOf, MBTI_ICON } from '../data/mbti.js'
import ResidenceScene from '../components/residence/ResidenceScene.vue'
import SceneCompanion from '../components/companion/SceneCompanion.vue'
import { useCompanion } from '../composables/useCompanion.js'
import { sceneProps } from '../utils/companion.js'
import ResidenceSheet from '../components/residence/ResidenceSheet.vue'
import TitlePill from '../components/shared/TitlePill.vue'
import { cosOf } from '../utils/cosmetics.js'
import { dollOf } from '../utils/doll.js'
import { getAchievement } from '../data/achievements.js'
import { achievementTitle } from '../utils/achievements.js'
import { sfx, sfxOn, setSfxOn } from '../utils/sfx.js'

const auth = useAuthStore()
const { open: compOpen, state: comp } = useCompanion()
const compProps = computed(() => sceneProps(comp.value))
const members = useMembersStore()

// ── การ์ดโปรไฟล์ ──
const tier = computed(() => getTier(auth.userData?.residence?.level || 1))
const myCos = computed(() => cosOf(auth.userData))
const myScene = computed(() => sceneOf(auth.userData?.residence))
const sceneTier = computed(() => getTier(myScene.value))
const pickOpen = ref(false)
const myTrack = computed(() => ({ sci: ['Sci', '#22c55e'], care: ['Care', '#3b82f6'] })[auth.userData?.track] || null)
const myMbti = computed(() => mbtiOf(auth.userData?.mbti))
const myDoll = computed(() => dollOf(auth.userData).eq)
const guardSup = computed(() => getPetDef(resolveSupport(auth.userData?.supportPet, auth.userData?.pets, auth.userData?.activePets)?.id)?.emoji || null)
const guard = computed(() => resolveBattleTeam(auth.userData?.activePets, auth.userData?.pets)
  .map(p => getPetDef(p.id)?.emoji).filter(Boolean))

// ── แท็บ ── (ประวัติต่อสู้อ่าน roster ที่ต้องโหลดเอง — หน้านี้เข้าตรงได้โดยไม่ผ่านหน้าที่โหลดให้)
const TABS = [
  { k: 'stats', icon: '📊', label: 'ผลฝึก' },
  { k: 'fight', icon: '⚔️', label: 'ต่อสู้' },
  { k: 'news', icon: '📢', label: 'ข่าวรุ่น' },
  { k: 'ach', icon: '🏅', label: 'ความสำเร็จ' },
]
const teamOpen = ref(false)
const route = useRoute()
const router = useRouter()
const tabOf = (q) => (TABS.some(t => t.k === q) ? q : 'stats')
const tab = ref(tabOf(route.query.tab))
watch(tab, (t) => {
  if (tabOf(route.query.tab) === t) return
  router.replace({ query: { ...route.query, tab: t === 'stats' ? undefined : t }, hash: route.hash })
})
watch(() => route.query.tab, (q) => { tab.value = tabOf(q) })
// กดฉายาบนการ์ด → สลับแท็บแล้วเลื่อนลงไปให้เห็น (มือถือ แท็บอยู่ใต้จอ)
const tabsEl = ref(null)
function goTab(k) {
  tab.value = k
  requestAnimationFrame(() => tabsEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}
// แท็บความสำเร็จ: โหลดครั้งเดียวต่อเข้าหน้า แล้วส่งให้ทั้งตู้โชว์และกริด (query เดียว)
const achItems = ref([])
const showcaseEl = ref(null)
let achLoaded = false
watch(tab, async (t) => {
  if (t !== 'ach' || achLoaded || !auth.currentUser?.uid) return
  achLoaded = true
  try { achItems.value = await fetchAchievementItems(auth.currentUser.uid) } catch (e) { console.error('[me ach]', e); achLoaded = false }
})
async function unpin(docId) {
  const next = (auth.userData?.pinnedAch || []).map(x => (x === docId ? null : x))
  await auth.patchUser({ pinnedAch: next }, { pinnedAch: next })
}
// ชื่อฉายา: docId = achId หรือ achId__date → แปลงกลับเป็นชื่อที่อ่านได้โดยไม่ต้องโหลด subcollection
const titleLabel = computed(() => {
  const id = auth.userData?.equipTitle || ''
  const [achId, date] = id.split('__')
  const def = getAchievement(achId)
  return def ? achievementTitle(def, date || null) : ''
})
onMounted(() => { if (!members.rosterReady) members.loadRoster() })
// มาจากเควส MBTI (/me#mbti) → เลื่อนลงไปที่กล่องเลือกให้เลย
onMounted(() => { if (route.hash === '#mbti') setTimeout(() => document.getElementById('mbti')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300) })

// กดชื่อในประวัติ → เปิดโปรไฟล์คนนั้น (มีปุ่มท้าสู้ในนั้นอยู่แล้ว = ท้ากลับ)
const profileOf = ref(null)
function openProfile(uid) {
  const row = members.rosterRows?.[uid]
  if (row) profileOf.value = toMember(uid, row)
}
const soundOn = ref(sfxOn())
const mirrorTaps = makeStreak(800)
function pokeMirror() { if (mirrorTaps.hit() === 7) grantSecret('gag_mirror') }   // achievement ลับ กระจกวิเศษ
const djTaps = makeStreak(1200)
function toggleSound() {
  if (djTaps.hit() === 6) grantSecret('gag_dj')   // achievement ลับ ดีเจมือใหม่
  setSfxOn(!soundOn.value); soundOn.value = sfxOn()
  sfx('coin')   // เปิดแล้วได้ยินทันทีว่าเสียงมา (ปิดอยู่ sfx เงียบเอง)
}
const { toast } = useToast()
const { syncRosterRow } = useRosterSync()

const fileEl = ref(null)
const newPhoto = ref(null)      // freshly picked (base64) before save
const newPhotoMini = ref(null)  // ตัวจิ๋วของรูปเดียวกัน — ตัวที่จะไปโผล่หน้าเพื่อน/หอคอย
const phone = ref(''); const ig = ref(''); const line = ref('')
const saving = ref(false)

// populate contact form from userData (loads async)
function fill(u) {
  if (!u) return
  phone.value = u.contact?.phone || ''
  ig.value = u.contact?.ig || ''
  line.value = u.contact?.line || ''
}
watch(() => auth.userData, fill, { immediate: true })

const previewPhoto = computed(() =>
  newPhoto.value || avatarUrl(auth.userData, auth.userData?.nickname)
)

const fbOpen = ref(false)

// ── Backfill: คนที่อัปรูปไว้ก่อนมีฟิลด์ photoMini ──
// ตัวเต็มอยู่ใน doc อยู่แล้ว แค่ไม่เคยมีตัวจิ๋ว ⇒ เพื่อนเลยเห็นเป็นตัวอักษรย่อมาตลอด
// ย่อจากตัวเต็มในเครื่องแล้วเขียนกลับครั้งเดียว — ไม่ต้องให้เจ้าตัวอัปรูปใหม่
// ทำครั้งเดียวต่อการเปิดหน้า (รูปที่ย่อยังไงก็ไม่ลอดเพดานจะได้ไม่วนเขียนรัวๆ)
let backfilled = false
async function backfillMini() {
  const u = auth.userData
  // ยังไม่มีตัวจิ๋ว หรือเป็นรุ่นเก่า (48px ก่อน 25 ก.ย. 2026) → สร้างใหม่ที่ MINI_SIZE
  if (backfilled || !u || !u.customPhoto || (u.photoMini && u.photoMiniSize === MINI_SIZE)) return
  backfilled = true
  const mini = await makePhotoMini(u.customPhoto)
  if (!mini) return
  if (await auth.patchUser({ photoMini: mini, photoMiniSize: MINI_SIZE })) syncRosterRow()
}
onMounted(backfillMini)
watch(() => auth.userData?.customPhoto, backfillMini)

function cancelPhoto() {
  newPhoto.value = null
  newPhotoMini.value = null
  if (fileEl.value) fileEl.value.value = ''   // เลือกไฟล์เดิมซ้ำต้องยิง change ได้อีก
}

function onFile(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  // ไฟล์รูปที่เบราว์เซอร์ถอดรหัสไม่ได้ (เช่น HEIC จากไอโฟนบางรุ่น) เดิมเงียบสนิท
  // ไม่มีอะไรขึ้นบนจอเลย ⇒ ผู้ใช้อ่านว่า "ปุ่มเสีย"
  reader.onerror = () => toast('อ่านไฟล์รูปไม่ได้ ลองเลือกรูปอื่น', 'error')
  reader.onload = () => {
    const img = new Image()
    img.onerror = () => toast('ไฟล์นี้ไม่ใช่รูปที่เปิดได้ ลองบันทึกเป็น JPG/PNG ก่อน', 'error')
    img.onload = () => {
      const max = 256
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale)
      const c = document.createElement('canvas')
      c.width = w; c.height = h
      c.getContext('2d').drawImage(img, 0, 0, w, h)
      const full = c.toDataURL('image/jpeg', 0.82)
      newPhoto.value = full
      // ตัวจิ๋วสำหรับแถว roster — ตัวเต็มใหญ่เกินกว่าที่ทั้งรุ่นจะโหลดไหว (utils/photo.js)
      makePhotoMini(full).then((mini) => { newPhotoMini.value = mini })
    }
    img.src = reader.result
  }
  reader.readAsDataURL(file)
}

async function save() {
  if (!auth.currentUser) return
  saving.value = true
  const patch = {
    contact: {
      phone: cleanText(phone.value, LIMITS.contact),
      ig: cleanText(ig.value, LIMITS.contact),
      line: cleanText(line.value, LIMITS.contact),
    },
  }
  if (newPhoto.value) {
    patch.customPhoto = newPhoto.value
    // เขียนคู่กันเสมอ — ตัวจิ๋วคือตัวเดียวที่เพื่อนจะได้เห็นในตารางสมาชิก/หอคอย
    patch.photoMini = newPhotoMini.value ?? await makePhotoMini(newPhoto.value)
    patch.photoMiniSize = MINI_SIZE   // รุ่นของตัวจิ๋ว — backfillMini สร้างใหม่ถ้ายังเป็นรุ่นเก่า
  }

  auth.blockSnapshot()
  auth.setUserDataOptimistic(patch)
  try {
    await updateDoc(doc(db, 'users', auth.currentUser.uid), patch)
    cancelPhoto()   // ล้าง input ด้วย ไม่งั้นเลือกไฟล์เดิมซ้ำจะไม่ยิง change
    syncRosterRow()  // แถว roster ถือรูปจิ๋วอยู่ → เปลี่ยนรูปแล้วเพื่อนต้องเห็นทันที
    toast('บันทึกโปรไฟล์แล้ว', 'success')
  } catch (e) {
    console.error('[me save]', e)
    toast('บันทึกไม่สำเร็จ', 'error')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.me-mbti-top { margin-top: 14px; }
.me-pagetitle { margin-bottom: 16px; }
.me-empty { text-align: center; color: rgba(0,0,0,.4); padding: 30px 0; }
/* ลิงก์ร้านตกแต่งเป็นปุ่มมีกรอบ — เดิมเป็นข้อความเปล่าๆ ไม่รู้ว่ากดได้ */
.me-shoplink { align-self: flex-start; width: fit-content; display: inline-flex; align-items: center; gap: 4px; font-size: .72rem; font-weight: 700; color: var(--primary-dark); text-decoration: none; margin: 2px 0 6px;
  background: #fff; border: 1px solid var(--primary-2); border-radius: 999px; padding: 2px 10px; box-shadow: 0 1px 3px rgba(43,53,80,.1); }
.me-shoplink:active { transform: translateY(1px); }
.me-card { position: relative; padding: 16px 14px 14px; border-radius: 22px; box-shadow: var(--pop);
  border: var(--bw) solid var(--line); overflow: hidden;
  background: linear-gradient(150deg, color-mix(in srgb, var(--tier) 26%, #fff) 0%, #ffffff 58%, var(--primary-light) 100%); }
.me-avatar-row { display: flex; align-items: center; gap: 16px; margin-bottom: 12px; }
.me-home { font-size: .76rem; font-weight: 700; color: var(--muted); margin: 2px 0 6px; }
.me-guard { display: flex; align-items: center; gap: 6px; font-size: .74rem; font-weight: 700; color: var(--muted); }
.me-guard-pet.sup { border: 2px dashed #e0a21b; }
.me-guard-cap { margin-right: 2px; }
.me-guard-pet { width: 34px; height: 34px; display: grid; place-items: center; font-size: 1.25rem; background: rgba(255,255,255,.8); border: var(--bw) solid var(--line); border-radius: 10px; }
.me-tabs { display: flex; gap: 4px; scroll-margin-top: 12px; margin: 16px 0 0; background: var(--primary-light); padding: 4px; border-radius: 14px; }
.me-tab { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font: inherit; font-size: clamp(.7rem, 3.2vw, .78rem); font-weight: 700; color: var(--muted); background: transparent; border: 0; border-radius: 10px; padding: 8px 2px; cursor: pointer; }
.me-tab.on { background: var(--surface); color: var(--primary-dark); box-shadow: 0 1px 3px rgba(43,53,80,.14); }
.me-panel { margin-top: 10px; }
/* ป้ายยาวพอดีข้อความ (เดิมยืดเต็มคอลัมน์เพราะแม่เป็น flex column) */
.me-title { align-self: flex-start; width: fit-content; max-width: 100%; font: inherit; font-size: .72rem; font-weight: 700; color: #a23b6c; background: var(--accent-light); border: 1px solid var(--accent); border-radius: 999px; padding: 1px 9px; cursor: pointer; margin-bottom: 6px; text-align: left; overflow: hidden; }
.me-title.empty { color: var(--muted); background: rgba(255,255,255,.7); border-style: dashed; border-color: var(--line); font-weight: 600; }
.me-ach-hint { font-size: .72rem; color: var(--muted); margin: 10px 2px 0; line-height: 1.5; }
.me-avatar { width: 84px; height: 84px; border-radius: 50%; object-fit: cover; border: var(--bw) solid var(--line); background: #eee; box-shadow: var(--pop); }
.me-av-actions { display: flex; flex-direction: column; gap: 6px; }
.me-nick { font-size: 1rem; font-weight: 800; color: var(--text, #4a3f5e); }
.me-btn-sm { border: none; background: var(--primary-light, #f4edff); color: var(--primary, #b58df1); border-radius: 9px; padding: 7px 12px; font-family: inherit; font-size: .76rem; font-weight: 700; cursor: pointer; }
.me-btn-sm.ghost { background: rgba(0,0,0,.05); color: rgba(0,0,0,.5); }
.me-btn-sm.on { background: var(--primary, #b58df1); color: #fff; }
.me-btn-sm:disabled { opacity: .6; cursor: default; }
.me-photo-save { display: flex; gap: 6px; }
.me-input { width: 100%; box-sizing: border-box; padding: 10px 12px; border: var(--bw) solid var(--line); border-radius: 11px; font-family: inherit; font-size: .85rem; background: #fff; }
.me-input:focus { outline: none; box-shadow: var(--pop); }
.me-contact { display: flex; flex-direction: column; gap: 8px; }
.me-crow { display: flex; align-items: center; gap: 8px; }
.me-crow span { font-size: 1rem; width: 22px; text-align: center; }
.me-save { width: 100%; margin-top: 18px; border: var(--bw) solid var(--line); border-radius: 12px; padding: 12px; font-family: inherit; font-size: .9rem; font-weight: 800; color: #fff; background: var(--primary); box-shadow: var(--pop); cursor: pointer; transition: transform .12s, box-shadow .12s; }
.me-save:active:not(:disabled) { transform: translate(2px,2px); box-shadow: 0 0 0 var(--ink); }
.me-save:disabled { opacity: .6; box-shadow: none; }
.me-contact-fold { margin: 14px 0; border: var(--bw) solid var(--line); border-radius: 14px; box-shadow: var(--pop); background: #fff; padding: 10px 12px; }
.me-contact-fold summary { display: flex; align-items: center; gap: 6px; font-weight: 800; font-size: .85rem; color: var(--ink); cursor: pointer; list-style: none; }
.me-fold-go { margin-left: auto; color: var(--muted); transition: transform .15s; }
.me-contact-fold[open] .me-fold-go { transform: rotate(90deg); }
.me-contact-fold summary::-webkit-details-marker { display: none; }
.me-contact-fold[open] summary { margin-bottom: 10px; }
.me-stats { display: flex; margin-top: 12px; background: rgba(255,255,255,.85); border: var(--bw) solid var(--line); border-radius: 16px; box-shadow: var(--pop); overflow: hidden; }
.me-stat { flex: 1; text-align: center; padding: 14px 4px; border-right: 1px solid var(--border, #efe7fb); }
.me-stat:last-child { border-right: none; }
.me-stat span { font-size: 1.1rem; }
.me-stat b { display: block; font-size: 1rem; font-weight: 800; }
.me-stat small { font-size: .7rem; color: var(--muted, #9b8fb0); }
.me-tags { display: flex; justify-content: center; margin-top: 12px; }
.me-sound { width: 100%; font-family: inherit; cursor: pointer; text-align: left; }
.me-sound-state { margin-left: auto; font-size: .75rem; color: #64748b; }
.me-link { display: flex; align-items: center; gap: 8px; padding: 12px 14px; border: var(--bw) solid var(--line); border-radius: 14px; background: #fff; box-shadow: var(--pop); font-weight: 700; font-size: .85rem; color: var(--ink); text-decoration: none; margin-top: 12px; }
.me-link:active { transform: translate(2px,2px); box-shadow: 0 0 0 var(--ink); }
.me-feedback { width: 100%; margin-top: 14px; border: var(--bw) solid var(--line); background: var(--primary-light); color: var(--primary); border-radius: 11px; padding: 11px; font-family: inherit; font-size: .82rem; font-weight: 800; cursor: pointer; box-shadow: var(--pop); transition: transform .12s, box-shadow .12s; }
.me-feedback:active { transform: translate(2px,2px); box-shadow: 0 0 0 var(--ink); }
.me-logout { width: 100%; margin-top: 10px; margin-bottom: calc(72px + env(safe-area-inset-bottom, 0px)); border: var(--bw) solid var(--line); background: #fff; color: var(--accent); border-radius: 11px; padding: 10px; font-family: inherit; font-size: .82rem; font-weight: 800; cursor: pointer; box-shadow: var(--pop); transition: transform .12s, box-shadow .12s; }
.me-logout:active { transform: translate(2px,2px); box-shadow: 0 0 0 var(--ink); }


/* ═══ หน้าฉัน จัดใหม่ (25 ก.ย. 2026) ═══ */
.me-card { padding: 0 14px 14px; overflow: hidden; }
.me-scene { margin: 0 -14px; width: calc(100% + 28px); }
.me-place { position: absolute; right: 10px; bottom: 8px; z-index: 2; }
.me-plate { position: absolute; left: 10px; top: 8px; z-index: 2; display: flex; gap: 8px; align-items: center; max-width: calc(100% - 44px); box-sizing: border-box;
  padding: 5px 10px 5px 5px; border-radius: 14px; background: rgba(255,255,255,.93); box-shadow: 0 3px 12px rgba(40,30,70,.18); }
.me-plate .me-avatar { width: 40px; height: 40px; }
.me-plate .me-cam { transform: scale(.75); transform-origin: bottom right; }
.me-plate-txt { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; text-align: left; }
.me-plate .me-nick { font-size: 1.05rem; font-weight: 800; line-height: 1.2; }
.me-plate .me-title { margin: 0; }
.me-chips { display: flex; gap: 4px; flex-wrap: wrap; align-items: center; }
.me-chip { font-size: .7rem; font-weight: 800; color: #fff; padding: 1px 8px; border-radius: 999px; }
.me-hero { padding-top: 8px; }
.me-hero { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; }
.me-av-box { position: relative; margin-bottom: 4px; }
.me-id { display: flex; align-items: flex-end; justify-content: center; gap: 12px; }
.me-avatar { width: 92px; height: 92px; }
.me-cam { position: absolute; right: -2px; bottom: -2px; z-index: 3; width: 32px; height: 32px; border-radius: 50%; border: 2px solid #fff;
  background: var(--primary); color: #fff; display: grid; place-items: center; font-size: .9rem; cursor: pointer; box-shadow: 0 2px 6px rgba(43,53,80,.25); }
.me-hero .me-nick { font-size: 1.35rem; font-weight: 800; line-height: 1.25; }
.me-hero .me-title, .me-hero .me-shoplink { align-self: center; margin: 0; }
.me-hero .me-home { margin: 0; }
.me-photo-save { justify-content: center; }
.me-guard { justify-content: center; margin: 4px 0 10px; }
.me-stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 12px; background: none; border: 0; box-shadow: none; overflow: visible; }
.me-stat { display: flex; align-items: center; gap: 8px; text-align: left; padding: 10px 12px; border: var(--bw) solid var(--line); border-right: var(--bw) solid var(--line);
  border-radius: 14px; background: rgba(255,255,255,.88); }
.me-stat b { font-size: 1rem; font-variant-numeric: tabular-nums; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.me-stat small { margin-left: auto; white-space: nowrap; }
.me-menu { margin-top: 16px; background: #fff; border: var(--bw) solid var(--line); border-radius: 18px; box-shadow: var(--pop); overflow: hidden; }
.me-menu .me-link { margin: 0; border: 0; border-radius: 0; box-shadow: none; border-top: 1px solid var(--border); padding: 13px 14px; }
.me-menu .me-link:first-child { border-top: 0; }
.me-menu .me-link:active { transform: none; background: var(--primary-light); }
.me-go { margin-left: auto; color: var(--muted); font-size: 1.1rem; }
.me-switch { margin-left: auto; width: 38px; height: 22px; border-radius: 999px; background: #cbd5e1; position: relative; transition: background .2s; }
.me-switch i { position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform .2s; }
.me-switch.on { background: var(--mint); }
.me-switch.on i { transform: translateX(16px); }
.me-guard-none { font-size: .72rem; color: var(--muted); }
.me-guard-edit { font: inherit; font-size: .72rem; font-weight: 700; color: #fff; border: 0; border-radius: 999px; padding: 4px 11px; margin-left: 4px; cursor: pointer;
  background: linear-gradient(135deg, #8b6ee0, #b9a6ef); box-shadow: 0 1px 3px rgba(43,53,80,.18); }
</style>

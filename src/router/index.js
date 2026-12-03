import { resetProfileStreak } from '../utils/gags.js'
import { createRouter, createWebHashHistory } from 'vue-router'
import { useAppConfig } from '../composables/useAppConfig.js'
import { useAuthStore } from '../stores/auth.js'
import { isFeatureOpen } from '../utils/featureFlags.js'

// Lazy-loaded views → each becomes its own chunk (smaller initial bundle,
// faster first paint, and one failing route can't block the whole app).
const routes = [
    { path: '/',          name: 'home',      component: () => import('../views/HomeView.vue')      },
    { path: '/members',   name: 'members',   component: () => import('../views/MembersView.vue')   },
    { path: '/play',      name: 'play',      component: () => import('../views/PlayView.vue')      },
    { path: '/play/tycoon', name: 'tycoon', component: () => import('../views/TycoonView.vue') },   // 🎲 เดโม (แอดมิน+ผู้ทดสอบ)
    { path: '/study',     name: 'study',     component: () => import('../views/StudyView.vue')     },
    { path: '/study/summary/:id', name: 'summary', component: () => import('../views/SummaryView.vue') },
    { path: '/study/drugs', name: 'drugdb', component: () => import('../views/DrugDbView.vue') },
    // CC2 OSPE (11 พ.ย. 2026) — /sim และ /room ต้องมาก่อน /:id
    { path: '/study/cc2', name: 'cc2', component: () => import('../views/Cc2LibraryView.vue') },
    { path: '/study/cc2/sim', name: 'cc2-sim', component: () => import('../views/Cc2SimView.vue') },
    { path: '/study/cc2/room', name: 'cc2-room', component: () => import('../views/Cc2RoomView.vue') },
    { path: '/study/cc2/:id', name: 'cc2-case', component: () => import('../views/Cc2CaseView.vue') },
    { path: '/study/crcl', name: 'crcl', component: () => import('../views/CrClTrainerView.vue') },
    { path: '/study/ped-dose', name: 'ped-dose', component: () => import('../views/PedDoseView.vue') },
    { path: '/study/time-attack', name: 'timeAttack', component: () => import('../views/TimeAttackView.vue') },
    { path: '/daily', name: 'daily', component: () => import('../views/DailyView.vue') },
    { path: '/saved', name: 'saved', component: () => import('../views/SavedQuestionsView.vue') },
    { path: '/quiz',      name: 'quiz',      component: () => import('../views/QuizView.vue')      },
    { path: '/questions', name: 'questions', component: () => import('../views/QuestionsView.vue') },
    { path: '/review',    name: 'review',    component: () => import('../views/ReviewView.vue')    },
    { path: '/shop',      name: 'shop',      component: () => import('../views/ShopView.vue')      },
    { path: '/admin',     name: 'admin',     component: () => import('../views/AdminView.vue')     },
    { path: '/mock-score', name: 'mockScore', component: () => import('../views/MockScoreView.vue') },
    { path: '/me',        name: 'me',        component: () => import('../views/MeView.vue')        },
    { path: '/pets',      name: 'pets',      component: () => import('../views/PetsView.vue')      },
    { path: '/team', name: 'team', component: () => import('../views/TeamView.vue') },
    { path: '/tower',     name: 'tower',     component: () => import('../views/TowerView.vue')     },
    { path: '/arena',     name: 'arena',     component: () => import('../views/ArenaView.vue')     },
    { path: '/expedition', name: 'expedition', component: () => import('../views/ExpeditionView.vue') },
    { path: '/play/farm',  name: 'play-farm',  component: () => import('../views/FarmView.vue')    },
    { path: '/play/pets',  name: 'play-pets',  component: () => import('../views/PetHubView.vue')  },
    { path: '/play/games/capsule-rush', name: 'capsule-rush', component: () => import('../views/CapsuleRushView.vue') },
    { path: '/play/games/2048', name: 'g2048', component: () => import('../views/Game2048View.vue') },
    { path: '/play/games/stacker', name: 'stacker', component: () => import('../views/StackerView.vue') },
    { path: '/play/pharmateam', name: 'pharmateam', component: () => import('../views/PharmaTeamView.vue') },
    { path: '/play/spyfall', name: 'spyfall', component: () => import('../views/SpyfallView.vue') },
    { path: '/dungeon', name: 'dungeon', component: () => import('../views/DungeonView.vue') },
    { path: '/event', name: 'event', component: () => import('../views/EventView.vue') },
    { path: '/play/poker', name: 'poker', component: () => import('../views/PokerView.vue') },
    { path: '/focus', name: 'focus', component: () => import('../views/FocusView.vue') },   // 🎯 โหมดโฟกัส (ทดลอง 22 พ.ย. 2026)
    { path: '/tree', name: 'tree', component: () => import('../views/TreeView.vue') },
    { path: '/fun-facts', name: 'funFacts', component: () => import('../views/FunFactsView.vue') },
    // 🧍 เดโมตุ๊กตาชั่วคราว (A1 18 พ.ย. 2026) — ไม่มีลิงก์ในเมนู · ลบเมื่อมีตู้เสื้อผ้า
    { path: '/doll-demo', name: 'dollDemo', component: () => import('../views/DollDemoView.vue') },
    // 🧍 ตู้เสื้อผ้าตุ๊กตา (A2 18 พ.ย. 2026) — เข้าจากหน้าฉัน
    { path: '/companion', name: 'companion', component: () => import('../views/CompanionView.vue') },
    { path: '/doll', name: 'doll', component: () => import('../views/DollView.vue') },
    // 🎨 editor ชิ้นตุ๊กตา — dev เท่านั้น (npm run dev) ไม่ขึ้นเว็บจริง
    ...(import.meta.env.DEV ? [{ path: '/doll-editor', name: 'dollEditor', component: () => import('../views/DollEditorView.vue') }] : []),
    // URL ที่ไม่รู้จัก (ลิงก์เก่า/พิมพ์ผิด) → กลับหน้าแรก แทนที่จะขึ้นจอว่างเปล่า
    { path: '/:pathMatch(.*)*', redirect: '/' },
]

export const router = createRouter({
    history: createWebHashHistory(),
    routes,
    // ตัวเลื่อนจริงคือ #main-content (position:fixed) ไม่ใช่ window → ต้องรีเซ็ตเอง ไม่งั้นเปลี่ยนหน้าแล้วค้างกลางหน้า
    // (15 พ.ย. 2026) · เปลี่ยนแค่ query (แท็บใน URL หน้า Me/Study) ไม่รีเซ็ต
    scrollBehavior(to, from) {
        if (to.path !== from.path) document.getElementById('main-content')?.scrollTo?.(0, 0)
        return { top: 0 }
    },
})

// ── กันเข้าฟีเจอร์ที่ปิดอยู่ผ่านลิงก์ตรง/bookmark เก่า ──
// ซ่อนการ์ดใน UI อย่างเดียวไม่พอ — URL เก่ายังพาเข้าได้
// (เรียก useAuthStore() ใน guard ได้ เพราะ main.js ทำ app.use(pinia) ก่อน app.use(router))
// ⚠️ Expedition: ปิด = "ส่งใหม่ไม่ได้" แต่คนที่ส่งเพ็ทไปแล้วต้องเข้ามากดเก็บของได้เสมอ
const GATED = {
    expedition:     'expeditionOpen',
    'capsule-rush': 'arcadeOpen',
    g2048:          'arcadeOpen',
    stacker:        'arcadeOpen',
    drugdb:         'drugDbOpen',   // ฐานข้อมูลยา 17 ต.ค. 2026 — เปิดทั้งรุ่น 8 พ.ย. (config/app)
}

router.beforeEach((to) => {
    const key = GATED[to.name]
    if (!key) return true

    const auth = useAuthStore()
    const { rawConfig, configLoaded } = useAppConfig()

    // config ยังไม่โหลด → ปล่อยผ่าน แล้วให้ UI จัดการ
    // (เด้งตอนนี้จะเด้งผิดทุกครั้งที่ refresh ค้างอยู่บนหน้านั้น)
    if (!configLoaded.value) return true

    if (isFeatureOpen(rawConfig.value, key, { isAdmin: auth.isAdmin })) return true

    // มีสายผจญภัยค้างอยู่ → เข้าไปกดเก็บของได้ แม้ฟีเจอร์ปิดแล้ว
    if (key === 'expeditionOpen' && auth.userData?.expedition) return true

    return { path: '/play' }
})

// A failed dynamic import is usually a stale chunk after a new deploy — hard
// reload once to fetch the fresh build (guard against a reload loop).
router.onError((err) => {
    const msg = err?.message || ''
    if (/dynamically imported module|Importing a module script failed|Failed to fetch/i.test(msg)) {
        if (!sessionStorage.getItem('chunkReloaded')) {
            sessionStorage.setItem('chunkReloaded', '1')
            window.location.reload()
        }
    }
})

// clear the reload-guard once we land somewhere successfully
// โลกประจำโหมด — ตั้ง data-world ให้ CSS เปลี่ยนพื้นหลัง (ดู style.css "โลกประจำโหมด")
// เพ็ท/สนามรบ/ฟาร์มเท่านั้น · หน้าอื่น (เรียน ข้อสอบ สมาชิก) คงพื้นครีมเดิม
// /play เป็นทางแยก จึงไม่ตั้งโลก — ปล่อยให้สีบนการ์ดสองใบเป็นตัวบอกทางเอง
const ROUTE_WORLD = {
  'play-pets': 'pet', pets: 'pet', shop: 'pet',
  arena: 'battle', tower: 'battle', expedition: 'battle',
  'play-farm': 'farm',
}
router.afterEach((to) => {
  resetProfileStreak()   // achievement ลับ สายส่อง/FBI: ไปทำอย่างอื่น = เริ่มนับใหม่
  sessionStorage.removeItem('chunkReloaded')
  const w = ROUTE_WORLD[to.name]
  if (w) document.body.dataset.world = w
  else delete document.body.dataset.world
})

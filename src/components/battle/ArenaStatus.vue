<!-- src/components/battle/ArenaStatus.vue -->
<!-- แผงสถานะสนามประลอง — พื้นเข้มใบเดียวในหน้า จึงเด่นสุดโดยไม่ต้องแข่งกับใคร
     ไล่สีตระกูลเดียวกับ .tower-arena ใน style.css เพื่อให้อ่านเป็นพี่น้องกับหอคอย
     ⚠️ พื้นเข้ม — ตัวอักษรรองต้องเป็นขาวโปร่ง ห้ามก๊อป rgba(0,0,0,..) จากการ์ดพื้นขาว (CLAUDE.md ข้อ 13) -->
<template>
  <div class="as">
    <div class="as-top">
      <span class="as-score">
        <b class="as-num">{{ rating.toLocaleString() }}</b>
        <span class="as-unit">แต้มประลอง</span>
      </span>
      <span class="as-rank">{{ rankLabel }}</span>
    </div>

    <div class="as-line2">
      <span class="as-wl">ชนะ {{ wins }} · แพ้ {{ losses }}</span>
      <!-- ป้ายซีซั่น: applySeasonReset ล้างชนะ/แพ้ทุกต้นเดือนอย่างเงียบๆ ถ้าไม่บอกก็เหมือนสถิติหายเฉยๆ -->
      <span class="as-season">ซีซั่น {{ seasonLabel }}</span>
    </div>

    <SeasonCountdown kind="arena" />

    <div class="as-sep" />

    <div class="as-team">
      <span class="as-team-l">
        <span class="as-team-cap">ทีมเฝ้าบ้าน</span>
        <!-- ⚠️ ข้อความนี้ตรงตามโค้ดจริง: rosterOpponents() ข้ามแถวที่ tm ว่าง
             ⇒ ไม่จัดทีม = ไม่โผล่บนกระดานของใครเลย ห้ามเขียนว่า "จะโดนบุกแล้วแพ้ฟรี" -->
        <span v-if="!team.length" class="as-team-empty">ยังไม่ได้ตั้งทีม — ตั้งทีมก่อนถึงจะหาคู่ได้ และคนอื่นถึงจะสุ่มเจอเรา</span>
      </span>
      <button class="as-pick" :class="{ hot: !team.length }" @click="$emit('pick')">
        <Emoji char="🛡️" /> จัดทีม
      </button>
    </div>
    <!-- รูปทีมแถวของตัวเอง (28 ก.ย. user ขอให้ใหญ่ขึ้น · 40px เดิมอ่าน ATK/HP บนการ์ดไม่ออก) -->
    <div v-if="team.length" class="as-thumbs">
      <PetThumb v-for="(p, i) in team" :key="i" :pet="p" />
      <!-- 🎗️ ช่องซัพพอร์ต (3 ธ.ค. เดิมไม่ขึ้น) -->
      <span class="as-sup"><PetThumb v-if="support" :pet="support" /><button v-else type="button" class="as-sup-empty" aria-label="ยังไม่มีซัพพอร์ต กดเพื่อจัดทีม" @click="$emit('pick')">+</button><small>ซัพพอร์ต</small></span>
    </div>

    <!-- สนามของฉัน = ครึ่งล่างตอนเราบุก และครึ่งบนตอนคนอื่นมาบุกเรา -->
    <div class="as-arena">
      <span class="as-arena-thumb"><ArenaFloor mode="thumb" :arena-ref="arenaRef" /></span>
      <span class="as-team-l">
        <span class="as-team-cap">สนามของฉัน</span>
        <span class="as-arena-name">{{ arenaName }}</span>
      </span>
      <button class="as-pick" @click="$emit('arena')"><Emoji char="🏟️" /> เปลี่ยนสนาม</button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import Emoji from '../shared/Emoji.vue'
import PetThumb from '../shared/PetThumb.vue'
import { currentSeasonId, seasonMonthLabel } from '../../utils/pvpSeason.js'
import SeasonCountdown from '../shared/SeasonCountdown.vue'
import ArenaFloor from './ArenaFloor.vue'
import { getArena } from '../../data/arenas.js'
import { parseArenaRef } from '../../utils/arenas.js'

const props = defineProps({
  rating: { type: Number, default: 0 },
  wins: { type: Number, default: 0 },
  losses: { type: Number, default: 0 },
  attacksLeft: { type: Number, default: 0 },
  myRank: { type: Number, default: null },
  total: { type: Number, default: 0 },
  team: { type: Array, default: () => [] },   // หน่วยรบจาก resolveBattleTeam
  support: { type: Object, default: null },   // ตัวในช่องซัพพอร์ต (resolveSupport) — null = ว่าง
  arenaRef: { type: String, default: null },   // สนามที่ใส่อยู่ (rosterArena) — null = สนามฟรี
})
defineEmits(['pick', 'arena'])
const arenaName = computed(() => getArena(parseArenaRef(props.arenaRef).id)?.name || '')


const rankLabel = computed(() =>
  props.myRank ? `อันดับ ${props.myRank} จาก ${props.total}` : 'ยังไม่ติดอันดับ')

const seasonLabel = computed(() => seasonMonthLabel(currentSeasonId()))
</script>

<style scoped>
.as {
  position: relative;
  background: linear-gradient(160deg, #4338ca 0%, #4f46e5 50%, #6366f1 100%);
  border: var(--bw) solid var(--line); border-radius: 18px; box-shadow: var(--pop);
  padding: 14px 16px; margin-bottom: 16px; color: #fff; overflow: hidden;
}
/* ลายจางแบบเดียวกับ .tower-arena — ให้พื้นไม่แบนจนดูเป็นกล่องสี */
.as::before {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background: url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='0.06'%3E%3Cpath d='M20 0l20 20-20 20L0 20z'/%3E%3C/g%3E%3C/svg%3E");
}
.as > * { position: relative; }

.as-top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.as-score { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
.as-num { font-size: 1.7rem; font-weight: 800; line-height: 1.1; }
.as-unit { font-size: .76rem; font-weight: 700; color: rgba(255,255,255,.75); }
.as-rank { font-size: .76rem; font-weight: 800; color: #fff; background: rgba(255,255,255,.18); border-radius: 999px; padding: 3px 10px; white-space: nowrap; flex-shrink: 0; }

.as-line2 { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
.as-wl { font-size: .76rem; font-weight: 700; color: rgba(255,255,255,.8); }
.as-season { font-size: .7rem; font-weight: 700; color: rgba(255,255,255,.62); border: 1px solid rgba(255,255,255,.3); border-radius: 999px; padding: 1px 8px; }

.as-sep { height: 1px; background: rgba(255,255,255,.22); margin: 12px 0 10px; }

.as-team { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.as-arena { display: flex; align-items: center; gap: 10px; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,.15); }
.as-arena .as-team-l { flex: 1; }
.as-arena-thumb { position: relative; flex: none; width: 72px; height: 44px; border-radius: 10px; overflow: hidden; border: 1px solid rgba(255,255,255,.3); }
.as-arena-name { font-size: .84rem; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.as-team-l { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.as-team-cap { font-size: .72rem; font-weight: 800; color: rgba(255,255,255,.7); }
.as-thumbs { display: grid; grid-template-columns: repeat(4, minmax(0, 64px)); gap: 8px; margin-top: 8px; }
.as-sup { position: relative; display: block; min-width: 0; }
.as-sup small { position: absolute; left: 50%; bottom: -19px; transform: translateX(-50%); padding: 1px 7px; border-radius: 999px; background: #fde68a; color: #4a3430; font-size: .7rem; font-weight: 800; white-space: nowrap; }
.as-sup-empty { display: block; box-sizing: border-box; width: 100%; aspect-ratio: 1; border: 2px dashed rgba(255,255,255,.55); border-radius: 12px; background: none; color: #fff; font: inherit; font-size: 1.2rem; cursor: pointer; }
.as-thumbs { padding-bottom: 18px; }
.as-team-empty { font-size: .74rem; font-weight: 700; color: #fde68a; line-height: 1.45; }

.as-pick { border: var(--bw) solid var(--line); background: #fff; color: var(--ink); border-radius: 11px; padding: 9px 13px; font-family: inherit; font-weight: 800; font-size: .78rem; cursor: pointer; box-shadow: var(--pop); display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0; }
.as-pick:active { transform: translate(2px,2px); box-shadow: 0 0 0 var(--ink); }
.as-pick.hot { background: #fde68a; }
</style>

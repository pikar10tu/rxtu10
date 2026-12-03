<!-- ⚙️ ตั้งค่า Co-work (3 ธ.ค. 2026) — จำในเครื่อง ไม่เขียนฐานข้อมูล -->
<template>
  <BottomSheet :open="open" icon="⚙️" title="ตั้งค่า Co-work" @update:open="$emit('update:open', $event)">
    <div class="fs">
      <h3>ภาพ</h3>
      <div class="fs-row col">
        <span>เอฟเฟกต์<small>{{ HINT[fxMode] }}</small></span>
        <div class="fs-seg" role="group" aria-label="เอฟเฟกต์"><button v-for="m in MODES" :key="m[0]" type="button" :aria-pressed="fxMode === m[0]" @click="setFxMode(m[0])">{{ m[1] }}</button></div>
      </div>
      <button v-if="companion" type="button" class="fs-row" role="switch" :aria-checked="prefs.friendComp" @click="toggle('friendComp')"><span>คู่หูของเพื่อน</span><i></i></button>
      <h3>เสียง</h3>
      <button v-for="s in SOUNDS" :key="s[0]" type="button" class="fs-row" role="switch" :aria-checked="prefs[s[0]]" @click="toggle(s[0])"><span>{{ s[1] }}<small v-if="s[2]">{{ s[2] }}</small></span><i></i></button>
      <h3>อื่นๆ</h3>
      <button type="button" class="fs-row" @click="$emit('feedback')"><span><Emoji char="🐞" /> แจ้งบัค / เสนอแนะ</span><b>›</b></button>
    </div>
  </BottomSheet>
</template>

<script setup>
import BottomSheet from '../shared/BottomSheet.vue'
import Emoji from '../shared/Emoji.vue'
import { fxMode, setFxMode } from '../../composables/useRoomFx.js'
import { focusPrefs as prefs, toggleFocusPref as toggle } from '../../utils/focusPrefs.js'

defineProps({ open: Boolean, companion: Boolean })
defineEmits(['update:open', 'feedback'])
const MODES = [['auto', 'อัตโนมัติ'], ['full', 'สวยเต็ม'], ['smooth', 'ลื่น']]
const HINT = { auto: 'ปรับตามเครื่องให้เอง', full: 'โชว์ครบทุกคน', smooth: 'ลดเอฟเฟกต์ของเพื่อน' }
const SOUNDS = [['door', 'เพื่อนเข้าห้อง'], ['chat', 'ข้อความแชทใหม่'], ['hf', 'ไฮไฟว์'], ['animal', 'เสียงน้องๆ', 'น้องร้องแวะมาทักนานๆ ที'], ['quiet', 'เงียบตอนโหมดโฟกัส', 'เพลงยังเล่นตามปกติ']]
</script>

<style scoped>
.fs { display: grid; gap: 8px; }
.fs h3 { margin: 8px 0 0; font-size: .8rem; color: var(--muted); }
.fs-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; padding: 8px 14px; border: var(--bw) solid var(--line); border-radius: 14px; background: #fff; color: inherit; font: inherit; font-size: .95rem; text-align: left; }
button.fs-row { cursor: pointer; }
.fs-row.col { flex-wrap: wrap; }
.fs-row span { min-width: 0; }
.fs-row small { display: block; font-size: .75rem; color: var(--muted); }
.fs-row i { position: relative; flex: none; width: 44px; height: 26px; border-radius: 99px; background: #cbd5e1; transition: background .2s; }
.fs-row i::after { content: ""; position: absolute; left: 3px; top: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: transform .2s; }
.fs-row[aria-checked="true"] i { background: var(--primary); }
.fs-row[aria-checked="true"] i::after { transform: translateX(18px); }
.fs-seg { display: flex; padding: 3px; border-radius: 99px; background: var(--primary-light); }
.fs-seg button { min-height: 38px; padding: 0 12px; border: 0; border-radius: 99px; background: none; color: inherit; font: inherit; font-size: .85rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
.fs-seg button[aria-pressed="true"] { background: var(--primary); color: #fff; }
</style>

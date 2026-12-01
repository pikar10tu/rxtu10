<!-- src/components/battle/PatchNotesSheet.vue — "📋 การปรับสมดุล" สไตล์แพตช์โน้ต LoL/TFT (รื้อใหม่ 2 ธ.ค. 2026)
     เปิดจากหัวหน้าโหมดเพ็ท (PetHubView) · BottomSheet ห่อ Teleport ให้แล้ว · ข้อมูลอยู่ data/patchNotes.js -->
<template>
  <BottomSheet :open="open" icon="📋" :title="PATCH_NOTES.title" @update:open="$emit('update:open', $event)">
    <div class="pn-date">{{ dateLabel }}</div>
    <div class="pn-intro">
      <p v-for="(para, i) in PATCH_NOTES.intro" :key="'i' + i">
        <template v-for="(pt, j) in boldParts(para)" :key="j"><b v-if="pt.bold">{{ pt.text }}</b><template v-else>{{ pt.text }}</template></template>
      </p>
    </div>

    <section v-for="g in PATCH_NOTES.groups" :key="g.kind" class="pn-group">
      <h3 class="pn-glabel" :class="g.kind">{{ g.label }}</h3>
      <article v-for="(it, k) in g.items" :key="it.id || it.name" class="pn-item" :class="g.kind">
        <div class="pn-head">
          <span class="pn-face"><Emoji :char="faceOf(it)" /></span>
          <b class="pn-name">{{ nameOf(it) }}</b>
        </div>
        <ul class="pn-lines">
          <li v-for="(l, i) in it.lines" :key="i">
            <template v-if="splitLine(l).from">
              <span class="pn-from" :class="{ strike: g.kind === 'rework' }">{{ splitLine(l).from }}</span>
              <span class="pn-arrow">→</span>
              <b class="pn-to">{{ splitLine(l).to }}</b>
            </template>
            <template v-else-if="splitLine(l).tag"><span class="pn-tag">{{ splitLine(l).tag }}</span> {{ splitLine(l).text }}</template>
            <template v-else>{{ splitLine(l).text }}</template>
          </li>
        </ul>
        <template v-if="it.note">
          <button type="button" class="pn-note-btn" :aria-expanded="isOpen(g.kind, k)" @click="toggle(g.kind, k)">
            💬 ทีมออกแบบ <span>{{ isOpen(g.kind, k) ? '▴' : '▾' }}</span>
          </button>
          <p v-if="isOpen(g.kind, k)" class="pn-note">{{ it.note }}</p>
        </template>
      </article>
    </section>

    <p class="pn-outro">{{ PATCH_NOTES.outro }}</p>
  </BottomSheet>
</template>

<script setup>
import { ref } from 'vue'
import BottomSheet from '../shared/BottomSheet.vue'
import Emoji from '../shared/Emoji.vue'
import { getPetDef } from '../../data/index.js'
import { PATCH_NOTES, splitLine, boldParts } from '../../data/patchNotes.js'

defineProps({ open: { type: Boolean, default: false } })
defineEmits(['update:open'])

const opened = ref(new Set())
const key = (g, k) => g + ':' + k
const isOpen = (g, k) => opened.value.has(key(g, k))
function toggle(g, k) {
  const s = new Set(opened.value)
  s.has(key(g, k)) ? s.delete(key(g, k)) : s.add(key(g, k))
  opened.value = s
}
const defOf = (id) => getPetDef(id) || { name: id, emoji: '❓' }
const faceOf = (it) => it.icon || defOf(it.id).emoji
const nameOf = (it) => it.name || defOf(it.id).name
const dateLabel = new Date(PATCH_NOTES.date + 'T00:00:00')
  .toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
</script>

<style scoped>
.pn-date { font-size: .74rem; color: var(--muted); margin: -4px 0 10px; }
.pn-intro p { font-size: .84rem; line-height: 1.55; margin: 0 0 10px; color: var(--ink); }
.pn-group { margin: 16px 0 4px; }
.pn-glabel { font-size: .9rem; font-weight: 800; margin: 0 0 8px; padding-bottom: 4px; border-bottom: var(--bw, 1px) solid var(--line); }
.pn-glabel.buff { color: #2f8a57; }
.pn-glabel.nerf { color: #c0483e; }
.pn-glabel.rework { color: #6a52c8; }
.pn-item { padding: 8px 10px; border-radius: 12px; margin-bottom: 8px;
  background: var(--card, #fff); border: var(--bw, 1px) solid var(--line); border-left-width: 4px; }
.pn-item.system { border-left-color: var(--primary); }
.pn-item.buff { border-left-color: #3fa66b; }
.pn-item.nerf { border-left-color: #d2564b; }
.pn-item.rework { border-left-color: #7a63d6; }
.pn-head { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.pn-face { font-size: 1.35rem; line-height: 1; flex: none; }
.pn-name { font-size: .9rem; }
.pn-lines { margin: 0; padding-left: 18px; }
.pn-lines li { font-size: .8rem; line-height: 1.5; color: var(--ink); overflow-wrap: anywhere; }
.pn-from { color: var(--muted); }
.pn-from.strike { text-decoration: line-through; }
.pn-arrow { color: var(--muted); margin: 0 4px; }
.pn-to { color: var(--ink); }
.pn-tag { display: inline-block; font-size: .7rem; font-weight: 800; padding: 0 6px; border-radius: 999px; background: var(--mint, #d8f3e6); color: #1f6b45; }
.pn-note-btn { all: unset; cursor: pointer; font-size: .74rem; font-weight: 700; color: var(--muted); margin-top: 4px; }
.pn-note-btn:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: 4px; }
.pn-note { font-size: .78rem; font-style: italic; color: var(--muted); line-height: 1.5; margin: 4px 0 0; padding-left: 8px; border-left: 2px solid var(--line); }
.pn-outro { font-size: .84rem; font-weight: 700; text-align: center; margin: 14px 0 6px; }
</style>

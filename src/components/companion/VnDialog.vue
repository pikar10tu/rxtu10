<!-- 💬 ฉากคุยแบบ visual novel: กรอบล่าง ตัวละครครึ่งตัว ตัวอักษรทยอยพิมพ์ · บทเรา ('me') = ปุ่มให้กดเสมอ
     lines = [['n'|'me', ข้อความ]] จบแล้ว emit end · ask = { text, options: [{ key, label, img, disabled }] } ต่อท้าย → emit pick -->
<template>
  <Teleport to="body">
    <div class="vn" role="dialog" aria-modal="true" :aria-label="'คุยกับ' + npc.name" @click.self="tap">
      <div class="vn-por" @click.self="tap">
        <div class="vn-fig"><DollFigure :eq="npc.eq" :scale="7" :aura="false" :label="npc.name" /></div>
        <div v-if="done && choices" class="vn-ch">
          <button v-for="o in choices" :key="o.key" type="button" :disabled="o.disabled || busy" @click.stop="choose(o)">
            <span class="vn-tri" aria-hidden="true"></span><img v-if="o.img" :src="o.img" alt="" width="24"><span>{{ o.label }}<small v-if="o.was" class="vn-was"><s>{{ o.was }}</s> <em>{{ o.tag }}</em></small></span>
          </button>
        </div>
      </div>
      <div class="vn-box" role="button" tabindex="0" @click="tap" @keydown.enter="tap" @keydown.space.prevent="tap">
        <span class="vn-nm">{{ npc.name }}</span>
        <span><component :is="s.b ? 'b' : 'span'" v-for="(s, j) in shown" :key="j" :class="{ 'vn-b': s.b }">{{ s.t }}</component></span>
        <span v-if="done && !choices" class="vn-ar" aria-hidden="true">▼</span>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import DollFigure from '../doll/DollFigure.vue'

const props = defineProps({ npc: { type: Object, required: true }, lines: { type: Array, default: () => [] }, ask: { type: Object, default: null }, busy: Boolean })
const emit = defineEmits(['end', 'pick'])
const i = ref(0), n = ref(0)
const asking = computed(() => i.value >= props.lines.length && !!props.ask)
const raw = computed(() => (asking.value ? props.ask.text : props.lines[i.value]?.[1]) || '')
// **ตัวหนา** → แยกเป็นท่อน (ไม่ใช้ v-html)
const parts = computed(() => raw.value.split('**').map((t, j) => ({ t, b: j % 2 === 1 })))
const text = computed(() => parts.value.map(p => p.t).join(''))
const shown = computed(() => { let left = n.value; return parts.value.map(p => { const t = p.t.slice(0, Math.max(0, left)); left -= p.t.length; return { t, b: p.b } }).filter(p => p.t) })
const mine = computed(() => (!asking.value && props.lines[i.value + 1]?.[0] === 'me' ? props.lines[i.value + 1][1] : null))
const choices = computed(() => (asking.value ? props.ask.options : mine.value ? [{ key: 'me', label: mine.value }] : null))
const done = computed(() => n.value >= text.value.length)
let timer = 0
watch(text, () => {
  clearInterval(timer); n.value = 0
  timer = setInterval(() => { n.value++; if (done.value) clearInterval(timer) }, 28)
}, { immediate: true })
onBeforeUnmount(() => clearInterval(timer))
function go(step) {
  if (i.value + step >= props.lines.length && !props.ask) { emit('end'); return }
  i.value += step
}
function tap() { if (!done.value) n.value = text.value.length; else if (!choices.value) go(1) }
function choose(o) { if (asking.value) emit('pick', o.key); else go(2) }
</script>

<style scoped>
.vn { position: fixed; inset: 0; z-index: 410; box-sizing: border-box; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; padding: 0 12px calc(12px + env(safe-area-inset-bottom, 0px)); background: linear-gradient(rgba(30, 42, 66, .12), rgba(30, 42, 66, .62)); }
.vn > * { width: 100%; max-width: 640px; }
.vn-por { position: relative; height: min(250px, calc(100dvh - 160px)); overflow: hidden; }
.vn-fig { position: absolute; left: -70px; top: 0; pointer-events: none; }
@media (max-width: 400px) { .vn-fig { left: -104px; } }
.vn-ch { position: absolute; right: 2px; bottom: 18px; display: grid; gap: 8px; max-width: 64%; min-width: 46%; }
.vn-ch button { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 12px; border: 2px solid var(--primary); border-radius: 12px; background: #fff; color: #33415c; font: inherit; font-weight: 700; text-align: left; cursor: pointer; }
.vn-ch button:disabled { opacity: .55; cursor: default; }
.vn-was { display: block; font-size: .75rem; }
.vn-was em { padding: 0 6px; border-radius: 99px; background: #d6336c; color: #fff; font-style: normal; font-weight: 800; }
.vn-ch img { image-rendering: pixelated; flex: none; }
.vn-tri { flex: none; border: 5px solid transparent; border-left: 8px solid #c94f7c; border-right: 0; }
.vn-box { position: relative; box-sizing: border-box; min-height: 124px; padding: 22px 18px 20px; border: 3px solid var(--primary); border-radius: 16px; background: #fff; color: #33415c; font-size: 1.05rem; line-height: 1.6; cursor: pointer; }
.vn-nm { position: absolute; top: -17px; left: 14px; padding: 2px 14px; border-radius: 10px; background: var(--primary); color: #fff; font-weight: 800; font-size: .9rem; }
.vn-b { white-space: nowrap; font-weight: 800; color: #c94f7c; }
.vn-ar { position: absolute; right: 16px; bottom: 6px; color: var(--accent); animation: vn-bob .7s infinite alternate; }
@keyframes vn-bob { to { transform: translateY(4px); } }
</style>

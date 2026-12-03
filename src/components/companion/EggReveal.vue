<!-- 🥚 เปิดไข่ — ข้อมูลบันทึกเสร็จก่อนแล้ว ตรงนี้แค่อนิเมชัน ปิดกลางทางไม่หาย -->
<template>
  <Teleport to="body">
    <div class="er" role="dialog" aria-modal="true" aria-label="เปิดไข่">
      <div class="er-card">
        <template v-if="!out"><img class="er-egg" :src="eggArt('old')" alt="ไข่กำลังฟัก"><p>มีอะไรขยับอยู่ข้างใน...</p></template>
        <template v-else>
          <b class="er-h">{{ c.secret ? '✨ ซีเครต! ✨' : 'ได้คู่หูใหม่!' }}</b>
          <div class="er-fig"><CompanionFigure :ckey="ckey" :star="1" :scale="3.6" /></div>
          <b>{{ c.name }}</b><span>{{ c.variant }}</span>
          <button type="button" class="er-btn" @click="$emit('close')">เย้!</button>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import CompanionFigure from './CompanionFigure.vue'
import { COMPANION } from '../../data/companions.js'
import { eggArt, playEggChime, playCompanionVoice } from '../../utils/companionArt.js'

const props = defineProps({ ckey: { type: String, required: true } })
defineEmits(['close'])
const c = computed(() => COMPANION[props.ckey])
const out = ref(false)
let t1, t2
onMounted(() => {
  t1 = setTimeout(() => {
    out.value = true; playEggChime(c.value.secret)
    t2 = setTimeout(() => playCompanionVoice(c.value.sp), 450)
  }, 1300)
})
onBeforeUnmount(() => { clearTimeout(t1); clearTimeout(t2) })
</script>

<style scoped>
.er { position: fixed; inset: 0; z-index: 420; display: grid; place-items: center; padding: 12px 16px; overflow-y: auto; background: rgba(30, 42, 66, .68); }
.er-card { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 8px; box-sizing: border-box; width: 100%; max-width: 340px; min-height: 340px; align-content: center; padding: 20px; border-radius: 20px; background: #fff; color: #33415c; text-align: center; overflow: hidden; }
.er-egg { height: 130px; image-rendering: pixelated; animation: er-shake .25s 5; }
.er-fig { position: relative; width: 100%; height: 210px; display: flex; justify-content: center; animation: er-pop .45s; }
.er-fig :deep(canvas) { margin-top: -98px; }
@media (max-height: 430px) { .er-card { min-height: 0; padding: 12px; gap: 4px; } .er-fig { height: 160px; } .er-fig :deep(canvas) { margin-top: -123px; } .er-egg { height: 100px; } }
.er-h { color: #c94f7c; font-size: 1.15rem; }
.er-btn { min-height: 44px; min-width: 140px; border: 0; border-radius: 12px; background: var(--primary); color: #fff; font: inherit; font-weight: 800; cursor: pointer; }
@keyframes er-shake { 25% { transform: rotate(-9deg); } 75% { transform: rotate(9deg); } }
@keyframes er-pop { from { transform: scale(.1); } 70% { transform: scale(1.15); } }
</style>

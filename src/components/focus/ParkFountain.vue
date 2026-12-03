<!-- ⛲ น้ำพุ (utils/parkFountain.js) part = base | top · วาด ~8 เฟรม/วิ เฉพาะตอนอยู่ในจอ -->
<template><canvas ref="cv" class="pkf" :width="D.w" :height="D.h" aria-hidden="true"></canvas></template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { BASE, TOP, drawBase, drawTop } from '../../utils/parkFountain.js'

const props = defineProps({ part: { type: String, required: true }, night: Boolean })
const D = props.part === 'base' ? BASE : TOP
const cv = ref(null)
let iv = 0, io = null, seen = true
onMounted(() => {
  const g = cv.value.getContext('2d')
  const paint = () => { if (seen && !document.hidden) (props.part === 'base' ? drawBase : drawTop)(g, Math.floor(performance.now() / 120), props.night) }
  paint(); iv = setInterval(paint, 120)
  io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting })
  io.observe(cv.value)
})
onBeforeUnmount(() => { clearInterval(iv); io?.disconnect() })
</script>

<style scoped>
.pkf { display: block; width: 100%; image-rendering: pixelated; pointer-events: none; }
</style>

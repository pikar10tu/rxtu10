<!-- เงาดำของตัวที่ยังไม่ปลดล็อก: ใช้ mask ไม่ใช่ <img>+filter เพราะกดค้าง/เลือกรูปแล้วเบราว์เซอร์โชว์ไฟล์จริง -->
<template><span class="sil" aria-hidden="true" :style="{ maskImage: m, WebkitMaskImage: m }"></span></template>

<script setup>
import { computed } from 'vue'
const props = defineProps({ src: { type: String, required: true } })
const m = computed(() => `url("${import.meta.env.BASE_URL}${props.src}")`)
</script>

<style scoped>
.sil {
  display: inline-block; width: 1em; height: 1em; vertical-align: -0.125em; background: #000; pointer-events: none;
  -webkit-mask-size: contain; mask-size: contain; -webkit-mask-position: center; mask-position: center;
  -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;
}
</style>

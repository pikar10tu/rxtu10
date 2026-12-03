<!-- 💡 แสงไฟสวนตอนเย็น/กลางคืน: วงแสงบนพื้น (ใต้ตัวคน) + แสงหัวโคม · ภาพนิ่งล้วน (วัด 3 ธ.ค.: หัวโคมกะพริบ 16 ดวงกิน ~25 fps) ไม่มีอะไรขยับ
     floor = ชั้นพื้น · air = ชั้นหัวโคม (เหนือคน ใต้ป้ายห้อง) -->
<template>
  <div class="pl" :class="[layer, tod]" aria-hidden="true">
    <template v-if="layer === 'floor'">
      <i v-for="(l, i) in LAMPS" :key="i" class="pool" :style="at(l[0], l[1] + 1)"></i>
      <i class="pool water" :style="at(160, 101)"></i>
      <i class="pool herd" :style="at(PARK_HERDER[0], PARK_HERDER[1])"></i>
    </template>
    <template v-else>
      <i v-for="(l, i) in LAMPS" :key="i" class="head" :style="at(l[0] + 0.5, l[1] - 11.5)"></i>
    </template>
  </div>
</template>

<script setup>
import { PARK_LAMPS as LAMPS, PARK_HERDER } from '../../utils/focusLayout.js'

defineProps({ layer: { type: String, required: true }, tod: { type: String, required: true } })
const at = (x, y) => ({ left: x / 320 * 100 + '%', top: y / 200 * 100 + '%' })
</script>

<style scoped>
.pl { position: absolute; inset: 0; pointer-events: none; }
.pl.floor { z-index: 0; }
.pl.air { z-index: 6500; }
.pl i { position: absolute; transform: translate(-50%, -50%); border-radius: 50%; }
.pool { width: 23%; aspect-ratio: 1.5; background: radial-gradient(closest-side, rgba(255, 214, 130, .62), rgba(255, 196, 100, .3) 45%, rgba(255, 190, 90, 0)); }
.pool.water { width: 24%; aspect-ratio: 1.4; background: radial-gradient(closest-side, rgba(140, 235, 255, .6), rgba(120, 190, 255, .26) 50%, rgba(120, 180, 255, 0)); }
.pool.herd { width: 13%; background: radial-gradient(closest-side, rgba(255, 220, 150, .5), rgba(255, 200, 110, 0)); }
.dusk .pool { opacity: .5; }
.head { width: 5.6%; aspect-ratio: 1; background: radial-gradient(closest-side, rgba(255, 246, 205, .95), rgba(255, 214, 120, .5) 35%, rgba(255, 200, 100, 0)); }
.dusk .head { opacity: .7; }
</style>

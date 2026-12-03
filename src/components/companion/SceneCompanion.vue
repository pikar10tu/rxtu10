<!-- 🐾 คู่หูลอยข้างอวาตาร์ใน ResidenceScene (หน้าแรก/หน้าฉัน/การ์ดโปรไฟล์) · to = แตะแล้วไปไหน ('' = แตะแล้วลูบ กระโดด+ร้อง)
     เก็บน้องไว้ (stowed) = ปุ่ม 🐾 ที่เดิม ให้ยังเข้าหน้าคู่หูได้ -->
<template>
  <RouterLink v-if="stowed" :to="to" class="sc-nest" aria-label="คู่หูของฉัน เลือกตัวที่จะพาออกมา" :style="{ left: headX + dx * k + 'px', top: headY + 54 * k + 'px' }" @click.stop><Emoji char="🐾" /> คู่หู</RouterLink>
  <component :is="to ? RouterLink : 'button'" v-else-if="ckey" :to="to || undefined" :type="to ? undefined : 'button'" class="sc" :aria-label="to ? 'คู่หู' : 'ลูบคู่หู'" :style="{ left: headX + dx * k + 'px', top: headY + SCENE_COMP.bottom * k + 'px', '--k': k }" @click.stop="to || pet()">
    <CompanionFigure ref="fig" layer="body" :ckey="ckey" :star="star" :scale="SCENE_COMP.scale * k" />
  </component>
</template>

<script setup>
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { COMPANION } from '../../data/companions.js'
import { playCompanionVoice } from '../../utils/companionArt.js'
import { SCENE_COMP } from '../../utils/companion.js'
import Emoji from '../shared/Emoji.vue'
import CompanionFigure from './CompanionFigure.vue'

const props = defineProps({ ckey: { type: String, default: '' }, star: { type: Number, default: 1 }, stowed: Boolean, to: { type: String, default: '' }, headX: { type: Number, required: true }, headY: { type: Number, required: true }, k: { type: Number, default: 1 }, dx: { type: Number, default: 68 } })
const fig = ref(null)
function pet() { fig.value?.joy(6); playCompanionVoice(COMPANION[props.ckey].sp) }
</script>

<style scoped>
.sc { position: absolute; width: 0; height: 0; z-index: 1; display: flex; justify-content: center; align-items: flex-end; padding: 0; border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.sc::after { content: ''; position: absolute; left: calc(-34px * var(--k)); bottom: calc(40px * var(--k)); width: calc(68px * var(--k)); height: calc(68px * var(--k)); }
.sc-nest { position: absolute; z-index: 1; transform: translate(-50%, -50%); padding: 8px 12px; border-radius: 99px; background: rgba(255, 255, 255, .92); box-shadow: var(--pop); color: #4a3430; font-size: .75rem; font-weight: 800; white-space: nowrap; text-decoration: none; }
.sc-nest::after { content: ''; position: absolute; inset: -6px; }
</style>

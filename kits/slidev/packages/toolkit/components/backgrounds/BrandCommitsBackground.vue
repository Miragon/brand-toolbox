<script setup lang="ts">
/**
 * BrandCommitsBackground: a commit graph that keeps growing, tilted into space.
 * Branches leave the main line and merge back, and the newest commits glow.
 *
 * Mounted by `cover` and `closing` for `background: commits`.
 */
import { useId } from 'vue'
import { ease } from './ease'
import TiltedStage, { type DrawMoment } from './TiltedStage.vue'

const MAIN = 420
const HEAD = 1400
const PERIOD = 1320
const REPEATS = [0, PERIOD, 2 * PERIOD]
const SPEED = 30
const COMMIT_RADIUS = 15
const APPEARING_LENGTH = 70
const GLOW_LENGTH = 420
const BEATS_PER_SECOND = 0.45

const BRANCHES = [
  `M0 ${MAIN} H${PERIOD}`,
  `M90 ${MAIN} C150 ${MAIN} 140 290 200 290 H600 C660 290 650 ${MAIN} 710 ${MAIN}`,
  `M300 290 C360 290 350 160 410 160 H800 C860 160 850 290 910 290 H1060 C1120 290 1110 ${MAIN} 1170 ${MAIN}`,
  `M520 ${MAIN} C580 ${MAIN} 570 550 630 550 H960 C1020 550 1010 ${MAIN} 1070 ${MAIN}`,
  `M760 550 C820 550 810 680 870 680 H1180 C1240 680 1230 ${MAIN} 1300 ${MAIN}`,
]
const COMMITS = [
  ...[90, 300, 430, 520, 620, 710, 810, 900, 1070, 1170, 1260].map((x) => [x, MAIN]),
  ...[200, 300, 390, 470, 600, 980, 1060].map((x) => [x, 290]),
  ...[520, 610, 690, 770].map((x) => [x, 160]),
  ...[640, 760, 850, 940].map((x) => [x, 550]),
  ...[900, 1010, 1100].map((x) => [x, 680]),
]

const id = useId()

function prepare(root: SVGSVGElement): DrawMoment {
  const graph = [...root.querySelectorAll<SVGGElement>('.graph')]
  const halo = root.querySelector<SVGCircleElement>('.halo')!
  const commits = [...root.querySelectorAll<SVGCircleElement>('.commit')].map((node) => ({ node, x: Number(node.getAttribute('cx')) }))

  return (seconds) => {
    const scrolled = (seconds * SPEED) % PERIOD
    for (const layer of graph) layer.setAttribute('transform', `translate(${(-scrolled).toFixed(2)} 0)`)
    for (const { node, x } of commits) {
      const age = HEAD - (x - scrolled)
      const glow = 1 - ease(0, GLOW_LENGTH, age)
      node.setAttribute('r', (COMMIT_RADIUS * ease(0, APPEARING_LENGTH, age)).toFixed(2))
      node.style.fill = `color-mix(in srgb, var(--miragon-white) ${(glow * 85).toFixed(1)}%, var(--miragon-blue-link))`
    }
    const beat = (seconds * BEATS_PER_SECOND) % 1
    halo.setAttribute('r', (17 + 38 * beat).toFixed(1))
    halo.setAttribute('stroke-opacity', (0.6 * (1 - beat) ** 2).toFixed(3))
  }
}
</script>

<template>
  <TiltedStage :prepare="prepare">
    <defs>
      <clipPath :id="`${id}-until-head`"><rect x="-400" y="-400" :width="HEAD + 400" height="1800" /></clipPath>
    </defs>
    <g :clip-path="`url(#${id}-until-head)`">
      <g class="graph">
        <g v-for="shift in REPEATS" :key="shift" :transform="`translate(${shift} 0)`">
          <path v-for="d in BRANCHES" :d="d" stroke-opacity=".85" />
        </g>
      </g>
    </g>
    <g class="graph">
      <template v-for="shift in REPEATS" :key="shift">
        <circle v-for="[x, y] in COMMITS" class="commit" :cx="x + shift" :cy="y" />
      </template>
    </g>
    <circle class="head" :cx="HEAD" :cy="MAIN" r="17" />
    <circle class="halo" :cx="HEAD" :cy="MAIN" />
  </TiltedStage>
</template>

<style scoped>
.graph { stroke-width: 2.6; }
.head {
  fill: var(--miragon-white);
  stroke: none;
}
</style>

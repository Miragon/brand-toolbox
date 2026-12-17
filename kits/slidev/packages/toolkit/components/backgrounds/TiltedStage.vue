<script setup lang="ts">
/**
 * TiltedStage: the brand-blue stage behind the line-art backgrounds of `cover`
 * and `closing` (process, code, commits).
 *
 * The slot holds the model in flat coordinates; the stage tilts it into space
 * and fades it out to the left and behind the title, so white type stays
 * readable. `prepare` gets the mounted SVG and returns the function that draws
 * one moment. The stage owns the clock: it rests while the slide is out of
 * view, and stays on the first frame in print and with reduced motion.
 * Plain SVG: it needs no WebGL.
 */
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { useNav } from '@slidev/client'
import { ease } from './ease'

export type DrawMoment = (seconds: number, elapsed: number) => void

const props = defineProps<{ prepare: (root: SVGSVGElement) => DrawMoment }>()

const FIRST_FRAME_AT = 9
const LONGEST_STEP = 0.1

const OFFSETS = Array.from({ length: 15 }, (_, index) => index / 14)
const FADE_TO_LEFT = OFFSETS.map((offset) => ({ offset, opacity: 0.05 * ease(0, 0.3, offset) + 0.75 * ease(0.42, 1.02, offset) }))
const FADE_BEHIND_TITLE = OFFSETS.map((offset) => ({ offset, opacity: 0.85 * (1 - ease(0.45, 1, offset)) }))

const id = useId()
const svg = ref<SVGSVGElement | null>(null)
const { isPrintMode } = useNav()
let stop = () => {}

function playWhileVisible(root: SVGSVGElement, draw: DrawMoment) {
  let seconds = FIRST_FRAME_AT
  let lastFrameAt = 0
  let frame = 0
  function tick(now: number) {
    const elapsed = Math.min((now - lastFrameAt) / 1000, LONGEST_STEP)
    lastFrameAt = now
    seconds += elapsed
    draw(seconds, elapsed)
    frame = requestAnimationFrame(tick)
  }
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame)
    if (!entry.isIntersecting) return
    lastFrameAt = performance.now()
    frame = requestAnimationFrame(tick)
  })
  visibility.observe(root)
  return () => {
    visibility.disconnect()
    cancelAnimationFrame(frame)
  }
}

onMounted(() => {
  const draw = props.prepare(svg.value!)
  draw(FIRST_FRAME_AT, 0)
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!isPrintMode.value && !reducedMotion) stop = playWhileVisible(svg.value!, draw)
})
onBeforeUnmount(() => stop())
</script>

<template>
  <svg ref="svg" class="tilted-stage" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient :id="`${id}-left`" x1="0" x2="1">
        <stop v-for="{ offset, opacity } in FADE_TO_LEFT" :key="offset" class="show" :offset="offset" :stop-opacity="opacity" />
      </linearGradient>
      <radialGradient :id="`${id}-title`">
        <stop v-for="{ offset, opacity } in FADE_BEHIND_TITLE" :key="offset" class="hide" :offset="offset" :stop-opacity="opacity" />
      </radialGradient>
      <mask :id="`${id}-fade`" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="900">
        <rect width="1600" height="900" :fill="`url(#${id}-left)`" />
        <ellipse cx="640" cy="440" rx="640" ry="230" :fill="`url(#${id}-title)`" />
      </mask>
    </defs>
    <g :mask="`url(#${id}-fade)`">
      <g class="model" transform="matrix(1.08 -.45 .78 .55 -330 790)">
        <slot />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.tilted-stage {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  background: linear-gradient(
    to top right,
    var(--miragon-blue-link),
    var(--miragon-blue) 50% 72%,
    color-mix(in srgb, var(--miragon-blue-bright) 70%, var(--miragon-blue))
  );
}
.show { stop-color: var(--miragon-white); }
.hide { stop-color: var(--miragon-black); }
.model {
  fill: none;
  stroke: var(--miragon-white);
  stroke-width: 1.75;
  stroke-linejoin: round;
}
</style>

<script setup lang="ts">
/**
 * BrandProcessBackground: a BPMN process at work, tilted into space.
 *
 * Mounted by `cover` and `closing` for `background: process`. Light pulses
 * travel along the sequence flows and the shapes they reach brighten slowly.
 */
import { useId } from 'vue'
import TiltedStage, { type DrawMoment } from './TiltedStage.vue'

interface Point { x: number, y: number }

const TASKS = [[930, 150], [1230, 150], [1000, 400], [1290, 330], [1290, 520], [1010, 690], [1330, 740], [560, 96], [430, 772]]
const GATEWAYS = [[1130, 400], [790, 400], [1180, 690], [1470, 425]]
const INTERMEDIATE_EVENTS = [[760, 150], [860, 690]]
const END_EVENTS = [[1500, 150], [1480, 740]]

const FLOWS = {
  invoiceIn: 'M-20 96 H505',
  invoiceToEvent: 'M615 96 H680 Q700 96 700 116 V130 Q700 150 720 150 H738',
  topEventToTask: 'M782 150 H875',
  topTaskToTask: 'M985 150 H1175',
  topTaskToEnd: 'M1285 150 H1478',
  mainIn: 'M-20 400 H762',
  mainToTask: 'M818 400 H945',
  mainTaskToSplit: 'M1055 400 H1102',
  mainToTop: 'M790 372 V262 Q790 242 810 242 H910 Q930 242 930 222 V190',
  splitToUpper: 'M1130 372 V350 Q1130 330 1150 330 H1235',
  splitToLower: 'M1130 428 V500 Q1130 520 1150 520 H1235',
  upperToJoin: 'M1345 330 H1450 Q1470 330 1470 350 V397',
  lowerToJoin: 'M1345 520 H1450 Q1470 520 1470 500 V453',
  joinOut: 'M1498 425 H1620',
  mainToBottom: 'M790 428 V670 Q790 690 810 690 H838',
  bottomEventToTask: 'M882 690 H955',
  bottomTaskToGateway: 'M1065 690 H1152',
  bottomToLower: 'M1180 662 V600 Q1180 580 1200 580 H1270 Q1290 580 1290 560',
  bottomToTask: 'M1208 690 H1222 Q1242 690 1242 710 V720 Q1242 740 1262 740 H1275',
  bottomTaskToEnd: 'M1385 740 H1458',
  orderIn: 'M-20 772 H375',
  orderToEvent: 'M485 772 H840 Q860 772 860 752 V712',
}
type Flow = keyof typeof FLOWS

const ROUTES: { flows: Flow[], duration: number, delay: number }[] = [
  { flows: ['invoiceIn', 'invoiceToEvent', 'topEventToTask', 'topTaskToTask', 'topTaskToEnd'], duration: 17, delay: 0 },
  { flows: ['mainIn', 'mainToTask', 'mainTaskToSplit', 'splitToUpper', 'upperToJoin', 'joinOut'], duration: 15, delay: 2 },
  { flows: ['mainIn', 'mainToTask', 'mainTaskToSplit', 'splitToLower', 'lowerToJoin', 'joinOut'], duration: 16, delay: 9 },
  { flows: ['mainIn', 'mainToBottom', 'bottomEventToTask', 'bottomTaskToGateway', 'bottomToTask', 'bottomTaskToEnd'], duration: 18, delay: 5 },
  { flows: ['orderIn', 'orderToEvent', 'bottomEventToTask', 'bottomTaskToGateway', 'bottomToLower', 'lowerToJoin', 'joinOut'], duration: 20, delay: 11 },
  { flows: ['mainIn', 'mainToTop', 'topTaskToTask', 'topTaskToEnd'], duration: 17, delay: 13 },
]

const SAMPLE_DISTANCE = 2
const PULSE_SEGMENTS = 16
const SAMPLES_PER_SEGMENT = 8
const PULSE_LENGTH = PULSE_SEGMENTS * SAMPLES_PER_SEGMENT
const WARM_RADIUS = 60
const WARM_UP_SECONDS = 5
const WARM_UP_STEP = 0.1

const PULSE_OPACITY = Array.from({ length: PULSE_SEGMENTS }, (_, index) => 0.95 * Math.sin((Math.PI * (index + 0.5)) / PULSE_SEGMENTS) ** 2)

const id = useId()

function samplesAlong(paths: SVGPathElement[]): Point[] {
  const corners = paths.flatMap((path) => {
    const length = path.getTotalLength()
    const count = Math.ceil(length / SAMPLE_DISTANCE)
    return Array.from({ length: count + 1 }, (_, index) => path.getPointAtLength((index / count) * length))
  })
  return corners.flatMap((point, index) => {
    const previous = corners[index - 1] ?? point
    const steps = Math.max(1, Math.round(Math.hypot(point.x - previous.x, point.y - previous.y) / SAMPLE_DISTANCE))
    return Array.from({ length: steps }, (_, step) => ({
      x: previous.x + ((point.x - previous.x) * (step + 1)) / steps,
      y: previous.y + ((point.y - previous.y) * (step + 1)) / steps,
    }))
  })
}

function prepare(root: SVGSVGElement): DrawMoment {
  const routes = ROUTES.map(({ flows, duration, delay }, index) => ({
    duration,
    delay,
    samples: samplesAlong(flows.map((flow) => root.querySelector<SVGPathElement>(`[data-flow="${flow}"]`)!)),
    segments: [...root.querySelectorAll<SVGPathElement>(`[data-pulse="${index}"] path`)],
  }))
  const shapes = [...root.querySelectorAll<SVGGraphicsElement>('.shape')].map((node) => {
    const { x, y, width, height } = node.getBBox()
    return { node, x: x + width / 2, y: y + height / 2, warmth: 0, drawnWarmth: -1 }
  })

  function draw(seconds: number, elapsed: number) {
    const reached: Point[] = []
    for (const { samples, segments, duration, delay } of routes) {
      const front = Math.round((((seconds + delay) % duration) / duration) * (samples.length + PULSE_LENGTH))
      segments.forEach((segment, index) => {
        const end = front - index * SAMPLES_PER_SEGMENT
        const run = samples.slice(Math.max(end - SAMPLES_PER_SEGMENT, 0), Math.max(end + 1, 0))
        segment.setAttribute('d', run.length > 1 ? `M${run.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}` : '')
      })
      const middle = samples[front - PULSE_LENGTH / 2]
      if (middle) reached.push(middle)
    }
    for (const shape of shapes) {
      const target = reached.some(({ x, y }) => Math.hypot(shape.x - x, shape.y - y) < WARM_RADIUS) ? 1 : 0
      shape.warmth += (target - shape.warmth) * (1 - Math.exp(-elapsed * (target ? 2.6 : 0.7)))
      if (Math.abs(shape.warmth - shape.drawnWarmth) < 0.004) continue
      shape.drawnWarmth = shape.warmth
      shape.node.style.fill = `color-mix(in srgb, var(--miragon-white) ${(shape.warmth * 34).toFixed(1)}%, var(--miragon-blue-link))`
      shape.node.style.strokeOpacity = (0.7 + 0.3 * shape.warmth).toFixed(3)
    }
  }

  let warm = false
  return (seconds, elapsed) => {
    if (!warm) for (let lead = WARM_UP_SECONDS; lead > 0; lead -= WARM_UP_STEP) draw(seconds - lead, WARM_UP_STEP)
    warm = true
    draw(seconds, elapsed)
  }
}
</script>

<template>
  <TiltedStage :prepare="prepare">
    <defs>
      <marker :id="`${id}-arrow`" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto">
        <path class="arrow" d="M2 1.5 L8 5 L2 8.5" />
      </marker>
    </defs>
    <path v-for="(d, flow) in FLOWS" :key="flow" class="flow" :data-flow="flow" :d="d" :marker-end="`url(#${id}-arrow)`" />
    <g v-for="(route, index) in ROUTES" :key="index" class="pulse" :data-pulse="index">
      <path v-for="opacity in PULSE_OPACITY" :stroke-opacity="opacity" />
    </g>
    <rect v-for="[x, y] in TASKS" class="shape" :x="x - 55" :y="y - 36" width="110" height="72" rx="16" />
    <path v-for="[x, y] in GATEWAYS" class="shape" :d="`M${x} ${y - 28} l28 28 l-28 28 l-28 -28 Z`" />
    <template v-for="[x, y] in INTERMEDIATE_EVENTS">
      <circle class="shape" :cx="x" :cy="y" r="22" />
      <circle class="inner-ring" :cx="x" :cy="y" r="17" />
    </template>
    <circle v-for="[x, y] in END_EVENTS" class="shape end-event" :cx="x" :cy="y" r="22" />
  </TiltedStage>
</template>

<style scoped>
.arrow {
  fill: none;
  stroke: var(--miragon-white);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.flow,
.inner-ring { stroke-opacity: 0.6; }
.pulse { stroke-width: 3.6; }
.shape { fill: var(--miragon-blue-link); }
.end-event { stroke-width: 4; }
</style>

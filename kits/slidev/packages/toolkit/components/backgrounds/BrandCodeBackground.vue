<script setup lang="ts">
/**
 * BrandCodeBackground: source code being written, line by line, tilted into
 * space. Every token is a bar, so nothing competes with the title as text.
 *
 * Mounted by `cover` and `closing` for `background: code`.
 */
import { ease } from './ease'
import TiltedStage, { type DrawMoment } from './TiltedStage.vue'

interface Line { indent: number, tokens: number[] }

const SOURCE: Line[] = [
  { indent: 0, tokens: [128, 62, 150] },
  { indent: 0, tokens: [46, 176, 118, 84] },
  { indent: 1, tokens: [44, 92, 20, 168] },
  { indent: 1, tokens: [44, 118, 20, 96, 130] },
  { indent: 0, tokens: [] },
  { indent: 1, tokens: [66, 60] },
  { indent: 2, tokens: [110, 30, 124] },
  { indent: 2, tokens: [150, 30, 88, 96] },
  { indent: 2, tokens: [58, 30, 142] },
  { indent: 1, tokens: [16] },
  { indent: 0, tokens: [16] },
  { indent: 0, tokens: [] },
  { indent: 0, tokens: [46, 138, 92] },
  { indent: 1, tokens: [72, 108, 64] },
  { indent: 2, tokens: [96, 150] },
  { indent: 2, tokens: [124, 58, 90] },
  { indent: 1, tokens: [16] },
  { indent: 1, tokens: [66, 170, 40] },
  { indent: 0, tokens: [16] },
  { indent: 0, tokens: [] },
]
const TOKEN_OPACITY = [0.95, 0.5, 0.34, 0.62, 0.44]
const TOKEN_GAP = 14
const INDENT = 46
const LEFT_EDGE = 950
const WRITTEN_AT = 650
const LINE_HEIGHT = 37
const VISIBLE_LINES = 24
const SECONDS_PER_LINE = 1.7
const WRITING_SHARE = 0.72

function prepare(root: SVGSVGElement): DrawMoment {
  const lines = [...root.querySelectorAll<SVGGElement>('.line')].map((group) => ({ group, tokens: [...group.querySelectorAll('rect')] }))
  const cursor = root.querySelector<SVGRectElement>('.cursor')!

  function drawTokens(rects: SVGRectElement[], { indent, tokens }: Line, writtenLength: number) {
    let x = LEFT_EDGE + indent * INDENT
    let remaining = writtenLength
    rects.forEach((rect, index) => {
      const width = Math.min(tokens[index] ?? 0, Math.max(remaining, 0))
      remaining -= width
      rect.setAttribute('x', String(x))
      rect.setAttribute('width', width.toFixed(1))
      if (width) x += width + TOKEN_GAP
    })
    return x
  }

  return (seconds) => {
    const writing = Math.floor(seconds / SECONDS_PER_LINE)
    const progress = seconds / SECONDS_PER_LINE - writing
    const scrolled = ease(WRITING_SHARE, 1, progress)
    lines.forEach(({ group, tokens }, age) => {
      const line = SOURCE[(writing + SOURCE.length * 2 - age) % SOURCE.length]
      const length = line.tokens.reduce((sum, width) => sum + width, 0)
      const end = drawTokens(tokens, line, age === 0 ? length * ease(0, WRITING_SHARE, progress) : length)
      const y = (WRITTEN_AT - (age + scrolled) * LINE_HEIGHT).toFixed(2)
      group.setAttribute('transform', `translate(0 ${y})`)
      group.setAttribute('opacity', (1 - ease(VISIBLE_LINES - 6, VISIBLE_LINES - 1, age + scrolled)).toFixed(3))
      if (age === 0) cursor.setAttribute('transform', `translate(${end.toFixed(1)} ${y})`)
    })
    cursor.setAttribute('fill-opacity', (0.55 + 0.4 * Math.cos(seconds * 5)).toFixed(3))
  }
}
</script>

<template>
  <TiltedStage :prepare="prepare">
    <g v-for="line in VISIBLE_LINES" :key="line" class="line">
      <rect v-for="opacity in TOKEN_OPACITY" height="13" rx="6.5" :fill-opacity="opacity" />
    </g>
    <rect class="cursor" y="-6" width="11" height="25" rx="2" />
  </TiltedStage>
</template>

<style scoped>
.line,
.cursor {
  fill: var(--miragon-white);
  stroke: none;
}
</style>

<script lang="ts">
import { reactive } from 'vue'
import type { FlowMapData, Rect } from '../utils/flowMap'

// One fetch per map file for the whole deck: the overview and every detail
// slide share it, so a slide that comes later renders at once, and the
// view transition between them finds the boxes already in place.
const cache = reactive(new Map<string, FlowMapData | Error>())
const pending = new Map<string, Promise<void>>()

// What the last slide with this map showed, so the next one can move on from
// there: its view (in map units), its focus, and which slide it was.
const lastView = new Map<string, { region: Rect; focus: string; page: number }>()

function load(url: string) {
  if (cache.has(url) || pending.has(url)) return
  pending.set(
    url,
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status} ${r.statusText}`)
        return r.json()
      })
      .then((data: FlowMapData) => cache.set(url, data))
      .catch((err: Error) => cache.set(url, new Error(`FlowMap: cannot load ${url} (${err.message})`)))
      .finally(() => pending.delete(url)),
  )
}
</script>

<script setup lang="ts">
/**
 * FlowMap: a clickable overview read from left to right (fields of action,
 * channels, services, goal, or any columns you like), whose boxes jump to
 * their detail slides. The detail slide shows the same map, zoomed onto one
 * area with the rest dimmed, and leads back to the overview.
 *
 *   <FlowMap src="/resources/04-diagrams/hiring.flowmap.json" alt="…"></FlowMap>
 *   <FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="attention" back="hiring-map"></FlowMap>
 *
 * The map lives in a JSON file in the chapter's resources/ (columns, nodes on
 * a grid, groups, edges; see the slides skill, references/components.md), so
 * every slide that shows it reads the same file. A node with `to` (a
 * routeAlias or a slide number) is a button.
 *
 * Moving from one slide with the map to the next, the map does not jump: it
 * starts where the last slide left it and pans and zooms to its own view, while
 * the lit boxes fade over. All of that happens inside the clipped frame, so no
 * box ever shows outside it. With `transition: view-transition` on the slides,
 * the frame itself (one transition name per map file) moves between the
 * overview and the detail column.
 *
 * Everything sits in one coordinate system (utils/flowMap.ts) and the text is
 * sized in container units, so the map scales as one picture with its column.
 * Colours are the toolkit's role tokens, so it follows the dark mode.
 */
import { computed, nextTick, ref, useId, watch, watchEffect } from 'vue'
import { onSlideEnter, onSlideLeave, useNav, useSlideContext } from '@slidev/client'
import { focusNames, layoutFlowMap, type FlowMapData, type Rect } from '../utils/flowMap'

const props = withDefaults(
  defineProps<{
    src: string
    focus?: string
    back?: string | number
    backLabel?: string
    zoom?: boolean | string
    maxHeight?: string
    alt?: string
  }>(),
  { focus: '', backLabel: 'Overview', zoom: true, maxHeight: '19rem', alt: '' },
)

const url = computed(() => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return `${base}/${props.src.replace(/^\//, '')}`
})
watchEffect(() => load(url.value))

const entry = computed(() => cache.get(url.value))
const error = computed(() => {
  const e = entry.value
  if (e instanceof Error) return e.message
  if (e && props.focus && !focusNames(e).has(props.focus)) return `FlowMap: focus "${props.focus}" names no node, group or area in ${props.src}`
  return ''
})
const layout = computed(() =>
  entry.value && !error.value ? layoutFlowMap(entry.value as FlowMapData, props.focus) : null,
)

// The focus the boxes show: the slide's own, except for the moment after the
// slide is entered, when it starts from the last slide's and fades over.
const shownFocus = ref(props.focus)
watch(() => props.focus, (f) => (shownFocus.value = f))
const shown = computed(() =>
  layout.value && shownFocus.value !== props.focus ? layoutFlowMap(entry.value as FlowMapData, shownFocus.value) : layout.value,
)

// Unique per map file, so two maps in one deck never share a transition name.
const prefix = computed(() => {
  const file = props.src.split('/').pop() ?? 'map'
  return `fm-${file.replace(/\.json$/i, '').replace(/[^a-zA-Z0-9-]/g, '-')}`
})

// The arrowhead marker is per instance: the same map sits on several slides,
// and url(#id) would pick the first one in the document, often on a hidden slide.
const markerId = `flow-map-head-${useId()}`

// `zoom="false"` in a slide arrives as a string.
const zoomed = computed(() => !!props.focus && props.zoom !== false && props.zoom !== 'false')
const region = computed<Rect>(() => {
  const l = layout.value
  if (!l) return { x: 0, y: 0, w: 1000, h: 470 }
  return zoomed.value ? l.region : { x: 0, y: 0, w: l.width, h: l.height }
})

// A zoom cuts the neighbours at its edges: fade an edge out where the map
// goes on beyond it, so a half box reads as "more this way", not as a glitch.
const fade = computed(() => {
  const r = region.value
  const l = layout.value
  if (!zoomed.value || !l) return {}
  const left = r.x > 0
  const right = r.x + r.w < l.width
  if (!left && !right) return {}
  const mask = `linear-gradient(to right, ${left ? 'transparent, black 9%' : 'black'}, ${right ? 'black 91%, transparent' : 'black'})`
  return { maskImage: mask, WebkitMaskImage: mask }
})

const viewportStyle = computed(() => {
  const r = region.value
  return props.focus
    ? { aspectRatio: `${r.w} / ${r.h}`, width: `min(100%, calc(${props.maxHeight} * ${r.w / r.h}))`, margin: '0 auto', ...fade.value }
    : { aspectRatio: `${r.w} / ${r.h}` }
})
const canvasStyle = computed(() => {
  const r = region.value
  const l = layout.value
  const w = l?.width ?? 1000
  const h = l?.height ?? 470
  return {
    width: `${(w / r.w) * 100}%`,
    left: `${(-r.x / r.w) * 100}%`,
    top: `${(-r.y / r.h) * 100}%`,
    aspectRatio: `${w} / ${h}`,
  }
})

const place = (b: Rect) => {
  const l = layout.value!
  return {
    left: `${(b.x / l.width) * 100}%`,
    top: `${(b.y / l.height) * 100}%`,
    width: `${(b.w / l.width) * 100}%`,
    height: `${(b.h / l.height) * 100}%`,
  }
}
const vt = (id: string) => ({ viewTransitionName: `${prefix.value}-${id}` })

// Entering the slide: draw the canvas where the last slide's view was, then
// let it glide to this slide's view. The canvas is laid out for this slide's
// region R; a transform shows the last region P instead (scaled to R's width,
// centred), and dropping the transform moves it home. Only when the slide we
// come from showed this map, so a jump from elsewhere in the deck starts
// plainly, and only live (not in the PDF export or the overview grid).
const motion = ref<Record<string, string>>({})
const GLIDE_MS = 650
const { $page, $renderContext } = useSlideContext()
onSlideLeave(() => {
  if (layout.value) lastView.set(url.value, { region: region.value, focus: props.focus, page: $page.value })
})
onSlideEnter((_to, from) => nextTick(() => glideFrom(from)))
function glideFrom(from: number | undefined) {
  const prev = lastView.get(url.value)
  const l = layout.value
  const R = region.value
  const live = $renderContext.value === 'slide' || $renderContext.value === 'presenter'
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const same = prev && prev.focus === props.focus && prev.region.x === R.x && prev.region.w === R.w
  if (!prev || prev.page !== from || !l || !live || reduced || same) {
    shownFocus.value = props.focus
    motion.value = {}
    return
  }
  const P = prev.region
  const s = R.w / P.w
  const tx = ((R.x + R.w / 2 - (P.x + P.w / 2) * s) / l.width) * 100
  const ty = ((R.y + R.h / 2 - (P.y + P.h / 2) * s) / l.height) * 100
  shownFocus.value = prev.focus
  motion.value = { transform: `translate(${tx}%, ${ty}%) scale(${s})`, transformOrigin: '0 0', transition: 'none' }
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      shownFocus.value = props.focus
      motion.value = {
        transform: 'translate(0, 0) scale(1)',
        transformOrigin: '0 0',
        transition: `transform ${GLIDE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
      }
    }),
  )
}

const { go } = useNav()
</script>

<template>
  <div class="flow-map" :class="{ 'is-focused': !!focus }" role="group" :aria-label="alt || undefined">
    <p v-if="error" class="flow-map__error">{{ error }}</p>
    <div v-else class="flow-map__viewport" :style="{ ...viewportStyle, ...vt('map') }">
      <div v-if="layout && shown" class="flow-map__canvas" :style="{ ...canvasStyle, ...motion }">
        <span
          v-for="(h, i) in layout.headers"
          :key="`h${i}`"
          class="flow-map__header"
          :style="{ left: `${(h.x / layout.width) * 100}%` }"
        >{{ h.label }}</span>

        <div
          v-for="g in shown.groups"
          :key="g.id"
          class="flow-map__group"
          :class="{ 'is-dashed': g.dashed, 'is-dim': !g.active }"
          :style="place(g)"
        ></div>

        <svg
          class="flow-map__edges"
          :viewBox="`0 0 ${layout.width} ${layout.height}`"
          aria-hidden="true"
        >
          <defs>
            <marker
              :id="markerId"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0 0 L10 5 L0 10 z" class="flow-map__head" />
            </marker>
          </defs>
          <path
            v-for="(e, i) in shown.edges"
            :key="`e${i}`"
            :d="e.d"
            class="flow-map__edge"
            :class="{ 'is-dim': !e.active }"
            :marker-end="`url(#${markerId})`"
          />
        </svg>

        <component
          :is="n.to !== undefined ? 'button' : 'div'"
          v-for="n in shown.nodes"
          :key="n.id"
          :type="n.to !== undefined ? 'button' : undefined"
          class="flow-map__node"
          :class="{
            'is-goal': n.goal,
            'is-link': n.to !== undefined,
            'is-dim': !n.active,
            'is-active': !!shownFocus && n.active,
          }"
          :style="place(n)"
          @click="n.to !== undefined && go(n.to)"
        >
          <span v-if="n.icon" class="flow-map__icon" :class="n.icon" aria-hidden="true"></span>
          <span class="flow-map__label">{{ n.label }}</span>
          <span v-if="n.sub" class="flow-map__sub">{{ n.sub }}</span>
        </component>
      </div>
    </div>

    <button v-if="back !== undefined" type="button" class="flow-map__back" :style="vt('back')" @click="go(back)">
      <span class="i-lucide-arrow-left" aria-hidden="true"></span>
      <span>{{ backLabel }}</span>
    </button>
  </div>
</template>

<style scoped>
.flow-map {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.flow-map__viewport {
  position: relative;
  width: 100%;
  overflow: hidden;
}
.flow-map__canvas {
  position: absolute;
  container-type: inline-size;
}

.flow-map__header {
  position: absolute;
  top: 0;
  font-size: 1.35cqw;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--miragon-accent-text);
  white-space: nowrap;
}

.flow-map__group {
  position: absolute;
  border-radius: 2.2cqw;
  background: var(--miragon-tint);
  border: 1px solid color-mix(in srgb, var(--miragon-accent) 22%, transparent);
  transition: opacity 0.3s ease;
}
.flow-map__group.is-dashed {
  background: transparent;
  border: 1.5px dashed color-mix(in srgb, var(--miragon-accent) 45%, transparent);
}

.flow-map__edges {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.flow-map__edge {
  fill: none;
  stroke: var(--miragon-accent);
  stroke-width: 2.4;
  stroke-linecap: round;
  transition: opacity 0.3s ease;
}
.flow-map__head {
  fill: var(--miragon-accent);
}

.flow-map__node {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35cqw;
  margin: 0;
  padding: 0 0.8cqw;
  border-radius: 1.6cqw;
  background: var(--miragon-surface);
  border: 1.5px solid color-mix(in srgb, var(--miragon-accent) 30%, transparent);
  box-shadow:
    0 1px 2px color-mix(in srgb, var(--miragon-shadow) 8%, transparent),
    0 0.8cqw 2.4cqw color-mix(in srgb, var(--miragon-blue) 12%, transparent);
  color: var(--miragon-text-primary);
  font-family: inherit;
  text-align: center;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease, opacity 0.3s ease;
}
.flow-map__node.is-link {
  cursor: pointer;
}
.flow-map__node.is-link:hover,
.flow-map__node.is-link:focus-visible {
  transform: translateY(-2px);
  border-color: var(--miragon-accent);
  outline: none;
}
.flow-map__icon {
  font-size: 2.6cqw;
  color: var(--miragon-accent);
}
.flow-map__label {
  font-size: 2cqw;
  font-weight: 600;
  line-height: 1.1;
}
.flow-map__sub {
  font-size: 1.35cqw;
  line-height: 1.2;
  color: var(--miragon-text-muted);
}

/* The goal: the map's one green surface, with CI black on it in both modes. */
.flow-map__node.is-goal {
  background: var(--miragon-green);
  border-color: var(--miragon-green);
  color: var(--miragon-black);
}
.flow-map__node.is-goal .flow-map__icon,
.flow-map__node.is-goal .flow-map__sub {
  color: var(--miragon-black);
}

.flow-map__node.is-active {
  border: 2px solid var(--miragon-accent);
}
.flow-map__node.is-goal.is-active {
  border-color: var(--miragon-green);
}
.is-dim {
  opacity: 0.22;
}

.flow-map__back {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.9rem;
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  border: 1px solid var(--miragon-line);
  background: var(--miragon-surface);
  color: var(--miragon-accent-text);
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}
.flow-map__back:hover,
.flow-map__back:focus-visible {
  border-color: var(--miragon-accent);
  outline: none;
}

.flow-map__error {
  color: var(--miragon-danger-text);
  font-size: 0.8rem;
}
</style>

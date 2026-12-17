<script setup lang="ts">
/**
 * showcase — interactive feature explorer (STATIC world, no shader).
 *
 * A numbered pill bar of tabs, one active at a time; the detail panel below
 * cross-fades to the active item. The active tab is Slidev's per-slide click
 * counter, so a tab click and advancing the slide (arrow keys / space) are the
 * same action.
 *
 * Frontmatter props:
 *   title    — slide title (h2-level)
 *   eyebrow  — uppercase kicker
 *   accent   — "blue" | "green" | "mixed" (default mixed)
 *   items    — array of `{ label, body?, icon?, image?, imageAlt? }` objects
 *              (recommended: 3–4 tabs). `body` and `image` are independent: an
 *              item takes either one or both.
 *              `body` is a string (one paragraph) or a string array (bullet list).
 *              A newline in a string `body` starts a new line.
 *              `image` is a served path (e.g. /resources/02-content/team.png)
 *              shown to the right of the `body`, sized from the panel height;
 *              without a `body` it has the panel to itself. `imageAlt` is its
 *              alt text (default "").
 *              `icon` is an optional Iconify class (e.g. "i-lucide-cpu") that
 *              replaces the tab's number; write it literally so UnoCSS
 *              picks it up. It takes the accent colour, like the index.
 *   gap      — CSS length for the space between the tabs and the detail
 *              panel. Default "1rem".
 *   cards    — "top" | "left" (default top). "top" is a tab bar above a wide
 *              detail panel. "left" stacks the tabs in a rail as wide as the
 *              longest label and gives the detail panel the full height beside
 *              them, with an item's
 *              `image` below its text instead of next to it, both centred in the
 *              panel: the variant for
 *              items whose image needs room.
 * Slots:
 *   ::caption:: — optional caption below the detail panel
 */
import { computed } from 'vue'
import { inlineMarkdown } from '../utils/inlineMarkdown'
import { useClickSelection } from '../utils/useClickSelection'
import SegmentedTabs from '../utils/SegmentedTabs.vue'

interface Item {
  label: string
  body?: string | string[]
  icon?: string
  image?: string
  imageAlt?: string
}

const props = withDefaults(
  defineProps<{
    eyebrow?: string
    accent?: 'blue' | 'green' | 'mixed'
    items?: Item[]
    gap?: string
    cards?: 'top' | 'left'
    frontmatter?: Record<string, unknown>
  }>(),
  { accent: 'mixed', items: () => [], gap: '1rem', cards: 'top' },
)

const title = computed(() => props.frontmatter?.title as string | undefined)
const gradientVar = computed(() => `var(--miragon-gradient-${props.accent})`)
// Textakzent ist die Rolle --miragon-accent: hell das Marken-Blau, dunkel Grün.
// Auf hellem Grund erreicht Grün keinen AA-Kontrast (#00E676 = 1.67:1) und
// bleibt dort Flächen- und Grafikakzent, getragen vom Gradient-Token.
const accentVar = 'var(--miragon-accent)'

// The active item is the slide's click step: tab click and arrow key alike.
const lastStep = computed(() => props.items.length - 1)
const { step: selected, goToStep } = useClickSelection(lastStep, 'showcase')
const tabs = computed(() => props.items.map((item) => ({ label: toText(item.label), icon: item.icon })))
const activeItem = computed(() => props.items[selected.value])

// Base-Pfad respektieren (GitHub Pages baut unter /<repo>/). Runtime-Strings
// werden von Vite NICHT umgeschrieben — daher manuell mit BASE_URL auflösen.
// Gleiche Logik wie in content-image.vue.
function withBase(path?: string) {
  if (!path) return path
  if (/^https?:\/\//.test(path)) return path
  return import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\//, '')
}
const activeImageSrc = computed(() => withBase(activeItem.value?.image))

// A body/label line that YAML mis-parsed. An unquoted colon-space (`Foo: bar`)
// is read by YAML as a mapping, so the line arrives here as `{ Foo: 'bar' }`
// instead of the string `'Foo: bar'`. Rebuild the intended string from a
// single-key object (the common case), and coerce anything else, so a
// frontmatter typo (e.g. an unquoted `Foo: bar`) degrades to visible text
// instead of throwing and blanking the whole slide.
function toText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 1) return `${entries[0][0]}: ${entries[0][1]}`
  }
  return String(value ?? '')
}

function inline(value: unknown): string {
  return inlineMarkdown(toText(value).trimEnd()).replace(/\n/g, '<br>')
}

</script>

<template>
  <div class="showcase-layout" :style="{ '--sc-grad': gradientVar, '--sc-accent': accentVar, '--sc-gap': gap }">
    <div class="showcase-inner">
      <header v-if="title || eyebrow" class="showcase-head">
        <span class="showcase-bar" aria-hidden="true"></span>
        <div v-if="eyebrow" class="showcase-eyebrow">{{ eyebrow }}</div>
        <h2 v-if="title" class="showcase-title">{{ title }}</h2>
      </header>

      <div class="showcase-body" :class="`cards-${cards}`">
        <SegmentedTabs
          class="showcase-tabs"
          :tabs="tabs"
          :selected="selected"
          :orientation="cards === 'left' ? 'vertical' : 'horizontal'"
          :aria-label="title"
          @select="goToStep"
        />

        <div class="showcase-detail">
          <transition name="fade-detail" mode="out-in">
            <div :key="selected" :class="{ 'detail-media': activeItem?.image }">
              <ul v-if="Array.isArray(activeItem?.body)" class="detail-list">
                <li v-for="(line, li) in activeItem.body" :key="li" v-html="inline(line)"></li>
              </ul>
              <p v-else-if="activeItem?.body" class="detail-body" v-html="inline(activeItem.body)"></p>
              <img v-if="activeItem?.image" class="detail-image" :src="activeImageSrc" :alt="activeItem.imageAlt ?? ''" />
            </div>
          </transition>
        </div>
      </div>

      <div v-if="$slots.caption" class="showcase-caption">
        <slot name="caption" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.showcase-layout {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--miragon-ground);
  color: var(--miragon-text-primary);
  display: flex;
  align-items: stretch;
}

.showcase-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 72rem;
  margin: 0 auto;
  padding: 3rem 4rem var(--miragon-footer-safe);
  display: flex;
  flex-direction: column;
}

.showcase-head {
  flex: 0 0 auto;
  margin-bottom: 2rem;
}
.showcase-bar {
  display: block;
  width: 3.5rem;
  height: 0.35rem;
  border-radius: 999px;
  background: var(--sc-grad);
  margin-bottom: 1rem;
}
.showcase-eyebrow {
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--sc-accent);
  margin-bottom: 0.6rem;
}
.showcase-title {
  font-size: 1.7rem;
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin: 0;
}

.showcase-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sc-gap);
}

.showcase-tabs {
  flex: 0 0 auto;
}

.showcase-detail {
  flex: 1 1 auto;
  min-height: 5rem;
  background: var(--miragon-surface);
  border: 1px solid var(--miragon-line);
  border-radius: 1rem;
  padding: 1.25rem 1.5rem;
  box-shadow: 0 8px 20px color-mix(in srgb, var(--miragon-shadow) 8%, transparent);
  display: flex;
  align-items: center;
  position: relative;
}
.detail-body {
  font-size: 1.1rem;
  line-height: 1.55;
  color: var(--miragon-text-secondary);
  margin: 0;
}

.showcase-detail:has(.detail-media) {
  flex-basis: 0;
  min-height: 0;
}
.detail-media {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  align-self: stretch;
  width: 100%;
  min-height: 0;
}
.detail-media > :not(.detail-image) {
  flex: 1 1 0;
  min-width: 0;
  text-wrap: pretty;
}
.detail-image {
  flex: none;
  height: 100%;
  width: auto;
  max-width: 50%;
  object-fit: contain;
}
.detail-image:only-child {
  max-width: 100%;
  margin-inline: auto;
}
/* The image keeps the same distance to the top, right and bottom edge. */
.cards-top .showcase-detail:has(.detail-media) {
  padding-right: 1.25rem;
}

.showcase-detail :deep(strong) {
  font-weight: 700;
  color: var(--miragon-text-primary);
}
.showcase-detail :deep(em) {
  font-style: italic;
}
.showcase-detail :deep(a) {
  color: var(--miragon-accent);
  text-decoration: underline;
  text-underline-offset: 0.15em;
  font-weight: 600;
}
.showcase-detail :deep(code) {
  font-family: var(--miragon-font-mono);
  font-size: 0.9em;
  background: var(--miragon-tint);
  color: var(--miragon-code-text);
  padding: 0.1em 0.4em;
  border-radius: 0.35rem;
}

.detail-list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.detail-list li {
  position: relative;
  font-size: 1.1rem;
  line-height: 1.55;
  color: var(--miragon-text-secondary);
  padding-left: 1.75rem;
}
.detail-list li + li {
  margin-top: 0.55rem;
}
.detail-list li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.52em;
  width: 0.62rem;
  height: 0.62rem;
  border-radius: 0.2rem;
  background: var(--sc-grad);
}

/* ---- cards: left --------------------------------------------------------- */
/* Karten als Spalte links, das Panel rechts über die volle Höhe. Text und
   Bild stehen als Gruppe vertikal mittig, das Bild direkt unter dem Text. */
.showcase-body.cards-left {
  flex-direction: row;
}
/* The rail is as wide as its longest label, within bounds, and as tall as the
   detail panel. */
.cards-left .showcase-tabs {
  flex: 0 0 auto;
  width: max-content;
  min-width: 9rem;
  max-width: 30%;
  min-height: 0;
}
.cards-left .showcase-detail {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
}
.cards-left .detail-media {
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  gap: 1.5rem;
}
.cards-left .detail-media > :not(.detail-image) {
  flex: none;
}
.cards-left .detail-image {
  flex: 0 1 auto;
  min-height: 0;
  width: 100%;
  height: auto;
  max-width: none;
}
/* Cross-fade for the detail panel content when the user picks another card. */
.fade-detail-enter-active,
.fade-detail-leave-active {
  transition: opacity 220ms ease, transform 220ms ease;
}
.fade-detail-enter-from,
.fade-detail-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

.showcase-caption {
  flex: 0 0 auto;
  margin-top: 1rem;
  font-size: 0.95rem;
  color: var(--miragon-text-muted);
  text-align: center;
}
.showcase-caption :deep(p) {
  margin: 0;
  line-height: 1.5;
}
.showcase-caption :deep(a) {
  color: var(--sc-accent);
  text-decoration: none;
  border-bottom: 1px solid currentColor;
}
.showcase-caption :deep(code) {
  font-family: var(--miragon-font-mono);
  font-size: 0.9em;
  background: var(--miragon-tint);
  color: var(--miragon-code-text);
  padding: 0.1em 0.4em;
  border-radius: 0.35rem;
}

/* ---- Bewegung (CI-Regel C3) --------------------------------------------- */
@media (prefers-reduced-motion: reduce) {
  /* Detailwechsel: reine Überblendung statt Hochschieben. */
  .fade-detail-enter-active,
  .fade-detail-leave-active { transition: opacity 220ms ease; }
  .fade-detail-enter-from,
  .fade-detail-leave-to { transform: none; }
}
</style>

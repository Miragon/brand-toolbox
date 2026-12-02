<script setup lang="ts">
/**
 * compare: two sides of one question, side by side (static world, no shader).
 *
 * The sides share ONE card, split by a hairline: before/after, manual/automated,
 * option A/B. Each side is headed by a small label in the eyebrow style. With
 * several `tabs` the slide walks through several comparisons: a numbered pill
 * bar sits above the card, and each click switches both sides to the next tab.
 *
 * Slots (fill them in Markdown with `::left::` / `::right::` / `::caption::`):
 *   default — optional lead sentence below the title
 *   left    — the left side. With several tabs, a `***` line separates one
 *             tab's content from the next, in tab order.
 *   right   — the right side, the same way
 *   caption — optional line below the card (a source, a rule of thumb)
 *
 * Frontmatter props:
 *   title      — slide title
 *   eyebrow    — uppercase kicker
 *   leftTitle  — label of the left side (default "Before")
 *   rightTitle — label of the right side (default "After")
 *   accent     — "blue" | "green" | "mixed" (default blue). "mixed" carries the
 *                problem/solution reading: blue left, green right, and the
 *                verdict lines get a status icon (circle-x left, circle-check right).
 *   variant    — deprecated and ignored: a side that holds <Card>s (in a
 *                <CardGrid cols="1">) shows them as flat entries in the card,
 *                so "groups" needs no variant of its own any more.
 *   tabs       — array of `{ label, icon?, left?, right?, question? }`, one per
 *                comparison. The bar shows from two tabs on; one entry only adds
 *                its verdict lines.
 *                `left` / `right` — the verdict line at the foot of each side
 *                `question` — this tab's `question`, see below
 *   question   — the question the right side answers. Setting it hides the
 *                right side behind one extra click and shows the question there
 *                until then.
 */
import { Comment, Fragment, Text, computed, useSlots, type VNode } from 'vue'
import { inlineMarkdown } from '../utils/inlineMarkdown'
import { useClickSelection } from '../utils/useClickSelection'
import SegmentedTabs from '../utils/SegmentedTabs.vue'

interface Tab {
  label?: string
  icon?: string
  left?: string
  right?: string
  question?: string
}

const props = withDefaults(
  defineProps<{
    eyebrow?: string
    leftTitle?: string
    rightTitle?: string
    accent?: 'blue' | 'green' | 'mixed'
    /** @deprecated ignored; cards in a side render flat on their own. */
    variant?: 'panels' | 'groups'
    tabs?: Tab[]
    question?: string
    // Slidev passes the whole frontmatter object as the `frontmatter` prop.
    frontmatter?: Record<string, unknown>
  }>(),
  { accent: 'blue', leftTitle: 'Before', rightTitle: 'After', tabs: () => [] },
)

// `title` is a reserved Slidev frontmatter field and never arrives as a prop.
const title = computed(() => props.frontmatter?.title as string | undefined)

const gradientVar = computed(() => `var(--miragon-gradient-${props.accent})`)

// Both side labels take the accent text colour, like the eyebrow. The sides
// differ only where colour is no text: the bullet markers (blue / green
// gradient) and, under "mixed", the status icons of the verdict lines. The tone
// colours the cards in a side: blue left, the success text role
// right (the text colour in light mode, green in dark mode), since a card title
// is text on white, where the brand green fails AA (1.67:1).
const twoTone = computed(() => props.accent === 'mixed')
const monoTone = computed(() => (props.accent === 'green' ? 'var(--miragon-success-text)' : 'var(--miragon-accent-text)'))
const leftTone = computed(() => (twoTone.value ? 'var(--miragon-accent-text)' : monoTone.value))
const rightTone = computed(() => (twoTone.value ? 'var(--miragon-success-text)' : monoTone.value))
const leftMark = computed(() => (props.accent === 'green' ? 'var(--miragon-gradient-green)' : 'var(--miragon-gradient-blue)'))
const rightMark = computed(() => (props.accent === 'blue' ? 'var(--miragon-gradient-blue)' : 'var(--miragon-gradient-green)'))

// --- Tabs and click steps ----------------------------------------------------
const tabCount = computed(() => Math.max(1, props.tabs.length))
const hasTabBar = computed(() => props.tabs.length > 1)
const tabBarItems = computed(() => props.tabs.map((tab, i) => ({ label: tab.label ?? String(i + 1), icon: tab.icon })))

const questionFor = (i: number) => props.tabs[i]?.question ?? props.question
const revealsRight = computed(() => props.tabs.some((tab) => tab.question) || !!props.question)
const stepsPerTab = computed(() => (revealsRight.value ? 2 : 1))

const lastStep = computed(() => tabCount.value * stepsPerTab.value - 1)
const { step, goToStep } = useClickSelection(lastStep, 'compare')
const selected = computed(() => Math.floor(step.value / stepsPerTab.value))
const rightRevealed = computed(() => !questionFor(selected.value) || step.value % stepsPerTab.value === 1)

// --- Slot content: one pane per tab -------------------------------------------
// With several tabs, a `***` line (an <hr>) separates one tab's content from
// the next. Whitespace and comments between the blocks are no content.
const slots = useSlots()
function blocks(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) => {
    if (node.type === Fragment) return blocks(node.children as VNode[])
    if (node.type === Text || node.type === Comment) return []
    return [node]
  })
}
function splitAtRules(nodes: VNode[]): VNode[][] {
  const panes: VNode[][] = [[]]
  for (const node of blocks(nodes)) {
    if (node.type === 'hr') panes.push([])
    else panes[panes.length - 1].push(node)
  }
  return panes
}
function panesOf(side: 'left' | 'right'): VNode[][] {
  const content = slots[side]?.() ?? []
  return hasTabBar.value ? splitAtRules(content) : [content]
}
const leftPanes = computed(() => panesOf('left'))
const rightPanes = computed(() => panesOf('right'))

const verdict = (text?: string) => (text ? inlineMarkdown(text) : undefined)
const hasVerdicts = computed(() => props.tabs.some((tab) => tab.left || tab.right))
</script>

<template>
  <div
    class="compare-layout"
    :style="{ '--cmp-grad': gradientVar, '--cmp-left': leftTone, '--cmp-right': rightTone, '--cmp-left-mark': leftMark, '--cmp-right-mark': rightMark }"
  >
    <div class="compare-inner">
      <header v-if="title || eyebrow" class="compare-head">
        <span class="compare-bar" aria-hidden="true"></span>
        <div v-if="eyebrow" class="compare-eyebrow">{{ eyebrow }}</div>
        <h2 v-if="title" class="compare-title">{{ title }}</h2>
        <div class="compare-lead"><slot /></div>
      </header>

      <SegmentedTabs
        v-if="hasTabBar"
        class="compare-tabs"
        :tabs="tabBarItems"
        :selected="selected"
        :aria-label="title"
        @select="(i, e) => goToStep(i * stepsPerTab, e)"
      />

      <div class="compare-card">
        <section class="compare-side side-left">
          <div class="side-label">{{ leftTitle }}</div>
          <div class="side-stack side-body">
            <div v-for="(pane, i) in leftPanes" :key="i" class="side-cell" :class="{ 'is-active': i === selected }" :aria-hidden="i !== selected">
              <component :is="node" v-for="(node, n) in pane" :key="n" />
            </div>
          </div>
          <div v-if="hasVerdicts" class="side-stack">
            <p v-for="(tab, i) in tabs" :key="i" class="side-cell side-verdict" :class="{ 'is-active': i === selected }" :aria-hidden="i !== selected">
              <span v-if="twoTone && tab.left" class="verdict-icon verdict-icon--danger i-lucide-circle-x" aria-hidden="true"></span>
              <span v-html="verdict(tab.left)"></span>
            </p>
          </div>
        </section>

        <section class="compare-side side-right">
          <div class="side-label">{{ rightTitle }}</div>
          <div class="side-stack side-body">
            <div
              v-for="(pane, i) in rightPanes"
              :key="i"
              class="side-cell"
              :class="{ 'is-active': i === selected && rightRevealed }"
              :aria-hidden="i !== selected || !rightRevealed"
            >
              <component :is="node" v-for="(node, n) in pane" :key="n" />
            </div>
            <p v-if="!rightRevealed" class="side-cell side-question is-active">
              <span class="verdict-icon i-lucide-circle-help" aria-hidden="true"></span>
              <span v-html="verdict(questionFor(selected))"></span>
            </p>
          </div>
          <div v-if="hasVerdicts" class="side-stack">
            <p
              v-for="(tab, i) in tabs"
              :key="i"
              class="side-cell side-verdict"
              :class="{ 'is-active': i === selected && rightRevealed }"
              :aria-hidden="i !== selected || !rightRevealed"
            >
              <span v-if="twoTone && tab.right" class="verdict-icon verdict-icon--success i-lucide-circle-check" aria-hidden="true"></span>
              <span v-html="verdict(tab.right)"></span>
            </p>
          </div>
        </section>
      </div>

      <div v-if="$slots.caption" class="compare-caption">
        <slot name="caption" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.compare-layout {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--miragon-ground);
  color: var(--miragon-text-primary);
  display: flex;
  align-items: stretch;
}

.compare-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 72rem;
  margin: 0 auto;
  padding: 3rem 4rem 2.5rem;
  display: flex;
  flex-direction: column;
}

/* --- Head ------------------------------------------------------------------ */
.compare-head {
  flex: 0 0 auto;
  margin-bottom: 1.5rem;
}
.compare-bar {
  display: block;
  width: 3.5rem;
  height: 0.35rem;
  border-radius: 999px;
  background: var(--cmp-grad);
  margin-bottom: 1rem;
}
.compare-eyebrow {
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--miragon-accent);
  margin-bottom: 0.6rem;
}
.compare-title {
  font-size: clamp(1.7rem, 2.7vw, 2.2rem);
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin: 0;
}
.compare-lead :deep(p) {
  font-size: 1.15rem;
  line-height: 1.55;
  color: var(--miragon-text-secondary);
  margin: 0.75rem 0 0;
  max-width: 46rem;
}

.compare-tabs {
  flex: 0 0 auto;
  margin-bottom: 1rem;
}

/* --- One card, split by a hairline ---------------------------------------- */
.compare-card {
  flex: 0 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: var(--miragon-surface);
  border: 1px solid var(--miragon-line);
  border-radius: 1.1rem;
  box-shadow: 0 8px 20px color-mix(in srgb, var(--miragon-shadow) 8%, transparent);
}
.compare-side {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem 2rem;
}
.compare-side + .compare-side {
  border-left: 1px solid var(--miragon-line);
}
.side-label {
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--miragon-accent-text);
}

/* Every tab's content sits in one grid cell, so the card keeps the height of
   the tallest tab and nothing jumps when the tab changes. */
.side-stack {
  display: grid;
}
.side-body {
  flex: 1 1 auto;
  min-height: 0;
}
.side-cell {
  grid-area: 1 / 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  visibility: hidden;
  opacity: 0;
  transition: opacity 220ms ease;
}
.side-cell.is-active {
  visibility: visible;
  opacity: 1;
}

.side-verdict,
.side-question {
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
  gap: 0.6rem;
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  line-height: 1.35;
  color: var(--miragon-text-primary);
}
.side-question {
  justify-content: center;
  color: var(--miragon-text-muted);
}
.verdict-icon {
  flex: 0 0 auto;
  width: 1.3rem;
  height: 1.3rem;
}
.verdict-icon--danger { color: var(--miragon-danger); }
.verdict-icon--success { color: var(--miragon-success); }

/* --- Cards in a side: flat entries -------------------------------------- */
/* The split card is the one white surface. A <Card> in a side drops its own
   frame and becomes an entry, separated from the next by a hairline; without
   an accent of its own it takes the tone of its side. */
.side-left { --mg-group-tone: var(--cmp-left); }
.side-right { --mg-group-tone: var(--cmp-right); }
.side-body :deep(.mg-card) {
  background: none;
  border: none;
  border-radius: 0;
  box-shadow: none;
  padding: 0;
}
.side-body :deep(.mg-card + .mg-card) {
  border-top: 1px solid var(--miragon-line);
  padding-top: 1rem;
}

/* --- Body: bullets, paragraphs ----------------------------------------------- */
.side-body :deep(ul) {
  list-style: none;
  padding: 0;
  margin: 0;
}
.side-body :deep(li) {
  position: relative;
  font-size: 1.1rem;
  line-height: 1.45;
  color: var(--miragon-text-secondary);
  padding-left: 1.7rem;
  margin: 0 0 0.95rem;
}
.side-body :deep(li:last-child) {
  margin-bottom: 0;
}
.side-body :deep(li)::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.55em;
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 0.18rem;
}
.side-left .side-body :deep(li)::before { background: var(--cmp-left-mark); }
.side-right .side-body :deep(li)::before { background: var(--cmp-right-mark); }
.side-body :deep(p) {
  font-size: 1.1rem;
  line-height: 1.5;
  color: var(--miragon-text-secondary);
  margin: 0 0 0.9rem;
}
.side-body :deep(p:last-child) {
  margin-bottom: 0;
}
.side-body :deep(strong),
.side-verdict :deep(strong) {
  font-weight: 700;
  color: var(--miragon-text-primary);
}
.compare-lead :deep(a),
.side-body :deep(a),
.compare-caption :deep(a) {
  color: var(--miragon-accent-text);
  text-decoration: none;
  border-bottom: 1px solid currentColor;
}

.compare-caption {
  flex: 0 0 auto;
  margin-top: 1rem;
  font-size: 0.95rem;
  color: var(--miragon-text-muted);
  text-align: center;
}
.compare-caption :deep(p) {
  margin: 0;
  line-height: 1.5;
}

@media (prefers-reduced-motion: reduce) {
  .side-cell { transition: none; }
}
</style>

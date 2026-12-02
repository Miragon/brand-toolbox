<script setup lang="ts">
/**
 * SegmentedTabs: the numbered pill bar that switches a layout's content
 * (showcase, compare). Internal to the toolkit, not a deck component: it lives
 * in utils/ so Slidev does not auto-register it for slides.
 *
 * Each tab shows its Lucide icon, or else its two-digit number, then its label.
 * The active tab is filled with the accent; its text takes --miragon-on-accent,
 * so it stays readable on blue (light) and on green (dark).
 */
defineProps<{
  tabs: { label: string; icon?: string }[]
  selected: number
  orientation?: 'horizontal' | 'vertical'
  ariaLabel?: string
}>()

const emit = defineEmits<{ select: [index: number, event: MouseEvent] }>()
</script>

<template>
  <div
    class="segmented-tabs"
    :class="`segmented-tabs--${orientation ?? 'horizontal'}`"
    :style="{ '--st-count': tabs.length }"
    role="tablist"
    :aria-label="ariaLabel"
    :aria-orientation="orientation ?? 'horizontal'"
  >
    <button
      v-for="(tab, i) in tabs"
      :key="i"
      type="button"
      role="tab"
      class="segmented-tab"
      :class="{ 'is-active': i === selected }"
      :aria-selected="i === selected"
      @click="emit('select', i, $event)"
    >
      <span v-if="tab.icon" class="segmented-tab-icon" :class="tab.icon" aria-hidden="true"></span>
      <span v-else class="segmented-tab-number">{{ String(i + 1).padStart(2, '0') }}</span>
      <span class="segmented-tab-label">{{ tab.label }}</span>
    </button>
  </div>
</template>

<style scoped>
.segmented-tabs {
  display: grid;
  gap: 0.25rem;
  padding: 0.3rem;
  background: var(--miragon-surface);
  border: 1px solid var(--miragon-line);
  border-radius: 999px;
}
.segmented-tabs--horizontal {
  grid-template-columns: repeat(var(--st-count), minmax(0, 1fr));
}
/* Vertical: a narrow rail as tall as its neighbour; the tabs share the height
   evenly, so a few entries still fill it. */
.segmented-tabs--vertical {
  align-self: stretch;
  grid-auto-rows: minmax(0, 1fr);
  border-radius: 1.4rem;
}

.segmented-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  min-width: 0;
  padding: 0.55rem 1rem;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--miragon-text-primary);
  font: inherit;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 220ms ease, color 220ms ease;
}
.segmented-tabs--vertical .segmented-tab {
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 0.4rem;
  border-radius: 1.1rem;
  padding: 0.75rem 1.1rem;
  text-align: left;
}
.segmented-tabs--vertical .segmented-tab-label {
  white-space: normal;
  line-height: 1.25;
}
.segmented-tabs--vertical .segmented-tab-icon {
  width: 1.35rem;
  height: 1.35rem;
}
.segmented-tab:focus-visible {
  outline: 2px solid var(--miragon-accent);
  outline-offset: 2px;
}

.segmented-tab-number {
  font-size: 0.8rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--miragon-accent-text);
}
.segmented-tab-icon {
  flex: 0 0 auto;
  width: 1.1rem;
  height: 1.1rem;
  color: var(--miragon-accent-text);
}
.segmented-tab-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.segmented-tab.is-active {
  background: var(--miragon-accent);
  color: var(--miragon-on-accent);
}
.segmented-tab.is-active .segmented-tab-number,
.segmented-tab.is-active .segmented-tab-icon {
  color: var(--miragon-on-accent);
}

@media (prefers-reduced-motion: reduce) {
  .segmented-tab { transition: none; }
}
</style>

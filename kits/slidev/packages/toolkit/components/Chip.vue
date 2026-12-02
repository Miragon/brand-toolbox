<script setup lang="ts">
/**
 * Chip — pill with an optional Lucide icon and a short label.
 *
 * `size="standard"` (default) is the white pill of the `interactive` layout's
 * `::content::` slot, for possible answers or required materials; consecutive
 * chips wrap onto further rows on their own. `size="small"` is a compact tag
 * that labels a card, such as the `tag` of a `MediaCard`.
 *
 *   <Chip icon="i-lucide-git-branch">git</Chip>
 *   <Chip size="small" icon="i-lucide-book">Book</Chip>
 */
withDefaults(
  defineProps<{
    icon?: string
    size?: 'standard' | 'small'
  }>(),
  { size: 'standard' },
)
</script>

<template>
  <span class="mg-chip" :class="`mg-chip--${size}`">
    <span v-if="icon" class="mg-chip__icon" :class="icon" aria-hidden="true"></span>
    <span class="mg-chip__label"><slot /></span>
  </span>
</template>

<style scoped>
.mg-chip {
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
}
.mg-chip__icon { color: var(--miragon-accent); }

.mg-chip--standard {
  gap: 0.5rem;
  margin: 0 0.2rem;
  padding: 0.5rem 1.1rem;
  border-radius: 999px;
  border: 1px solid var(--miragon-line);
  background: var(--miragon-surface);
  box-shadow: 0 8px 20px color-mix(in srgb, var(--miragon-shadow) 8%, transparent);
}
.mg-chip--standard .mg-chip__icon { font-size: 1.15rem; }
.mg-chip--standard .mg-chip__label {
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.2;
  color: var(--miragon-text-primary);
}

.mg-chip--small {
  gap: 0.3rem;
  padding: 0.2rem 0.5rem;
  border-radius: 0.3rem;
  background: var(--miragon-tint);
}
.mg-chip--small .mg-chip__icon { font-size: 0.75rem; }
.mg-chip--small .mg-chip__label {
  font-size: 0.625rem;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--miragon-accent-text);
}
</style>

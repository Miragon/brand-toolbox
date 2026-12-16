<script setup lang="ts">
import { onUnmounted } from 'vue'
import { useSlideContext } from '@slidev/client'

/**
 * MermaidSteps — reveals a ```mermaid sequence diagram click by click.
 *
 * Never written by hand: setup/transformers.ts wraps a mermaid fence in it when
 * the source holds `%% @click` markers. It registers one click per marker on
 * the slide (absolute, like Figure's `steps`, so `v-click="1"` … runs in sync)
 * and hands the slide's click count to the diagram as `--mg-mermaid-clicks`.
 * The custom property inherits into the shadow root Slidev renders Mermaid in,
 * where the styles from utils/mermaidSteps.ts fade each step in. In a print or
 * an export without clicks the count is the slide's total, so every step shows.
 */
const props = defineProps<{ clicks: number }>()

const { $clicks, $clicksContext } = useSlideContext()
const clickKey = Symbol('mermaid-steps')
$clicksContext.register(clickKey, { delta: 0, max: props.clicks })
onUnmounted(() => $clicksContext.unregister(clickKey))
</script>

<template>
  <div class="mg-mermaid-steps" :style="{ '--mg-mermaid-clicks': $clicks }"><slot /></div>
</template>

<style scoped>
/* Only carries the custom property: the layouts size the diagram as if it were not there. */
.mg-mermaid-steps {
  display: contents;
}
</style>

<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { inlineSvgMarkup } from '../utils/inlineSvgMarkup'

const props = withDefaults(defineProps<{ src: string; alt?: string }>(), { alt: '' })

const markup = ref('')
const scope = useId()
watch(() => props.src, async (url) => {
  markup.value = inlineSvgMarkup(await (await fetch(url)).text(), scope)
}, { immediate: true })

defineExpose({ markup })
</script>

<template>
  <div
    class="mg-diagram-svg"
    :role="alt ? 'img' : undefined"
    :aria-label="alt || undefined"
    :aria-hidden="alt ? undefined : 'true'"
    v-html="markup"
  ></div>
</template>

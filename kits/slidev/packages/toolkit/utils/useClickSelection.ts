import { computed, onUnmounted, watch, type Ref } from 'vue'
import { useNav, useSlideContext } from '@slidev/client'

/**
 * Binds a layout's selection to Slidev's per-slide click counter, so advancing
 * the slide (arrow keys / space) and clicking a tab are the same action.
 *
 * Registers `lastStep` click steps, so the slide only moves on after the last
 * one, without the author declaring `clicks:` in frontmatter.
 */
export function useClickSelection(lastStep: Ref<number>, name: string) {
  const { $clicks, $clicksContext } = useSlideContext()
  const { currentPage, go } = useNav()

  const clickKey = Symbol(name)
  watch(lastStep, (max) => $clicksContext.register(clickKey, { delta: 0, max: Math.max(0, max) }), { immediate: true })
  onUnmounted(() => $clicksContext.unregister(clickKey))

  const step = computed(() => Math.min(Math.max($clicks.value, 0), Math.max(0, lastStep.value)))

  // Blur afterwards: a focused button swallows the arrow keys, which would
  // stop slide navigation until the presenter clicked away.
  function goToStep(target: number, event?: Event) {
    go(currentPage.value, target)
    ;(event?.currentTarget as HTMLElement | null)?.blur()
  }

  return { step, goToStep }
}

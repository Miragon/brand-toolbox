<script setup lang="ts">
/**
 * BrandMeshBackground: the animated brand mesh in blue and green, with calm
 * blue behind the title.
 *
 * Corporate identity: do not change colours, flow or speed without brand
 * sign-off. Mounted by `cover` and `closing` unless `background` names another
 * one. Without WebGL the CSS gradient below stays visible. ShaderMount rests
 * off screen by itself.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useNav } from '@slidev/client'
import { ShaderMount, getShaderColorFromString } from '@paper-design/shaders'
import { meshFragmentShader } from './meshShader'

const SPEED = 0.4
const FIRST_FRAME_MS = 88_000
const MIN_PIXEL_RATIO = 1
const MAX_PIXEL_COUNT = 1280 * 720

const host = ref<HTMLDivElement | null>(null)
const { isPrintMode } = useNav()
let mount: ShaderMount | null = null

onMounted(() => {
  const element = host.value!
  const brandColour = (token: string) => getShaderColorFromString(getComputedStyle(element).getPropertyValue(token).trim())
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  try {
    mount = new ShaderMount(
      element,
      meshFragmentShader,
      {
        u_blue: brandColour('--miragon-blue'),
        u_deepBlue: brandColour('--miragon-blue-link'),
        u_green: brandColour('--miragon-green'),
      },
      isPrintMode.value ? { preserveDrawingBuffer: true } : undefined,
      reducedMotion ? 0 : SPEED,
      FIRST_FRAME_MS,
      MIN_PIXEL_RATIO,
      MAX_PIXEL_COUNT,
    )
  } catch (error) {
    console.warn('[BrandMeshBackground] WebGL unavailable, showing the CSS gradient.', error)
  }
})
onBeforeUnmount(() => mount?.dispose())
</script>

<template>
  <div ref="host" class="mesh-bg" aria-hidden="true"></div>
</template>

<style scoped>
.mesh-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background:
    radial-gradient(26% 46% at 92% 22% in oklab, var(--miragon-green), transparent),
    radial-gradient(60% 60% at 78% 88% in oklab, var(--miragon-blue-link), transparent),
    var(--miragon-blue);
}
</style>

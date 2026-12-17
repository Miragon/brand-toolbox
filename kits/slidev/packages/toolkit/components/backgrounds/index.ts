import BrandCodeBackground from './BrandCodeBackground.vue'
import BrandCommitsBackground from './BrandCommitsBackground.vue'
import BrandMeshBackground from './BrandMeshBackground.vue'
import BrandProcessBackground from './BrandProcessBackground.vue'

const BACKGROUNDS = {
  mesh: BrandMeshBackground,
  process: BrandProcessBackground,
  code: BrandCodeBackground,
  commits: BrandCommitsBackground,
}

/** The values of `background:` on `cover` and `closing`. */
export type Background = keyof typeof BACKGROUNDS

/** Anything but a known value (Slidev's own cover takes an image here) shows the mesh. */
export function backgroundFor(requested?: string) {
  return requested && Object.hasOwn(BACKGROUNDS, requested) ? BACKGROUNDS[requested as Background] : BACKGROUNDS.mesh
}

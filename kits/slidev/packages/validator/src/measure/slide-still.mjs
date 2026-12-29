/** Browser-side, polled per animation frame: whether slide `n` has loaded, runs no transition and has not moved for `stillFrames` frames. */
export function isSlideStill({ n, stillFrames }) {
  const root = document.querySelector(`.slidev-page-${n}:not(.disable-view-transition)`)
  if (!root) return false
  const endlessAnimations = root
    .getAnimations({ subtree: true })
    .filter((animation) => animation.effect.getComputedTiming().iterations === Infinity)
  for (const animation of endlessAnimations) {
    animation.pause()
    animation.currentTime = 0
  }
  const loading = document.fonts?.status === 'loading' || [...root.querySelectorAll('img')].some((img) => !img.complete)
  const transitionActive = '[class*="enter-active"], [class*="leave-active"]'
  const transitioning = root.matches(transitionActive) || !!root.querySelector(transitionActive)
  const layout = [root, ...root.querySelectorAll('*')]
    .map((el) => {
      const r = el.getBoundingClientRect()
      return `${r.left},${r.top},${r.width},${r.height}`
    })
    .join('|')
  const previous = window.__slidevValidatorStill
  const frames = !loading && !transitioning && previous?.slide === n && previous.layout === layout ? previous.frames + 1 : 0
  window.__slidevValidatorStill = { slide: n, layout, frames }
  return frames >= stillFrames
}

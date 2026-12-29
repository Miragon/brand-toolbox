/**
 * When a slide is ready to measure. A slide that has stopped moving can still be
 * waiting for content: an inline SVG or a diagram it fetches, an image, a font.
 * The layout stays still while the request is out, so stillness alone measures a
 * slide half-loaded on a slow runner. A fade moves no box either (a `showcase`
 * swaps its detail panel by opacity alone under reduced motion), so stillness
 * alone measures a slide halfway through it. A slide is settled once the page has
 * no request in flight, its fonts and images have loaded, no enter or leave
 * transition runs on it and its layout has not moved for STILL_FRAMES animation
 * frames. An endless animation never stands still, so it is held at its start:
 * every measurement then sees the same frame of it.
 */

/** Animation frames in a row without layout movement before a slide counts as settled. */
const STILL_FRAMES = 5

/** How long a slide may take to settle before it is measured anyway, so one that never settles still gets checked. */
const SETTLE_TIMEOUT_MS = 15_000

/** Requests that stay open by design and never finish. */
const LONG_LIVED = new Set(['websocket', 'eventsource'])

const requestsInFlight = new WeakMap()

/** Start counting the page's requests in flight. Call it before the page loads anything. */
export function trackRequests(page) {
  const inFlight = new Set()
  page.on('request', (request) => {
    if (!LONG_LIVED.has(request.resourceType())) inFlight.add(request)
  })
  page.on('requestfinished', (request) => inFlight.delete(request))
  page.on('requestfailed', (request) => inFlight.delete(request))
  requestsInFlight.set(page, inFlight)
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Resolve true once the page has had no request in flight for `quietMs`, or false at
 * the deadline. A response often starts the next request (an inline SVG with an
 * image in it), so a short quiet period beats a single empty moment.
 */
export async function waitForNoRequests(page, { quietMs = 0, deadline }) {
  const inFlight = requestsInFlight.get(page)
  let quietSince = null
  while (Date.now() < deadline) {
    if (inFlight.size) quietSince = null
    else quietSince ??= Date.now()
    if (quietSince !== null && Date.now() - quietSince >= quietMs) return true
    await sleep(50)
  }
  return false
}

/** Browser-side, polled per animation frame: whether slide `n` has loaded, runs no transition and has not moved for `stillFrames` frames. */
function isSlideStill({ n, stillFrames }) {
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

/**
 * Hold the endless animations of slide `n` at their start and resolve once it
 * has loaded its fonts and images, runs no enter or leave
 * transition and its own box and every element box in it have not moved for
 * STILL_FRAMES frames, or at the deadline. A slide transition (`slide-up`) or a
 * click animation shifts content after its classes are gone, and a slow machine
 * stretches that tail, so a fixed wait would measure a slide still on its way in.
 */
async function waitForStillSlide(page, n, deadline) {
  await page
    .waitForFunction(
      isSlideStill,
      { n, stillFrames: STILL_FRAMES },
      { polling: 'raf', timeout: Math.max(1, deadline - Date.now()) },
    )
    .catch(() => {})
}

/**
 * Resolve once slide `n` is settled (see the top of this file). Gives up after
 * SETTLE_TIMEOUT_MS and lets the slide be measured as it is.
 */
export async function waitForSettledSlide(page, n) {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS
  const inFlight = requestsInFlight.get(page)
  for (;;) {
    await waitForNoRequests(page, { deadline })
    await page.evaluate(() => {
      window.__slidevValidatorStill = null
    })
    await waitForStillSlide(page, n, deadline)
    // A request the slide started while it stood still: wait for it and look again.
    if (!inFlight.size || Date.now() >= deadline) return
  }
}

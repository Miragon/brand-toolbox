/**
 * When a freshly opened deck has loaded all of its slides. Slidev preloads them on a
 * timer of its own, which runs late on a slow machine, so a fixed wait can end before
 * the preload has even started.
 */

import { waitForNoRequests } from './settle.mjs'

/** The longest a cold Vite cache may take to compile every slide of a large deck. */
const WARM_UP_TIMEOUT_MS = 180_000

/** Slidev marks the first slides as soon as it shows them, so a deck without a mark by then has none. */
const FIRST_MARK_TIMEOUT_MS = 30_000

/** Slidev preloads every slide this long after the deck opens. */
const PRELOAD_ALL_AFTER_MS = 3000

/** Whether the condition comes true in the page within the time. */
async function holds(page, condition, timeoutMs) {
  try {
    await page.waitForFunction(condition, null, { timeout: Math.max(1, timeoutMs) })
    return true
  } catch (err) {
    if (err.name === 'TimeoutError') return false
    throw err
  }
}

/** `__preloaded` is internal to Slidev, so a version may come without it. */
function marksPreloadedSlides(page, timeoutMs) {
  return holds(page, () => {
    const { slides } = window.__slidev__.nav
    return slides.some(({ meta }) => meta.__preloaded) || slides.every(({ meta }) => meta.preload === false)
  }, timeoutMs)
}

/** Resolve true once Slidev has started to load every slide, or false at the deadline. */
async function waitForPreload(page, { deadline, firstMarkTimeoutMs, log }) {
  if (await marksPreloadedSlides(page, firstMarkTimeoutMs)) {
    return holds(page, () => window.__slidev__.nav.slides.every(({ meta }) => meta.preload === false || meta.__preloaded), deadline - Date.now())
  }
  log('This Slidev version does not say which slides it has preloaded: the warm-up waits a fixed time instead, and on a slow machine slides may be measured half-loaded.')
  await page.waitForTimeout(PRELOAD_ALL_AFTER_MS + 500)
  return true
}

/**
 * Let the deck load every slide before the first one is measured. Vite compiles
 * them all now, and a dependency it finds late reloads the page here instead of
 * under a slide being measured. A window opened before that also keeps the
 * stylesheet UnoCSS had generated so far.
 */
export async function warmUp(page, { log = () => {}, warmUpTimeoutMs = WARM_UP_TIMEOUT_MS, firstMarkTimeoutMs = FIRST_MARK_TIMEOUT_MS } = {}) {
  const deadline = Date.now() + warmUpTimeoutMs
  const loaded = (await waitForPreload(page, { deadline, firstMarkTimeoutMs, log })) && (await waitForNoRequests(page, { quietMs: 1000, deadline }))
  if (!loaded) {
    const { width, height } = page.viewportSize()
    throw new Error(`The deck was still loading its slides after ${warmUpTimeoutMs / 1000} s in the ${width}x${height} window, so nothing was measured. Run the check again, with less load on the machine.`)
  }
}

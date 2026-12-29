import { isSlideStill } from './measure/slide-still.mjs'

/** Animation frames in a row without layout movement before a slide counts as settled. */
const STILL_FRAMES = 5

/** How long a slide may take to settle before it is measured anyway, so one that never settles still gets checked. */
const SETTLE_TIMEOUT_MS = 15_000

/**
 * Knows when a slide of a page is ready to measure. A slide that has stopped moving can still be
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
export class SlideSettler {
  #page
  #requests

  constructor(page, requests) {
    this.#page = page
    this.#requests = requests
  }

  /** Resolve once slide `n` is settled. Gives up after SETTLE_TIMEOUT_MS and lets the slide be measured as it is. */
  async settle(n) {
    const deadline = Date.now() + SETTLE_TIMEOUT_MS
    for (;;) {
      await this.#requests.waitUntilQuiet({ deadline })
      await this.#page.evaluate(() => {
        window.__slidevValidatorStill = null
      })
      await this.#waitUntilStill(n, deadline)
      // A request the slide started while it stood still: wait for it and look again.
      if (this.#requests.isQuiet || Date.now() >= deadline) return
    }
  }

  /**
   * Hold the endless animations of slide `n` at their start and resolve once it
   * has loaded its fonts and images, runs no enter or leave
   * transition and its own box and every element box in it have not moved for
   * STILL_FRAMES frames, or at the deadline. A slide transition (`slide-up`) or a
   * click animation shifts content after its classes are gone, and a slow machine
   * stretches that tail, so a fixed wait would measure a slide still on its way in.
   */
  async #waitUntilStill(n, deadline) {
    const timeout = Math.max(1, deadline - Date.now())
    await this.#page.waitForFunction(isSlideStill, { n, stillFrames: STILL_FRAMES }, { polling: 'raf', timeout }).catch(() => {})
  }
}

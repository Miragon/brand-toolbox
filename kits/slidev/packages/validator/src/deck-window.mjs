import { trackRequests, waitForNoRequests, waitForSettledSlide } from './settle.mjs'

/** What a page throws when Vite reloads it mid-step (after optimising a dependency it found late). */
const RELOADED = /Execution context was destroyed|reading 'nav'|__slidev__|navigation|ERR_ABORTED/i

const MAX_ATTEMPTS = 3

/** Slidev mounts every slide this long after the deck opens. */
const PRELOAD_ALL_AFTER_MS = 3000

/** How long Vite may take to compile every slide of a large deck on a cold cache. */
const WARM_UP_TIMEOUT_MS = 180_000

/** The deck, open in a browser window of its own. */
export class DeckWindow {
  #page

  static async open(browser, url, size) {
    const context = await browser.newContext({ viewport: size, reducedMotion: 'reduce', baseURL: url })
    const page = await context.newPage()
    trackRequests(page)
    const window = new DeckWindow(page, size)
    await window.load()
    return window
  }

  constructor(page, { width, height }) {
    this.#page = page
    this.name = `${width}x${height}`
  }

  evaluate(browserFunction, argument) {
    return this.#page.evaluate(browserFunction, argument)
  }

  /** Load the deck from its first slide, also to replace what the window holds. */
  async load() {
    await this.#page.goto('/1').catch((err) => {
      if (!RELOADED.test(err.message)) throw err
    })
    await this.#retryAfterReload(async () => {
      await this.#waitForSlidev()
      await this.#warmUp()
    })
  }

  /** The deck's title and its number of slides. */
  describeDeck() {
    return this.#retryAfterReload(() =>
      this.evaluate(() => ({ title: window.__slidev__.configs?.title ?? 'deck', total: window.__slidev__.nav.total })),
    )
  }

  /** Show slide `n` fully revealed and settled, then take the measurement. */
  measureSlide(n, measure) {
    return this.#retryAfterReload(async () => {
      await this.#reveal(n)
      return measure()
    })
  }

  /** Navigate to slide `n`, fully reveal it (all clicks) and wait until it has settled. */
  async #reveal(n) {
    await this.evaluate((n) => window.__slidev__.nav.go(n), n)
    await this.#page.waitForFunction((n) => window.__slidev__.nav.currentPage === n, n)
    await this.#page.waitForFunction(() => !document.querySelector('[class*="leave-active"]'), null, { timeout: 3000 }).catch(() => {})
    const clicks = await this.evaluate(() => window.__slidev__.nav.clicksTotal)
    if (clicks > 0) await this.evaluate(({ n, clicks }) => window.__slidev__.nav.go(n, clicks), { n, clicks })
    await waitForSettledSlide(this.#page, n)
  }

  /** Resolve once the Slidev app is up (again, after a reload). */
  async #waitForSlidev() {
    await this.#page.waitForFunction(() => !!window.__slidev__?.nav?.total, null, { timeout: 60_000 })
  }

  /**
   * Let the deck load every slide before the first one is measured. Vite compiles
   * them all now, and a dependency it finds late reloads the page here instead of
   * under a slide being measured.
   */
  async #warmUp() {
    await this.#page.waitForTimeout(PRELOAD_ALL_AFTER_MS + 500)
    await waitForNoRequests(this.#page, { quietMs: 1000, deadline: Date.now() + WARM_UP_TIMEOUT_MS })
  }

  /**
   * Run a step on the page; when Vite reloads the page under it, wait for the app
   * and run the step again. A fresh Vite cache otherwise crashes the run with
   * `Cannot read properties of undefined (reading 'nav')`. A reload is caught by its
   * error or, when it hit a wait that tolerates errors, by the marker it wiped from
   * the page.
   */
  async #retryAfterReload(step) {
    for (let attempt = 1; ; attempt++) {
      try {
        await this.evaluate(() => {
          window.__slidevValidatorPage = true
        })
        const result = await step()
        const reloaded = !(await this.evaluate(() => window.__slidevValidatorPage === true))
        if (!reloaded || attempt >= MAX_ATTEMPTS) return result
      } catch (err) {
        if (attempt >= MAX_ATTEMPTS || !RELOADED.test(err.message)) throw err
      }
      await this.#page.waitForLoadState('load').catch(() => {})
      await this.#waitForSlidev()
    }
  }
}

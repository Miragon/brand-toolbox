import { RequestTracker } from './request-tracker.mjs'
import { SlideSettler } from './slide-settler.mjs'

/** What a page throws when Vite reloads it mid-step (after optimising a dependency it found late). */
const RELOADED = /Execution context was destroyed|reading 'nav'|__slidev__|navigation|ERR_ABORTED/i

const MAX_ATTEMPTS = 3

/** The longest a cold Vite cache may take to compile every slide of a large deck. */
const WARM_UP_TIMEOUT_MS = 180_000

/** Slidev marks the first slides as soon as it shows them, so a deck without a mark by then has none. */
const FIRST_MARK_TIMEOUT_MS = 30_000

/** Slidev preloads every slide this long after the deck opens. */
const PRELOAD_ALL_AFTER_MS = 3000

/** The deck, open in a browser window of its own. */
export class DeckWindow {
  #page
  #log
  #timeouts
  #requests
  #settler

  static async open(browser, url, size, options) {
    const context = await browser.newContext({ viewport: size, reducedMotion: 'reduce', baseURL: url })
    const page = await context.newPage()
    const window = new DeckWindow(page, size, options)
    await window.load()
    return window
  }

  constructor(page, { width, height }, { log = () => {}, warmUpTimeoutMs = WARM_UP_TIMEOUT_MS, firstMarkTimeoutMs = FIRST_MARK_TIMEOUT_MS } = {}) {
    this.#page = page
    this.#log = log
    this.#timeouts = { warmUpTimeoutMs, firstMarkTimeoutMs }
    this.#requests = new RequestTracker(page)
    this.#settler = new SlideSettler(page, this.#requests)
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
    await this.#settler.settle(n)
  }

  /** Resolve once the Slidev app is up (again, after a reload). */
  async #waitForSlidev() {
    await this.#page.waitForFunction(() => !!window.__slidev__?.nav?.total, null, { timeout: 60_000 })
  }

  /**
   * Let the deck load every slide before the first one is measured. Vite compiles
   * them all now, and a dependency it finds late reloads the page here instead of
   * under a slide being measured. A window opened before that also keeps the
   * stylesheet UnoCSS had generated so far.
   */
  async #warmUp() {
    const { warmUpTimeoutMs } = this.#timeouts
    const deadline = Date.now() + warmUpTimeoutMs
    const loaded = (await this.#waitForPreload(deadline)) && (await this.#requests.waitUntilQuiet({ quietMs: 1000, deadline }))
    if (!loaded) {
      throw new Error(`The deck was still loading its slides after ${warmUpTimeoutMs / 1000} s in the ${this.name} window, so nothing was measured. Run the check again, with less load on the machine.`)
    }
  }

  /** Resolve true once Slidev has started to load every slide, or false at the deadline. */
  async #waitForPreload(deadline) {
    if (await this.#marksPreloadedSlides()) {
      return this.#holds(() => window.__slidev__.nav.slides.every(({ meta }) => meta.preload === false || meta.__preloaded), deadline - Date.now())
    }
    this.#log('This Slidev version does not say which slides it has preloaded: the warm-up waits a fixed time instead, and on a slow machine slides may be measured half-loaded.')
    await this.#page.waitForTimeout(PRELOAD_ALL_AFTER_MS + 500)
    return true
  }

  /** `__preloaded` is internal to Slidev, so a version may come without it. */
  #marksPreloadedSlides() {
    return this.#holds(() => {
      const { slides } = window.__slidev__.nav
      return slides.some(({ meta }) => meta.__preloaded) || slides.every(({ meta }) => meta.preload === false)
    }, this.#timeouts.firstMarkTimeoutMs)
  }

  /** Whether the condition comes true in the page within the time. */
  async #holds(condition, timeoutMs) {
    try {
      await this.#page.waitForFunction(condition, null, { timeout: Math.max(1, timeoutMs) })
      return true
    } catch (err) {
      if (err.name === 'TimeoutError') return false
      throw err
    }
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

/**
 * The rendered runner: boot (or reuse) a Slidev dev server for the deck, drive
 * headless Chromium through every selected slide fully revealed, and take ONE DOM
 * measurement per slide (measure.mjs). It returns the measurements; the engine
 * applies the rendered rules. Driving Chromium directly (playwright-chromium's
 * `chromium`) keeps this a plain CLI with no test-runner dependency.
 */

import { chromium } from 'playwright-chromium'
import { Deck } from './deck.mjs'
import { VALIDATOR_WINDOW, PRESENTATION_WINDOW, parsePages, slugFromTitle } from './helpers.mjs'
import { measureSlide } from './rules/rendered/measure.mjs'
import { measureSafeArea } from './rules/rendered/safe-area/measure.mjs'
import { loadSafeAreaConfig } from './rules/rendered/safe-area/config.mjs'
import { describeChange, measureLayout } from './rules/rendered/window-size-independent.mjs'
import { ensureSameStyles } from './same-styles.mjs'
import { startSlidevServer } from './slidev-server.mjs'
import { trackRequests, waitForNoRequests, waitForSettledSlide } from './settle.mjs'

/** Resolve true when the URL answers, false on timeout. */
async function waitForServer(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { method: 'GET' })
      if (res.ok || res.status === 200) return true
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 400))
  }
  return false
}

/** Boot `slidev` unless a server already answers at the URL. Returns a stop(). */
async function ensureServer(url, port, log) {
  if (await waitForServer(url, 1500)) {
    log(`Reusing dev server at ${url}`)
    return async () => {}
  }
  log(`Starting Slidev at ${url} ...`)
  const { root, entry } = Deck.current()
  const server = startSlidevServer({ root, entry, port })
  const up = await waitForServer(url, 120_000)
  if (!up) {
    await server.stop()
    throw new Error(`Slidev dev server did not come up at ${url} within 120s.`)
  }
  return server.stop
}

/** Resolve once the Slidev app is up (again, after a reload). */
async function waitForSlidev(page) {
  await page.waitForFunction(() => !!window.__slidev__?.nav?.total, null, { timeout: 60_000 })
}

/** What a page throws when Vite reloads it mid-step (after optimising a dependency it found late). */
const RELOADED = /Execution context was destroyed|reading 'nav'|__slidev__|navigation|ERR_ABORTED/i

/**
 * Run a step on the page; when Vite reloads the page under it, wait for the app
 * and run the step again (at most three times). A fresh Vite cache otherwise
 * crashes the run with `Cannot read properties of undefined (reading 'nav')`.
 * A reload is caught by its error or, when it hit a wait that tolerates errors,
 * by the marker it wiped from the page.
 */
async function retryAfterReload(page, step) {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.evaluate(() => {
        window.__slidevValidatorPage = true
      })
      const result = await step()
      const reloaded = !(await page.evaluate(() => window.__slidevValidatorPage === true))
      if (!reloaded || attempt >= 3) return result
    } catch (err) {
      if (attempt >= 3 || !RELOADED.test(err.message)) throw err
    }
    await page.waitForLoadState('load').catch(() => {})
    await waitForSlidev(page)
  }
}

/** Slidev mounts every slide this long after the deck opens. */
const PRELOAD_ALL_AFTER_MS = 3000

/** How long Vite may take to compile every slide of a large deck on a cold cache. */
const WARM_UP_TIMEOUT_MS = 180_000

/**
 * Let the deck load every slide before the first one is measured. Vite compiles
 * them all now, and a dependency it finds late reloads the page here instead of
 * under a slide being measured.
 */
async function warmUp(page) {
  await page.waitForTimeout(PRELOAD_ALL_AFTER_MS + 500)
  await waitForNoRequests(page, { quietMs: 1000, deadline: Date.now() + WARM_UP_TIMEOUT_MS })
}

/** Open the deck in a new browser window of the given size and let it load. */
async function openDeck(browser, url, viewport) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', baseURL: url })
  const page = await context.newPage()
  trackRequests(page)
  await loadDeck(page)
  return page
}

/** Load the deck from its first slide, also to replace what the page holds. */
async function loadDeck(page) {
  await page.goto('/1').catch((err) => {
    if (!RELOADED.test(err.message)) throw err
  })
  await retryAfterReload(page, async () => {
    await waitForSlidev(page)
    await warmUp(page)
  })
}

const windowName = ({ width, height }) => `${width}x${height}`

/** Navigate to slide `n`, fully reveal it (all clicks) and wait until it has settled. */
async function gotoSlideRevealed(page, n) {
  await page.evaluate((n) => window.__slidev__.nav.go(n), n)
  await page.waitForFunction((n) => window.__slidev__.nav.currentPage === n, n)
  await page.waitForFunction(() => !document.querySelector('[class*="leave-active"]'), null, { timeout: 3000 }).catch(() => {})
  const clicks = await page.evaluate(() => window.__slidev__.nav.clicksTotal)
  if (clicks > 0) await page.evaluate(({ n, c }) => window.__slidev__.nav.go(n, c), { n, c: clicks })
  await waitForSettledSlide(page, n)
}

/**
 * Measure the deck. Returns { measured, title, slug, total, pages }. `measured` is
 * [{ slide, file, metrics }] — one entry per selected slide (metrics null if a
 * slide fails to render, which surfaces as an error downstream).
 */
export async function measureDeck({ port, pages, compareWindows = true, log = () => {} }) {
  const url = `http://localhost:${port}`
  const stop = await ensureServer(url, port, log)
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await openDeck(browser, url, VALIDATOR_WINDOW)
    // The same deck in a presentation-sized window, for `window-size-independent`.
    const presentationPage = compareWindows ? await openDeck(browser, url, PRESENTATION_WINDOW) : null
    if (presentationPage && !(await ensureSameStyles(page, presentationPage, loadDeck))) {
      log('The two windows still hold different stylesheets after several reloads: window-size-independent may report differences that are none.')
    }

    const { title, total } = await retryAfterReload(page, () =>
      page.evaluate(() => ({ title: window.__slidev__.configs?.title ?? 'deck', total: window.__slidev__.nav.total })),
    )
    const selected = parsePages(pages, total)
    const deck = Deck.current()
    const fileByPage = await deck.slideFileByPage()

    // The toolkit-owned safe-area model (overlay selectors + canvas), loaded once.
    const safeAreaConfig = loadSafeAreaConfig()
    const overlaySel = safeAreaConfig ? safeAreaConfig.overlays.map((o) => ({ id: o.id, selector: o.selector, zIndex: o.zIndex })) : null

    const measured = []
    for (const n of selected) {
      const measureReference = () =>
        retryAfterReload(page, async () => {
          await gotoSlideRevealed(page, n)
          return {
            metrics: await page.evaluate(measureSlide, n),
            safeArea: overlaySel ? await page.evaluate(measureSafeArea, { n, overlaySel, canvas: safeAreaConfig.canvas }) : null,
            layout: presentationPage ? await page.evaluate(measureLayout, n) : null,
          }
        })
      const measurePresentation = () =>
        presentationPage &&
        retryAfterReload(presentationPage, async () => {
          await gotoSlideRevealed(presentationPage, n)
          return presentationPage.evaluate(measureLayout, n)
        })
      let [reference, presentation] = await Promise.all([measureReference(), measurePresentation()])
      // A slide still loading or animating in one window differs by timing, not by
      // window size: measure both again before calling it a difference.
      if (presentation && reference.layout && describeChange(reference.layout, presentation)) {
        ;[reference, presentation] = await Promise.all([measureReference(), measurePresentation()])
      }
      const windowLayouts = presentationPage && {
        referenceWindow: windowName(VALIDATOR_WINDOW),
        presentationWindow: windowName(PRESENTATION_WINDOW),
        reference: reference.layout,
        presentation,
      }
      const { metrics, safeArea } = reference
      measured.push({ slide: n, file: fileByPage.get(n) ?? deck.relative(deck.entry), metrics, safeArea, windowLayouts })
    }
    return { measured, title, slug: slugFromTitle(title), total, pages: selected }
  } finally {
    await browser.close()
    await stop()
  }
}

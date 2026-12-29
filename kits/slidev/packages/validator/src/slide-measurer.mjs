import { Deck } from './deck.mjs'
import { DeckWindow } from './deck-window.mjs'
import { LayoutComparison } from './layout-comparison.mjs'
import { measureLayout } from './measure/layout.mjs'
import { measureSafeArea } from './measure/safe-area.mjs'
import { measureSlide } from './measure/slide.mjs'
import { SafeArea } from './safe-area/safe-area.mjs'
import { StylesheetSync } from './stylesheet-sync.mjs'
import { Toolkit } from './toolkit.mjs'

/** The Slidev canvas is a fixed 16:9 box. */
const CANVAS = { width: 980, height: 552 }

/** The validator's own browser window: the canvas plus a small margin. */
const VALIDATOR_WINDOW = { width: CANVAS.width + 10, height: CANVAS.height + 5 }

/**
 * A presentation screen for `window-size-independent`: a slide must look the same in
 * it. Larger than any viewport breakpoint and 16:10, so a rule on the window's
 * aspect ratio shows up too.
 */
const PRESENTATION_WINDOW = { width: 1920, height: 1200 }

/**
 * Takes the measurements the rendered rules consume, once per slide:
 * `metrics`, `safeArea` and, with a second window, `windowLayouts`.
 */
export class SlideMeasurer {
  #validatorWindow
  #presentationWindow
  #safeArea = SafeArea.of(new Toolkit(Deck.current()))

  static async open(browser, url, { compareWindows, log }) {
    const validatorWindow = await DeckWindow.open(browser, url, VALIDATOR_WINDOW, { log })
    if (!compareWindows) return new SlideMeasurer(validatorWindow, null)
    const presentationWindow = await DeckWindow.open(browser, url, PRESENTATION_WINDOW, { log })
    if (!(await new StylesheetSync(validatorWindow, presentationWindow, (window) => window.load()).ensureSame())) {
      log('The two windows still hold different stylesheets after several reloads: window-size-independent may report differences that are none.')
    }
    return new SlideMeasurer(validatorWindow, presentationWindow)
  }

  constructor(validatorWindow, presentationWindow) {
    this.#validatorWindow = validatorWindow
    this.#presentationWindow = presentationWindow
  }

  describeDeck() {
    return this.#validatorWindow.describeDeck()
  }

  async measure(n) {
    let [slide, presentation] = await this.#measureInBothWindows(n)
    // A slide still loading or animating in one window differs by timing, not by
    // window size: measure both again before calling it a difference.
    if (presentation && slide.layout && new LayoutComparison(slide.layout, presentation).change) {
      ;[slide, presentation] = await this.#measureInBothWindows(n)
    }
    const { metrics, safeArea, layout } = slide
    return { metrics, safeArea, windowLayouts: this.#presentationWindow && this.#windowLayouts(layout, presentation) }
  }

  #measureInBothWindows(n) {
    return Promise.all([this.#measureSlide(n), this.#measurePresentation(n)])
  }

  #measureSlide(n) {
    const window = this.#validatorWindow
    return window.measureSlide(n, async () => ({
      metrics: await window.evaluate(measureSlide, n),
      safeArea: this.#safeArea && (await window.evaluate(measureSafeArea, { n, overlaySel: this.#overlaySelectors, canvas: this.#safeArea.canvas })),
      layout: this.#presentationWindow && (await window.evaluate(measureLayout, n)),
    }))
  }

  #measurePresentation(n) {
    const window = this.#presentationWindow
    return window && window.measureSlide(n, () => window.evaluate(measureLayout, n))
  }

  get #overlaySelectors() {
    return this.#safeArea.overlays.map(({ id, selector, zIndex }) => ({ id, selector, zIndex }))
  }

  #windowLayouts(reference, presentation) {
    return {
      referenceWindow: this.#validatorWindow.name,
      presentationWindow: this.#presentationWindow.name,
      reference,
      presentation,
    }
  }
}

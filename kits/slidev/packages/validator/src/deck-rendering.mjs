import { chromium } from 'playwright-chromium'
import { Deck } from './deck.mjs'
import { PageSelection } from './page-selection.mjs'
import { SlideMeasurer } from './slide-measurer.mjs'
import { SlidevServer } from './slidev-server.mjs'

/**
 * The deck rendered for measuring: boot (or reuse) a Slidev dev server, drive
 * headless Chromium through every selected slide fully revealed, and measure each.
 * Driving Chromium directly (playwright-chromium's `chromium`) keeps this a plain CLI
 * with no test-runner dependency.
 */
export class DeckRendering {
  #deck = Deck.current()
  #server
  #pages
  #compareWindows
  #log

  constructor({ port, pages, compareWindows = true, log = () => {} }) {
    this.#server = new SlidevServer({ root: this.#deck.root, entry: this.#deck.entry, port, log })
    this.#pages = new PageSelection(pages)
    this.#compareWindows = compareWindows
    this.#log = log
  }

  /**
   * Returns { measured, title }. `measured` is
   * [{ slide, file, metrics, safeArea, windowLayouts }], one entry per selected slide
   * (a measurement is null if the slide fails to render).
   */
  async measure() {
    await this.#server.start()
    const browser = await chromium.launch({ headless: true })
    try {
      const measurer = await SlideMeasurer.open(browser, this.#server.url, { compareWindows: this.#compareWindows, log: this.#log })
      const { title, total } = await measurer.describeDeck()
      return { measured: await this.#measureSlides(measurer, this.#pages.within(total)), title }
    } finally {
      await browser.close()
      await this.#server.stop()
    }
  }

  async #measureSlides(measurer, slides) {
    const fileByPage = await this.#deck.slideFileByPage()
    const measured = []
    for (const slide of slides) {
      measured.push({ slide, file: fileByPage.get(slide) ?? this.#deck.relative(this.#deck.entry), ...(await measurer.measure(slide)) })
    }
    return measured
  }
}

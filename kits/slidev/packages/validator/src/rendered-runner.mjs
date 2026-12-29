/**
 * The rendered runner: boot (or reuse) a Slidev dev server for the deck, drive
 * headless Chromium through every selected slide fully revealed, and measure each.
 * The engine applies the rendered rules. Driving Chromium directly
 * (playwright-chromium's `chromium`) keeps this a plain CLI with no test-runner
 * dependency.
 */

import { chromium } from 'playwright-chromium'
import { Deck } from './deck.mjs'
import { parsePages } from './page-selection.mjs'
import { SlideMeasurer } from './slide-measurer.mjs'
import { ensureSlidevServer } from './slidev-server.mjs'

/**
 * Measure the deck. Returns { measured, title }. `measured` is
 * [{ slide, file, metrics, safeArea, windowLayouts }], one entry per selected slide
 * (a measurement is null if the slide fails to render).
 */
export async function measureDeck({ port, pages, compareWindows = true, log = () => {} }) {
  const deck = Deck.current()
  const url = `http://localhost:${port}`
  const server = await ensureSlidevServer({ root: deck.root, entry: deck.entry, port, url, log })
  const browser = await chromium.launch({ headless: true })
  try {
    const measurer = await SlideMeasurer.open(browser, url, { compareWindows, log })
    const { title, total } = await measurer.describeDeck()
    const slides = parsePages(pages, total)
    const fileByPage = await deck.slideFileByPage()
    const measured = []
    for (const slide of slides) {
      measured.push({ slide, file: fileByPage.get(slide) ?? deck.relative(deck.entry), ...(await measurer.measure(slide)) })
    }
    return { measured, title }
  } finally {
    await browser.close()
    await server.stop()
  }
}

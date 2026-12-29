// When a freshly opened deck counts as loaded, on a page that acts like Slidev's preload (no Slidev).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { chromium } from 'playwright-chromium'
import { trackRequests } from '../src/settle.mjs'
import { warmUp } from '../src/warm-up.mjs'

const WINDOW = { width: 990, height: 557 }

/** A deck of three slides: the first is marked at once, `script` decides about the others. */
const deckPage = (script) => `<!doctype html><script>
  const slides = [{ meta: { __preloaded: true } }, { meta: {} }, { meta: {} }]
  window.__slidev__ = { nav: { total: slides.length, slides } }
  ${script}
</script>`

async function openDeck(html, options) {
  const server = createServer((_, response) => response.setHeader('content-type', 'text/html').end(html)).listen(0)
  await once(server, 'listening')
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage({ viewport: WINDOW })
    trackRequests(page)
    await page.goto(`http://localhost:${server.address().port}`)
    await warmUp(page, options)
    return await page.evaluate(() => window.__slidev__.nav.slides.map(({ meta }) => meta.__preloaded === true))
  } finally {
    await browser.close()
    server.closeAllConnections()
    server.close()
  }
}

const PRELOAD_REST = 'slides.forEach(({ meta }) => { if (meta.preload !== false) meta.__preloaded = true })'

// On a slow machine Slidev's own timer runs late: CI then measured a deck that was still loading.
test('a deck is loaded only once every slide is preloaded, however late that starts', { timeout: 30_000 }, async () => {
  assert.deepEqual(await openDeck(deckPage(`setTimeout(() => { ${PRELOAD_REST} }, 6000)`)), [true, true, true])
})

test('a slide that opts out of preloading is not waited for', { timeout: 30_000 }, async () => {
  assert.deepEqual(await openDeck(deckPage(`slides[2].meta.preload = false; ${PRELOAD_REST}`)), [true, true, false])
})

test('a deck that does not finish loading fails instead of being measured', { timeout: 30_000 }, async () => {
  const neverPreloaded = deckPage('')
  const neverQuiet = deckPage(`${PRELOAD_REST}; setInterval(() => fetch('/again'), 200)`)
  for (const html of [neverPreloaded, neverQuiet]) {
    await assert.rejects(openDeck(html, { warmUpTimeoutMs: 2000 }), /still loading its slides after 2 s in the 990x557 window/)
  }
})

test('a Slidev version without the mark is waited for a fixed time, with a warning', { timeout: 30_000 }, async () => {
  const warnings = []
  await openDeck(deckPage('delete slides[0].meta.__preloaded'), { firstMarkTimeoutMs: 500, log: (warning) => warnings.push(warning) })
  assert.equal(warnings.length, 1)
  assert.match(warnings[0], /does not say which slides it has preloaded/)
})

// When a slide counts as settled, on a plain page in Chromium (no Slidev).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-chromium'
import { trackRequests, waitForSettledSlide } from '../src/settle.mjs'

const ORIGIN = 'http://deck.test'
const DIAGRAM = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200"/><text y="20">diagram</text></svg>'

// A slide like one with a <Figure> of an .svg: its layout stands still while the diagram is fetched.
const SLIDE = `<!doctype html><div class="slidev-page-1"><h1>Title</h1><div id="figure"></div></div>
<script>fetch('/diagram.svg').then((r) => r.text()).then((svg) => { document.getElementById('figure').innerHTML = svg })</script>`

async function openSlide(browser, html, { diagramDelayMs = 0 } = {}) {
  const page = await browser.newPage()
  trackRequests(page)
  await page.route(`${ORIGIN}/`, (route) => route.fulfill({ contentType: 'text/html', body: html }))
  await page.route(`${ORIGIN}/diagram.svg`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, diagramDelayMs))
    await route.fulfill({ contentType: 'image/svg+xml', body: DIAGRAM })
  })
  await page.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded' })
  return page
}

// A slow runner measured such a slide before its diagram had arrived.
test('a slide is settled only once the content it fetches has arrived', { timeout: 30_000 }, async () => {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await openSlide(browser, SLIDE, { diagramDelayMs: 1500 })
    await waitForSettledSlide(page, 1)
    assert.equal(await page.locator('.slidev-page-1 svg rect').count(), 1)
  } finally {
    await browser.close()
  }
})

// A slide like a `showcase` after a click: Vue's out-in transition fades the old
// detail panel out, then the new one in. The fade moves no box, so the layout
// stands still while the panel is half swapped.
const FADE_MS = 400
const CROSS_FADE = `<!doctype html><style>.fade-enter-active, .fade-leave-active { transition: opacity ${FADE_MS}ms }</style>
<div class="slidev-page-1"><div id="detail" class="fade-leave-active"><p>old</p></div></div>
<script>
  const detail = document.getElementById('detail')
  setTimeout(() => {
    detail.className = 'fade-enter-active'
    detail.innerHTML = '<p>new</p><p>new</p>'
    setTimeout(() => detail.removeAttribute('class'), ${FADE_MS})
  }, ${FADE_MS})
</script>`

// CI measured such a slide with the old panel in one window size and the new one in the other.
test('a slide is settled only once its enter and leave transitions are over', { timeout: 30_000 }, async () => {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await openSlide(browser, CROSS_FADE)
    await waitForSettledSlide(page, 1)
    assert.equal(await page.locator('#detail p').count(), 2)
    assert.equal(await page.locator('#detail[class]').count(), 0)
  } finally {
    await browser.close()
  }
})

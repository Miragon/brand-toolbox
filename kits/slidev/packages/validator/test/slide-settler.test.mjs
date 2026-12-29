// When a slide counts as settled, on a plain page in Chromium (no Slidev).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-chromium'
import { RequestTracker } from '../src/request-tracker.mjs'
import { SlideSettler } from '../src/slide-settler.mjs'

const trackers = new WeakMap()
const trackRequests = (page) => trackers.set(page, new RequestTracker(page))
const waitForSettledSlide = (page, n) => new SlideSettler(page, trackers.get(page)).settle(n)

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

// A slide like one with a pulsing marker: the animation never ends, so its layout never stands still by itself.
const ENDLESS_PULSE = `<!doctype html><style>
  @keyframes pulse { from { transform: scale(1) } to { transform: scale(3) } }
  #marker, #ring::before { display: block; width: 100px; height: 100px; animation: pulse 700ms linear infinite alternate }
  #ring::before { content: '' }
</style>
<div class="slidev-page-1"><div id="marker"></div><div id="ring"></div></div>`

// Two windows measured such a slide at different moments of its animation.
test('a slide with endless animations settles at their start', { timeout: 30_000 }, async () => {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await openSlide(browser, ENDLESS_PULSE)
    await page.waitForTimeout(300)
    const startedAt = Date.now()
    await waitForSettledSlide(page, 1)
    assert.ok(Date.now() - startedAt < 5_000, 'the slide settles before the timeout')
    await page.waitForTimeout(200)
    assert.equal(await page.locator('#marker').evaluate((el) => el.getBoundingClientRect().width), 100)
    assert.equal(await page.locator('#ring').evaluate((el) => getComputedStyle(el, '::before').transform), 'matrix(1, 0, 0, 1, 0, 0)')
  } finally {
    await browser.close()
  }
})

// The entrance has to play to its end: held at its start, the slide would be measured before its content is in place.
const FINITE_ENTRANCE = `<!doctype html><style>
  @keyframes enter { from { width: 100px } to { width: 400px } }
  #panel { height: 100px; animation: enter 600ms linear both }
</style>
<div class="slidev-page-1"><div id="panel"></div></div>`

test('a finite animation plays to its end before the slide is settled', { timeout: 30_000 }, async () => {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await openSlide(browser, FINITE_ENTRANCE)
    await waitForSettledSlide(page, 1)
    assert.equal(await page.locator('#panel').evaluate((el) => el.getBoundingClientRect().width), 400)
  } finally {
    await browser.close()
  }
})

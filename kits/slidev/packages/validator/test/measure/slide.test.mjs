// What the measurement of a slide counts as content, on a plain page in Chromium (no Slidev).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-chromium'
import { measureSlide } from '../src/rules/rendered/measure.mjs'

const CANVAS = 'width: 980px; height: 552px; position: relative; overflow: hidden'

function slide(body) {
  return `<!doctype html><body style="margin: 0"><div class="slidev-page-1"><div class="slidev-layout" style="${CANVAS}">
    <h1>Title</h1>${body}
  </div></div></body>`
}

async function measure(html) {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 980, height: 552 } })
    await page.setContent(html)
    return await page.evaluate(measureSlide, 1)
  } finally {
    await browser.close()
  }
}

// Like the line-art backgrounds of `cover` and `closing`: its shapes run past the slide on purpose.
const DECORATION = `<svg aria-hidden="true" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"
  style="position: absolute; inset: 0; width: 100%; height: 100%">
  <rect x="-200" y="-200" width="2400" height="1400" fill="none" stroke="white" />
</svg>`

test('shapes a decoration clips at the edge of the slide do not count as content', { timeout: 30_000 }, async () => {
  const metrics = await measure(slide(DECORATION))
  assert.equal(metrics.right, 980)
  assert.ok(metrics.contentBottom < 552, `contentBottom ${metrics.contentBottom}`)
})

test('content past the edge of the slide still counts', { timeout: 30_000 }, async () => {
  const metrics = await measure(slide(`${DECORATION}<p style="width: 1200px">Too wide</p>`))
  assert.ok(metrics.right >= 1200, `right ${metrics.right}`)
})

// Like a static diagram without alt text: hidden from assistive technology, yet it is content.
test('a diagram hidden from assistive technology that runs past the bottom still counts', { timeout: 30_000 }, async () => {
  const diagram = `<div aria-hidden="true"><svg viewBox="0 0 400 400" style="display: block; width: 400px; height: 500px"><rect width="400" height="400" /></svg></div>`
  const metrics = await measure(slide(diagram))
  assert.ok(metrics.contentBottom > 552, `contentBottom ${metrics.contentBottom}`)
})

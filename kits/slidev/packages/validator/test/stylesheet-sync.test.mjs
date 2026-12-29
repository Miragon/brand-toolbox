// Both windows of a run render the same stylesheets, on a plain page in Chromium (no Slidev).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-chromium'
import { StylesheetSync } from '../src/stylesheet-sync.mjs'

const ensureSameStyles = (page, otherPage, reload) => new StylesheetSync(page, otherPage, reload).ensureSame()

const ORIGIN = 'http://deck.test'
const EARLY_SHEET = '.text { color: black }'
const FULL_SHEET = '.text { color: black } .icon { width: 12px; height: 12px }'

// Each page gets the sheets in turn, one per load; the last one stays.
async function openWindow(browser, sheets) {
  const page = await browser.newPage()
  let loads = 0
  await page.route(`${ORIGIN}/`, (route) => {
    const sheet = sheets[Math.min(loads++, sheets.length - 1)]
    return route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><style data-vite-dev-id="/__uno.css">${sheet}</style><i class="icon" style="display: block"></i>`,
    })
  })
  await page.goto(`${ORIGIN}/`)
  return { page, loads: () => loads }
}

async function withBrowser(run) {
  const browser = await chromium.launch({ headless: true })
  try {
    await run(browser)
  } finally {
    await browser.close()
  }
}

const reload = (page) => page.reload()

// CI measured a deck whose second window had missed the last updates of the UnoCSS sheet.
test('a window with an outdated stylesheet is reloaded', { timeout: 30_000 }, () =>
  withBrowser(async (browser) => {
    const reference = await openWindow(browser, [FULL_SHEET])
    const presentation = await openWindow(browser, [EARLY_SHEET, FULL_SHEET])
    assert.equal(await ensureSameStyles(reference.page, presentation.page, reload), true)
    assert.equal(await presentation.page.locator('.icon').evaluate((icon) => icon.offsetWidth), 12)
  }),
)

test('windows with the same stylesheets are not reloaded', { timeout: 30_000 }, () =>
  withBrowser(async (browser) => {
    const reference = await openWindow(browser, [FULL_SHEET])
    const presentation = await openWindow(browser, [FULL_SHEET])
    assert.equal(await ensureSameStyles(reference.page, presentation.page, reload), true)
    assert.deepEqual([reference.loads(), presentation.loads()], [1, 1])
  }),
)

test('stylesheets that never match do not reload forever', { timeout: 30_000 }, () =>
  withBrowser(async (browser) => {
    const reference = await openWindow(browser, [FULL_SHEET])
    const presentation = await openWindow(browser, [EARLY_SHEET])
    assert.equal(await ensureSameStyles(reference.page, presentation.page, reload), false)
  }),
)

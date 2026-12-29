// The bundled logo vectors are the untouched official artwork.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { LogoFill } from '../../../src/brand/logo-fill.mjs'
import { LogoSvg } from '../../../src/brand/logo-svg.mjs'
import { ruleById } from '../../../src/rules/index.mjs'
import { SourceText } from '../../../src/source-text.mjs'
import { KIT_ROOT as REPO_ROOT, fixture, withDeck, withRoot } from '../../support/deck-root.mjs'

const checkLogoSvg = (svg, asset) => new LogoSvg(new SourceText(svg), asset).problems
const normalizeFill = (literal) => new LogoFill(literal).hex

const WORDMARK = { file: 'packages/toolkit/assets/logo.svg', variant: 'gruen', viewBox: '0 0 316.05 48.42', fill: '#00e676' }
const svgOf = (viewBox, style) => `<?xml version="1.0" encoding="UTF-8"?><svg id="Ebene_2" viewBox="${viewBox}"><defs><style>${style}</style></defs><g id="Logo"><path class="cls-1" d="M0,0"/></g></svg>`

test('logo: the official vector passes', () => {
  assert.deepEqual(checkLogoSvg(svgOf('0 0 316.05 48.42', '.cls-1{fill:#00e676;}'), WORDMARK), [])
})

test('logo: the white variant passes with the short #fff form', () => {
  const white = { ...WORDMARK, variant: 'weiss', fill: '#fff' }
  assert.deepEqual(checkLogoSvg(svgOf('0 0 316.05 48.42', '.cls-1{fill:#FFFFFF;}'), white), [])
  assert.equal(normalizeFill('#FFF'), '#ffffff')
})

test('logo: the exact bug that shipped, a single wrong digit, is caught', () => {
  const problems = checkLogoSvg(svgOf('0 0 316.05 48.42', '.cls-1{fill:#00e476;}'), WORDMARK)
  assert.equal(problems.length, 1)
  assert.match(problems[0].message, /#00e476 is not the official "gruen" colour #00e676/)
})

test('logo: a rescaled or cropped mark changes the viewBox and is caught', () => {
  const problems = checkLogoSvg(svgOf('0 0 181.58 28.42', '.cls-1{fill:#00e676;}'), WORDMARK)
  assert.equal(problems.length, 1)
  assert.match(problems[0].message, /viewBox "0 0 181.58 28.42" is not the official "0 0 316.05 48.42"/)
})

test('logo: a second colour makes it no longer the single-colour mark', () => {
  const svg = svgOf('0 0 316.05 48.42', '.cls-1{fill:#00e676;}.cls-2{fill:#335de5;}')
  const problems = checkLogoSvg(svg, WORDMARK)
  assert.ok(problems.some((p) => /declares 2 fills/.test(p.message)))
})

test('logo: a stripped fill is caught, and so is a missing viewBox', () => {
  const svg = '<svg id="Ebene_2"><defs><style>.cls-1{stroke:#00e676;}</style></defs></svg>'
  const problems = checkLogoSvg(svg, WORDMARK)
  assert.deepEqual(problems.map((p) => p.message.slice(0, 20)), ['has no viewBox (the ', 'declares no fill (ex'])
})

test('logo: the repo\'s bundled assets are the official vectors', async () => {
  await withRoot(REPO_ROOT, () => {
    const out = ruleById('brand-logo-asset').check()
    assert.ok(Array.isArray(out), `rule was skipped: ${out.skipped}`)
    assert.deepEqual(out.map((o) => `${o.file}:${o.line} ${o.message}`), [])
  })
})

test('logo: a repo that vendors no assets is reported as not-applicable, never as a pass', async () => {
  await withRoot(fixture('nested-deck'), () => {
    assert.match(ruleById('brand-logo-asset').check().skipped, /no bundled logo assets/)
  })
})

test('the rule reports a recoloured logo and a missing one', () => {
  const official = readFileSync(join(REPO_ROOT, WORDMARK.file), 'utf8')
  return withDeck({ [WORDMARK.file]: official.replaceAll(/#00e676/gi, '#00e476') }, () => {
    const found = ruleById('brand-logo-asset').check()
    assert.ok(found.some(({ file, message }) => file === WORDMARK.file && /#00e476 is not the official/.test(message)))
    assert.ok(found.some(({ file, message }) => file === 'packages/toolkit/assets/logo-white.svg' && message.startsWith('missing: ')))
  })
})

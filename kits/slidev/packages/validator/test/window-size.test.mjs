// `window-size-independent` on synthetic layouts (no browser), the `--entry`
// option and the helpers that follow it.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describeChange } from '../src/layout-change.mjs'
import { WindowSizeIndependent } from '../src/rules/rendered/window-size-independent.mjs'
import { runRules } from '../src/engine.mjs'
import { loadConfig } from '../src/config.mjs'
import { Deck } from '../src/deck.mjs'

const windowSizeIndependent = new WindowSizeIndependent()

const TEST_DIR = dirname(fileURLToPath(import.meta.url))
const CLI = join(TEST_DIR, '..', 'bin', 'index.mjs')

const title = (height, fontSize) => ['h2.content-title', 80, 79.2, 820, height, fontSize]
const paragraph = (top) => ['p', 80, top, 820, 24, '16px']

const windowLayouts = (reference, presentation) => ({ referenceWindow: '990x557', presentationWindow: '1920x1200', reference, presentation })
const evaluate = (reference, presentation) => windowSizeIndependent.evaluate(windowLayouts(reference, presentation), { slide: 9, file: 'example.md' })

test('the same layout in both windows passes', () => {
  assert.deepEqual(evaluate([title(41, '33.66px'), paragraph(140)], [title(41, '33.66px'), paragraph(140)]), [])
})

test('sub-pixel rounding is not a change', () => {
  assert.deepEqual(evaluate([title(41, '33.66px')], [title(41.8, '33.66px')]), [])
})

test('a title that grows with the window is reported with its font size', () => {
  const [violation] = evaluate([title(41, '33.66px'), paragraph(140)], [title(96, '46.4px'), paragraph(195)])
  assert.equal(violation.slide, 9)
  assert.equal(violation.file, 'example.md')
  assert.match(violation.message, /990x557 and a 1920x1200 window/)
  assert.match(violation.message, /h2\.content-title font-size 33\.66px → 46\.4px, 820x41px → 820x96px/)
  assert.match(violation.message, /, and 1 more element\./)
  assert.match(violation.message, /vw, vh, vmin, vmax/)
})

test('a layout change without a font change names the first element that moved', () => {
  assert.match(describeChange([paragraph(140)], [paragraph(160)]), /^p 820x24px → 820x24px at 80,140 → 80,160$/)
})

test('a visible change is named before one of an empty element', () => {
  const hiddenTitle = (fontSize) => ['h1', 0, 0, 0, 0, fontSize]
  assert.match(describeChange([hiddenTitle('53.46px'), paragraph(140)], [hiddenTitle('73.6px'), paragraph(160)]), /^p 820x24px/)
})

test('a different number of elements is a change', () => {
  assert.equal(describeChange([paragraph(140)], [paragraph(140), paragraph(170)]), '2 elements instead of 1 in the larger window')
})

test('a slide measured in one window only is not judged', () => {
  assert.deepEqual(evaluate(null, [paragraph(140)]), [])
})

test('the engine hands the rule the windowLayouts measurement and fails the deck', async () => {
  const config = await loadConfig()
  const measured = [{ slide: 9, file: 'example.md', metrics: {}, safeArea: null, windowLayouts: windowLayouts([title(41, '33.66px')], [title(96, '46.4px')]) }]
  const [result] = runRules([windowSizeIndependent], config, { measured })
  assert.equal(result.status, 'error')
  assert.equal(result.errors.length, 1)
})

test('the deck entry defaults to deck/slides.md and follows SLIDEV_VALIDATOR_ENTRY', () => {
  const previous = { root: process.env.SLIDEV_VALIDATOR_ROOT, entry: process.env.SLIDEV_VALIDATOR_ENTRY }
  process.env.SLIDEV_VALIDATOR_ROOT = '/decks/talk'
  try {
    delete process.env.SLIDEV_VALIDATOR_ENTRY
    assert.equal(Deck.current().entry, '/decks/talk/deck/slides.md')
    assert.equal(Deck.current().dir, '/decks/talk/deck')
    assert.equal(Deck.current().glob('deck/**/*.vue'), 'deck/**/*.vue')

    process.env.SLIDEV_VALIDATOR_ENTRY = 'example.md'
    assert.equal(Deck.current().entry, '/decks/talk/example.md')
    assert.equal(Deck.current().dir, '/decks/talk')
    assert.equal(Deck.current().glob('deck/**/*.vue'), '**/*.vue')
    assert.equal(Deck.current().glob('packages/toolkit/**/*.vue'), 'packages/toolkit/**/*.vue')

    process.env.SLIDEV_VALIDATOR_ENTRY = 'slides/talk.md'
    assert.equal(Deck.current().glob('deck/**/*.excalidraw.svg'), 'slides/**/*.excalidraw.svg')
  } finally {
    for (const [key, value] of [['SLIDEV_VALIDATOR_ROOT', previous.root], ['SLIDEV_VALIDATOR_ENTRY', previous.entry]]) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

// Slidev runs in the root, so a relative root resolved again from there pointed outside the deck.
test('a relative SLIDEV_VALIDATOR_ROOT resolves against the working directory', () => {
  const previous = { root: process.env.SLIDEV_VALIDATOR_ROOT, entry: process.env.SLIDEV_VALIDATOR_ENTRY }
  process.env.SLIDEV_VALIDATOR_ROOT = '..'
  delete process.env.SLIDEV_VALIDATOR_ENTRY
  try {
    assert.equal(Deck.current().root, resolve('..'))
    assert.equal(Deck.current().entry, resolve('..', 'deck', 'slides.md'))
  } finally {
    for (const [key, value] of [['SLIDEV_VALIDATOR_ROOT', previous.root], ['SLIDEV_VALIDATOR_ENTRY', previous.entry]]) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

test('--entry with a missing file stops with exit code 2', () => {
  assert.throws(
    () => execFileSync('node', [CLI, '--entry', 'no-such-deck.md'], { cwd: TEST_DIR, stdio: 'pipe' }),
    (err) => err.status === 2 && /Deck entry not found: no-such-deck\.md/.test(err.stderr.toString()),
  )
})

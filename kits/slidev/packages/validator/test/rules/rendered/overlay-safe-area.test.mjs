// The rule with the toolkit's own safe-area model; the geometry is tested in test/safe-area/.

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { OverlaySafeArea } from '../../../src/rules/rendered/overlay-safe-area.mjs'
import { KIT_ROOT, withRoot } from '../../support/deck-root.mjs'

const FOOTER = { id: 'page-display', rect: { left: 32, top: 526, right: 120, bottom: 540 } }

const evaluate = (rect, exceptions = []) => {
  const content = [{ label: 'div.mg-card', rect, zIndex: null, opaque: false }]
  return withRoot(KIT_ROOT, () => new OverlaySafeArea().evaluate({ overlays: [FOOTER], content, exceptions }, { slide: 5, file: 'example.md' }))
}
const CLEAR = { left: 64, top: 100, right: 916, bottom: 500 }
const IN_FOOTER = { ...CLEAR, bottom: 530 }

test('content that ends above the footer band passes', async () => {
  assert.deepEqual(await evaluate(CLEAR), [])
})

test('content in the footer band is reported with the overlay it does not clear', async () => {
  const [violation, ...others] = await evaluate(IN_FOOTER)
  assert.deepEqual(others, [])
  assert.deepEqual([violation.file, violation.slide], ['example.md', 5])
  assert.match(violation.message, /^does not clear the page \/ chapter display: \[overlap\] div\.mg-card /)
})

test('a documented exception of the slide lets it pass', async () => {
  assert.deepEqual(await evaluate(IN_FOOTER, [{ overlay: 'page-display', reason: 'the map bleeds behind the label by design' }]), [])
})

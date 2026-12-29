import { test } from 'node:test'
import assert from 'node:assert/strict'

import { CardWhite } from '../../../src/rules/rendered/card-white.mjs'

const CLEAN = { cw: 980, ch: 552, right: 980, contentBottom: 500, blueHeads: 0, badCards: 0 }
const evaluate = (metrics) => new CardWhite().evaluate({ ...CLEAN, ...metrics }, { slide: 5, file: 'example.md' })

test('a slide with white cards passes', () => {
  assert.deepEqual(evaluate({}), [])
})

test('coloured cards are reported with their number', () => {
  const [violation, ...others] = evaluate({ badCards: 2 })
  assert.deepEqual(others, [])
  assert.deepEqual([violation.file, violation.slide], ['example.md', 5])
  assert.match(violation.message, /^2 card\(s\) have a colored/)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { ElementOverflow } from '../../../src/rules/rendered/element-overflow.mjs'

const CLEAN = { cw: 980, ch: 552, right: 980, contentBottom: 500, blueHeads: 0, badCards: 0 }
const evaluate = (metrics) => new ElementOverflow().evaluate({ ...CLEAN, ...metrics }, { slide: 5, file: 'example.md' })

test('content passes up to 16px above the bottom and 2px past the right edge', () => {
  assert.deepEqual(evaluate({ contentBottom: 536, right: 982 }), [])
})

test('content closer to the bottom, past it or past the right edge is reported', () => {
  const messageFor = (metrics) => {
    const [violation, ...others] = evaluate(metrics)
    assert.deepEqual(others, [])
    assert.deepEqual([violation.file, violation.slide], ['example.md', 5])
    return violation.message
  }
  assert.match(messageFor({ contentBottom: 537 }), /^only 15px clear of the bottom/)
  assert.match(messageFor({ contentBottom: 560 }), /^content runs 8px past the bottom/)
  assert.match(messageFor({ right: 983 }), /^3px past the right edge/)
  assert.match(messageFor({ contentBottom: 560, right: 1040 }), /^content runs 8px past the bottom .* and 60px past the right edge/)
})

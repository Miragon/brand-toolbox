import { test } from 'node:test'
import assert from 'node:assert/strict'

import { HeadingBlack } from '../../../src/rules/rendered/heading-black.mjs'

const CLEAN = { cw: 980, ch: 552, right: 980, contentBottom: 500, blueHeads: 0, badCards: 0 }
const evaluate = (metrics) => new HeadingBlack().evaluate({ ...CLEAN, ...metrics }, { slide: 5, file: 'example.md' })

test('a slide without blue headings passes', () => {
  assert.deepEqual(evaluate({}), [])
})

test('blue headings are reported with their number', () => {
  const [violation, ...others] = evaluate({ blueHeads: 2 })
  assert.deepEqual(others, [])
  assert.deepEqual([violation.file, violation.slide], ['example.md', 5])
  assert.match(violation.message, /^2 heading\(s\) render blue/)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { ruleById } from '../../../src/rules/index.mjs'
import { MarkdownBody } from '../../../src/slide/markdown-body.mjs'
import { checkSlides } from '../../support/deck-root.mjs'

const countNestedLists = (content) => new MarkdownBody(content).countNestedLists()

test('nested-bullets: a single-level list is clean', () => {
  assert.equal(countNestedLists('- one\n- two\n- three'), 0)
})

test('nested-bullets: an indented sub-bullet is a nested level', () => {
  assert.equal(countNestedLists('- one\n  - nested a\n  - nested b\n- two'), 1)
})

test('nested-bullets: ordered-under-bullet also counts', () => {
  assert.equal(countNestedLists('- one\n  1. step a\n  2. step b'), 1)
})

test('nested-bullets: empty or non-string content is a no-op', () => {
  assert.equal(countNestedLists(''), 0)
  assert.equal(countNestedLists(undefined), 0)
})

test('the rule reports the slide with its file and line, and passes a clean one', async () => {
  const rule = ruleById('no-nested-bullets')
  const [violation, ...others] = await checkSlides(rule, '# Title\n\n---\n\n- one\n  - nested\n')
  assert.deepEqual(others, [])
  assert.deepEqual([violation.file, violation.line], ['deck/slides.md', 4])
  assert.match(violation.message, /^1 nested list/)
  assert.deepEqual(await checkSlides(rule, '# Title\n\n---\n\n- one\n- two\n'), [])
})

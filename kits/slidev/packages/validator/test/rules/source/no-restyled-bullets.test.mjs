import { test } from 'node:test'
import assert from 'node:assert/strict'

import { findRestyledBullets } from '../../../src/slide-scan/inline-style.mjs'
import { ruleById } from '../../../src/rules/index.mjs'
import { checkSlides } from '../../support/deck-root.mjs'

test('restyled-bullets: a style attribute overriding list-style is flagged', () => {
  assert.deepEqual(findRestyledBullets('<ul style="list-style: none"><li>x</li></ul>'), [1])
})

test('restyled-bullets: list-style inside inline code is not flagged', () => {
  assert.deepEqual(findRestyledBullets('Use `list-style: none` sparingly.'), [])
})

test('the rule reports the slide with its file and line, and passes a clean one', async () => {
  const rule = ruleById('no-restyled-bullets')
  const [violation, ...others] = await checkSlides(rule, '# Title\n\n<Card style="list-style: none">x</Card>\n')
  assert.deepEqual(others, [])
  assert.deepEqual([violation.file, violation.line], ['deck/slides.md', 3])
  assert.match(violation.message, /^overrides bullet styling inline/)
  assert.deepEqual(await checkSlides(rule, '# Title\n\n- one\n- two\n'), [])
})

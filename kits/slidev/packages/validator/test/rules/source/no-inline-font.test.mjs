import { test } from 'node:test'
import assert from 'node:assert/strict'

import { ruleById } from '../../../src/rules/index.mjs'
import { SlideFile } from '../../../src/slide-file.mjs'
import { checkSlides } from '../../support/deck-root.mjs'

const findInlineFonts = (source) => ruleById('no-inline-font').findViolations({ slideFiles: [new SlideFile('slides.md', 'slides.md', source)] }).map(({ line }) => line)

test('inline-font: a style attribute setting font-family is flagged', () => {
  assert.deepEqual(findInlineFonts('<Card style="font-family: serif">x</Card>'), [1])
  assert.deepEqual(findInlineFonts(`<Card :style="'font-family: serif'">x</Card>`), [1])
})

test('inline-font: a spacing-only style attribute passes', () => {
  assert.deepEqual(findInlineFonts('<Card style="margin-top: 2rem">x</Card>'), [])
})

test('inline-font: font-family inside a fenced code block is not applied, so not flagged', () => {
  assert.deepEqual(findInlineFonts('```html\n<div style="font-family: serif"></div>\n```'), [])
})

test('inline-font: a data-style / other-suffix attribute is not the style attribute', () => {
  assert.deepEqual(findInlineFonts('<Widget data-style="font-family: serif">x</Widget>'), [])
})

test('the rule reports the slide with its file and line, and passes a clean one', async () => {
  const rule = ruleById('no-inline-font')
  const [violation, ...others] = await checkSlides(rule, '# Title\n\n<Card style="font-family: serif">x</Card>\n')
  assert.deepEqual(others, [])
  assert.deepEqual([violation.file, violation.line], ['deck/slides.md', 3])
  assert.match(violation.message, /^sets font-family inline/)
  assert.deepEqual(await checkSlides(rule, '# Title\n\n<Card style="margin-top: 1rem">x</Card>\n'), [])
})

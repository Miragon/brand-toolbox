import { test } from 'node:test'
import assert from 'node:assert/strict'

import { ruleById } from '../../../src/rules/index.mjs'
import { SlideFile } from '../../../src/slide-file.mjs'
import { checkSlides } from '../../support/deck-root.mjs'

const findEmDashes = (source) => ruleById('no-em-dash').findViolations({ slideFiles: [new SlideFile('slides.md', 'slides.md', source)] }).map(({ line }) => line)

test('em-dash: literal em-dash in body is flagged with its line', () => {
  assert.deepEqual(findEmDashes('# Title\n\nA sentence — with a dash.'), [3])
})

test('em-dash: a frontmatter title em-dash is caught (renders as a heading)', () => {
  assert.deepEqual(findEmDashes('---\ntitle: Before — after\nlayout: content\n---\n\nBody'), [2])
})

test('em-dash: em-dash inside a speaker-note comment is exempt', () => {
  assert.deepEqual(findEmDashes('Body text\n\n<!-- note — in another language -->'), [])
  // a real em-dash on the same line as a note still counts
  assert.deepEqual(findEmDashes('Real — dash <!-- and — a noted one -->'), [1])
})

test('em-dash: a plain hyphen or double hyphen is not an em-dash', () => {
  assert.deepEqual(findEmDashes('foo-bar and a -- b'), [])
})

test('the rule reports the slide with its file and line, and passes a clean one', async () => {
  const rule = ruleById('no-em-dash')
  const [violation, ...others] = await checkSlides(rule, '# Title\n\nOne — two\n')
  assert.deepEqual(others, [])
  assert.deepEqual([violation.file, violation.line], ['deck/slides.md', 3])
  assert.match(violation.message, /^contains an em-dash .*→  One — two$/)
  assert.deepEqual(await checkSlides(rule, '# Title\n\nOne, two\n'), [])
})

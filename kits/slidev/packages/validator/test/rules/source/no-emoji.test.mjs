import { test } from 'node:test'
import assert from 'node:assert/strict'

import { ruleById } from '../../../src/rules/index.mjs'
import { SlideFile } from '../../../src/slide-file.mjs'
import { checkSlides } from '../../support/deck-root.mjs'

const findEmojis = (source) => ruleById('no-emoji').findViolations({ slideFiles: [new SlideFile('slides.md', 'slides.md', source)] }).map(({ line }) => line)

test('emoji: a literal emoji is flagged; plain text is clean', () => {
  assert.deepEqual(findEmojis('Ship it 🚀 now'), [1])
  assert.deepEqual(findEmojis('Ship it now'), [])
})

test('emoji: emoji inside a speaker-note comment is exempt', () => {
  assert.deepEqual(findEmojis('Body\n\n<!-- note 🎉 -->'), [])
})

test('the rule reports the slide with its file and line, and passes a clean one', async () => {
  const rule = ruleById('no-emoji')
  const [violation, ...others] = await checkSlides(rule, '# Title\n\nShip it 🚀\n')
  assert.deepEqual(others, [])
  assert.deepEqual([violation.file, violation.line], ['deck/slides.md', 3])
  assert.match(violation.message, /^contains an emoji/)
  assert.deepEqual(await checkSlides(rule, '# Title\n\nShip it\n'), [])
})

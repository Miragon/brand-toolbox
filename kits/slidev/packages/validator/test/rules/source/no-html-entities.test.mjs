import { test } from 'node:test'
import assert from 'node:assert/strict'

import { ruleById } from '../../../src/rules/index.mjs'
import { checkSlides } from '../../support/deck-root.mjs'

test('an entity is reported with its file and line, the literal character is not', async () => {
  const rule = ruleById('no-html-entities')
  const [violation, ...others] = await checkSlides(rule, '# Title\n\nBPMN &amp; DMN\n')
  assert.deepEqual(others, [])
  assert.deepEqual([violation.file, violation.line], ['deck/slides.md', 3])
  assert.match(violation.message, /^&amp;  →  BPMN &amp; DMN$/)
  assert.deepEqual(await checkSlides(rule, '# Title\n\nBPMN & DMN; more\n'), [])
})

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { ruleById } from '../../../src/rules/index.mjs'
import { checkSlides } from '../../support/deck-root.mjs'

test('a lowercase tag is reported with its file and line, a component is not', async () => {
  const rule = ruleById('no-raw-html')
  const [violation, ...others] = await checkSlides(rule, '# Title\n\n<div class="note">\n')
  assert.deepEqual(others, [])
  assert.deepEqual([violation.file, violation.line], ['deck/slides.md', 3])
  assert.match(violation.message, /^<div>  →  <div class="note">$/)
  assert.deepEqual(await checkSlides(rule, '# Title\n\n<Card>text</Card>\n'), [])
})

test('Vue and Slidev built-ins, links, code samples and speaker notes are not raw HTML', async () => {
  const allowed = ['<template #left>', '<v-clicks>', '<https://miragon.io>', '`<div>`', '```html\n<div></div>\n```', '<!-- <div> -->']
  for (const source of allowed) assert.deepEqual(await checkSlides(ruleById('no-raw-html'), `# Title\n\n${source}\n`), [], source)
})

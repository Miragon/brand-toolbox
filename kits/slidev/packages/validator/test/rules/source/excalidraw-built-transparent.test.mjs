import { test } from 'node:test'
import assert from 'node:assert/strict'

import { ruleById } from '../../../src/rules/index.mjs'
import { withDeck } from '../../support/deck-root.mjs'

const BUILT = 'dist/assets/flow.excalidraw.svg'
const BACKGROUND = '<rect x="0" y="0" width="400" height="200" fill="#ffffff"></rect>'

const check = (files) => withDeck(files, () => ruleById('excalidraw-built-transparent').check())

test('a built diagram without its background passes', async () => {
  assert.deepEqual(await check({ [BUILT]: '<svg><text>flow</text></svg>' }), [])
})

test('a built diagram that kept its background is reported', async () => {
  const [violation, ...others] = await check({ [BUILT]: `<svg>${BACKGROUND}</svg>` })
  assert.deepEqual(others, [])
  assert.equal(violation.file, BUILT)
  assert.match(violation.message, /^still has a baked background rect/)
})

test('a deck that was not built is reported as not applicable, never as a pass', async () => {
  assert.match((await check({ 'deck/slides.md': '# Deck' })).skipped, /^no dist\/ output/)
})

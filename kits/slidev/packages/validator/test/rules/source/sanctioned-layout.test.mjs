import { test } from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'

import { ruleById } from '../../../src/rules/index.mjs'
import { fixture, withRoot } from '../../support/deck-root.mjs'

const DECK_LOCAL_LAYOUT = fixture('deck-local-layout')

test('sanctioned-layout accepts deck-local deck/layouts/*.vue, still rejects unknown', async () => {
  await withRoot(DECK_LOCAL_LAYOUT, async () => {
    const offenders = ruleById('sanctioned-layout').check({ sourceFiles: [join(DECK_LOCAL_LAYOUT, 'deck', 'slides.md')] })
    // `default` (builtin) and `reference-repo` (deck-local) pass; only `bar` is flagged
    assert.equal(offenders.length, 1)
    assert.match(offenders[0].message, /layout: bar is not a sanctioned archetype/)
  })
})

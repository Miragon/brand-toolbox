import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validate } from '../src/index.mjs'
import { KIT_ROOT as REPO_ROOT, withRoot } from './support/deck-root.mjs'

test('source rules pass on the repo reference deck (new-project baseline)', async () => {
  await withRoot(REPO_ROOT, async () => {
    const { results, summary } = await validate({ rendered: false })
    // Every source rule that ran must pass; rendered rules are skipped here.
    const ranSource = results.filter((r) => r.rule.type === 'source' && r.status !== 'off' && r.status !== 'skipped')
    assert.ok(ranSource.length >= 3, 'expected several source rules to run')
    assert.equal(summary.failed, false, 'reference deck must pass source rules')
  })
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DECISION, dmn, lint, messages } from '../../support/models.mjs'

test('a clean decision passes', async () => {
  assert.equal((await lint('dmn-lint', { [DECISION]: dmn('Discount') })).status, 'pass')
})

test('a decision without a label is an error', async () => {
  const result = await lint('dmn-lint', { [DECISION]: dmn() })
  assert.equal(result.status, 'error')
  assert.equal(result.errors[0].file, DECISION)
  assert.match(messages(result)[0], /^decision_discount: .*\(label-required\)$/)
})

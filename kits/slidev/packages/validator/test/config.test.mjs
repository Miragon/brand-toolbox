import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ConfigError } from '../src/config.mjs'
import { withConfig } from './support/config.mjs'

test('unknown rule id is a ConfigError', async () => {
  await assert.rejects(
    withConfig(`export default { extends: ['@miragon/slidev-validator/recommended'], rules: { 'nope': 'error' } }`),
    (e) => e instanceof ConfigError && /Unknown rule id/.test(e.message),
  )
})

test('invalid severity is a ConfigError', async () => {
  await assert.rejects(
    withConfig(`export default { extends: ['@miragon/slidev-validator/recommended'], rules: { 'no-nested-bullets': 'loud' } }`),
    (e) => e instanceof ConfigError && /Invalid severity/.test(e.message),
  )
})

test('a required rule cannot be lowered below error', async () => {
  await assert.rejects(
    withConfig(`export default { extends: ['@miragon/slidev-validator/recommended'], rules: { 'no-em-dash': 'off' } }`),
    (e) => e instanceof ConfigError && /REQUIRED/.test(e.message),
  )
})

test('a required rule cannot be lowered in an override either', async () => {
  await assert.rejects(
    withConfig(`export default { extends: ['@miragon/slidev-validator/recommended'], overrides: [{ files: ['deck/**'], rules: { 'card-white': 'warn' } }] }`),
    (e) => e instanceof ConfigError && /REQUIRED/.test(e.message),
  )
})

test('a required rule MAY be suppressed via an exception', async () => {
  const cfg = await withConfig(
    `export default { extends: ['@miragon/slidev-validator/recommended'], exceptions: [{ rule: 'no-em-dash', reason: 'waiver', ticket: 'X-1', expires: '2999-01-01' }] }`,
  )
  assert.equal(cfg.exceptions.length, 1)
  assert.equal(cfg.severityFor('no-em-dash'), 'error') // severity unchanged; the exception suppresses matching violations
})

test('an exception missing a reason is a ConfigError', async () => {
  await assert.rejects(
    withConfig(`export default { extends: ['@miragon/slidev-validator/recommended'], exceptions: [{ rule: 'no-em-dash' }] }`),
    (e) => e instanceof ConfigError && /reason/.test(e.message),
  )
})

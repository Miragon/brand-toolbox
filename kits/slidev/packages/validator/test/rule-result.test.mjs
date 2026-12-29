import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RuleRun } from '../src/rule-run.mjs'
import { RuleResult } from '../src/rule-result.mjs'
import { ruleById } from '../src/rules/index.mjs'
import { withConfig } from './support/config.mjs'

const summarize = (results) => new RuleRun(results).summary

const fakeRule = (id) => ruleById(id) ?? { id, type: 'source', title: id, meta: { category: 'recommended', default: 'error' } }

test('override turns a rule off for a matching slide dir only', async () => {
  const cfg = await withConfig(
    `export default { extends: ['@miragon/slidev-validator/recommended'], overrides: [{ files: ['deck/chapter/99-legacy/**'], rules: { 'element-overflow': 'off' } }] }`,
  )
  assert.equal(cfg.severityFor('element-overflow', 'deck/chapter/99-legacy/x.md'), 'off')
  assert.equal(cfg.severityFor('element-overflow', 'deck/chapter/01-intro/x.md'), 'error')

  // a violation in the legacy dir is suppressed; one elsewhere is an error
  const r = RuleResult.classify(cfg, fakeRule('element-overflow'), [
    { file: 'deck/chapter/99-legacy/x.md', message: 'overflow' },
    { file: 'deck/chapter/01-intro/x.md', message: 'overflow' },
  ])
  assert.equal(r.status, 'error')
  assert.equal(r.errors.length, 1)
  assert.equal(r.suppressed.length, 1)
})

test('a live exception suppresses; an expired one fails', async () => {
  const live = await withConfig(
    `export default { extends: ['@miragon/slidev-validator/recommended'], exceptions: [{ rule: 'element-overflow', files: ['deck/**'], reason: 'ok', expires: '2999-01-01' }] }`,
  )
  const rLive = RuleResult.classify(live, fakeRule('element-overflow'), [{ file: 'deck/a.md', message: 'overflow' }])
  assert.equal(rLive.status, 'pass')
  assert.equal(rLive.suppressed.length, 1)

  const expired = await withConfig(
    `export default { extends: ['@miragon/slidev-validator/recommended'], exceptions: [{ rule: 'element-overflow', files: ['deck/**'], reason: 'ok', expires: '2000-01-01' }] }`,
  )
  const rExp = RuleResult.classify(expired, fakeRule('element-overflow'), [{ file: 'deck/a.md', message: 'overflow' }])
  assert.equal(rExp.status, 'error')
  assert.equal(rExp.expired.length, 1)
})

test('a warn-severity rule reports but does not fail', async () => {
  const cfg = await withConfig(`export default { extends: ['@miragon/slidev-validator/recommended'], rules: { 'no-nested-bullets': 'warn' } }`)
  const r = RuleResult.classify(cfg, fakeRule('no-nested-bullets'), [{ file: 'deck/a.md', slide: 3, message: 'nested' }])
  assert.equal(r.status, 'warn')
  assert.equal(summarize([r]).failed, false)
})

test('a disabled (off) rule is inactive and reported as off', async () => {
  const cfg = await withConfig(`export default { extends: ['@miragon/slidev-validator/recommended'], rules: { 'no-nested-bullets': 'off' } }`)
  assert.equal(cfg.isActive('no-nested-bullets'), false)
  const r = RuleResult.classify(cfg, fakeRule('no-nested-bullets'), [])
  assert.equal(r.status, 'off')
})

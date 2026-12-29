// The rendered pipeline on synthetic per-slide metrics, no browser.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RuleRun } from '../src/rule-run.mjs'
import { renderedRules } from '../src/rules/index.mjs'
import { withConfig } from './support/config.mjs'

const runRules = (rules, config, run) => RuleRun.of(rules, config, run).results
const summarize = (results) => new RuleRun(results).summary

test('rendered rules fire on bad metrics and map to error', async () => {
  const cfg = await withConfig(`export default { extends: ['@miragon/slidev-validator/recommended'] }`)
  const badMetrics = {
    cw: 980, ch: 552, right: 1040, contentBottom: 552, // overflow + no bottom margin
    blueHeads: 1, badCards: 2,
  }
  const measured = [{ slide: 5, file: 'deck/chapter/01-intro/01-intro.md', metrics: badMetrics }]
  const results = runRules(renderedRules, cfg, { measured })
  const byId = Object.fromEntries(results.map((r) => [r.rule.id, r]))
  for (const id of ['element-overflow', 'heading-black', 'card-white']) {
    assert.equal(byId[id].status, 'error', `${id} should error on bad metrics`)
  }
  assert.equal(summarize(results).failed, true)
})

test('rendered rules pass on clean metrics', async () => {
  const cfg = await withConfig(`export default { extends: ['@miragon/slidev-validator/recommended'] }`)
  const ok = { cw: 980, ch: 552, right: 980, contentBottom: 500, blueHeads: 0, badCards: 0 }
  const results = runRules(renderedRules, cfg, { measured: [{ slide: 1, file: 'deck/slides.md', metrics: ok }] })
  assert.equal(summarize(results).failed, false)
})

test('rendered rules are skipped (not applicable) when the run did not happen', async () => {
  const cfg = await withConfig(`export default { extends: ['@miragon/slidev-validator/recommended'] }`)
  const results = runRules(renderedRules, cfg, {})
  assert.ok(results.every((r) => r.status === 'skipped'))
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { knownRuleIds, ruleById } from '../src/rules/index.mjs'
import recommended from '../src/presets/recommended.mjs'
import required from '../src/presets/required.mjs'

test('recommended preset lists every rule', () => {
  assert.equal(Object.keys(recommended.rules).length, knownRuleIds().size)
})

test('required preset is the required subset, all at error', () => {
  for (const [id, sev] of Object.entries(required.rules)) {
    assert.equal(sev, 'error')
    assert.equal(ruleById(id).meta.category, 'required')
  }
  assert.ok(Object.keys(required.rules).length > 0)
})

test('brand rules are registered as required/error and land in both presets', () => {
  for (const id of ['brand-palette', 'brand-logo-asset']) {
    const rule = ruleById(id)
    assert.ok(rule, `${id} is not in the registry`)
    assert.equal(rule.type, 'source')
    assert.equal(rule.meta.category, 'required')
    assert.equal(rule.meta.default, 'error')
    assert.equal(required.rules[id], 'error')
    assert.equal(recommended.rules[id], 'error')
  }
})

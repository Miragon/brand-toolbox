// What `bpmn-lint` and `dmn-lint` share, run through `validate()`: which config a model
// gets, and that nothing about a model goes unreported.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ConfigError } from '../../src/index.mjs'
import { DECISION, MODEL, ZEEBE_TASK, bpmn, dmn, lint, messages, rc } from '../support/models.mjs'

test('a clean model and a deck without models pass', async () => {
  assert.equal((await lint('bpmn-lint', { [MODEL]: bpmn() })).status, 'pass')
  assert.equal((await lint('bpmn-lint', { [MODEL]: bpmn({ zeebe: true }) })).status, 'pass')
  assert.equal((await lint('bpmn-lint', {})).status, 'pass')
  assert.equal((await lint('dmn-lint', { [DECISION]: dmn('Discount') })).status, 'pass')
})

test('a model that is not valid XML is an error', async () => {
  assert.match(messages(await lint('bpmn-lint', { [MODEL]: '<bpmn:definitions' }))[0], /^cannot parse the model: /)
  assert.match(messages(await lint('dmn-lint', { [DECISION]: 'no xml' }))[0], /^cannot parse the model: /)
})

test('an import warning is an error', async () => {
  const dangling = bpmn().replace('targetRef="endEvent_orderShipped"', 'targetRef="endEvent_missing"')
  assert.ok(messages(await lint('bpmn-lint', { [MODEL]: dangling })).some((m) => m.includes('import warning: ')))
})

test('a warning of the linter is an error', async () => {
  const result = await lint('bpmn-lint', {
    [MODEL]: bpmn({ width: 130 }),
    '.bpmnlintrc': rc({ rules: { 'standard-size': 'warn' } }),
  })
  assert.equal(result.errors.length, 1)
  assert.equal(result.warns.length, 0)
})

test('a config that cannot be used is an error that names the file', async () => {
  const configs = {
    'broken JSON': '{',
    'not an object': '[]',
    'unknown plugin': rc({ extends: 'plugin:not-installed/recommended' }),
    'unknown rule': rc({ rules: { 'not-a-rule': 'error' } }),
    'unknown moddle extension': rc({ moddleExtensions: { acme: 'acme-moddle/acme.json' } }),
  }
  for (const [name, content] of Object.entries(configs)) {
    const result = await lint('bpmn-lint', { [MODEL]: bpmn(), '.bpmnlintrc': content })
    assert.match(messages(result)[0] ?? '', /^cannot use the lint config \.bpmnlintrc: /, name)
  }
})

test('models in node_modules and build output are not linted', async () => {
  const broken = '<broken'
  const result = await lint('bpmn-lint', { 'deck/dist/order.bpmn': broken, 'deck/node_modules/pkg/order.bpmn': broken })
  assert.equal(result.status, 'pass')
})

test('the nearest rc file applies, alone', async () => {
  const off = rc({ rules: { 'standard-size': 'off' } })
  const on = rc({ rules: { 'standard-size': 'error' } })
  const wide = { [MODEL]: bpmn({ width: 130 }) }
  assert.equal((await lint('bpmn-lint', { ...wide, '.bpmnlintrc': off })).status, 'pass')
  assert.equal((await lint('bpmn-lint', { ...wide, '.bpmnlintrc': off, 'deck/chapter/01-intro/.bpmnlintrc': on })).status, 'error')
  assert.equal((await lint('bpmn-lint', { ...wide, '.bpmnlintrc': on, 'deck/chapter/01-intro/.bpmnlintrc': off })).status, 'pass')
  assert.equal((await lint('dmn-lint', { [DECISION]: dmn(), '.dmnlintrc': rc({ rules: { 'label-required': 'off' } }) })).status, 'pass')
})

test('the search for an rc file ends at the Git root', async () => {
  const off = rc({ rules: { 'standard-size': 'off' } })
  const files = { '.bpmnlintrc': off, [MODEL]: bpmn({ width: 130 }) }
  assert.equal((await lint('bpmn-lint', { ...files, '.git/HEAD': '' })).status, 'pass')
  assert.equal((await lint('bpmn-lint', { ...files, 'deck/.git/HEAD': '' })).status, 'error')
})

test("a deck's own plugin and moddle extension resolve from the deck and the rc file", async () => {
  const plugin = 'node_modules/bpmnlint-plugin-acme'
  const result = await lint('bpmn-lint', {
    [MODEL]: bpmn(),
    [`${plugin}/package.json`]: rc({ name: 'bpmnlint-plugin-acme', version: '1.0.0', main: 'index.js' }),
    [`${plugin}/index.js`]: "module.exports = { configs: { all: { rules: { 'no-ship': 'error' } } }, rules: { 'no-ship': './no-ship' } }",
    [`${plugin}/no-ship.js`]:
      "module.exports = () => ({ check: (node, reporter) => { if (/Ship/.test(node.name)) reporter.report(node.id, 'no shipping') } })",
    'acme.json': rc({ name: 'Acme', prefix: 'acme', uri: 'http://acme.example', types: [] }),
    '.bpmnlintrc': rc({ extends: 'plugin:acme/all', moddleExtensions: { acme: './acme.json' } }),
  })
  assert.deepEqual(messages(result), ['serviceTask_shipOrder: no shipping (acme/no-ship)'])
})

test('a Zeebe model takes .bpmnlintrc.zeebe.json, any other model .bpmnlintrc', async () => {
  const files = {
    '.bpmnlintrc': rc({ rules: { 'standard-size': 'error' } }),
    '.bpmnlintrc.zeebe.json': rc({ rules: {}, moddleExtensions: { zeebe: 'zeebe-bpmn-moddle/resources/zeebe.json' } }),
    [MODEL]: bpmn({ width: 130, zeebe: true, taskBody: ZEEBE_TASK }),
    'deck/chapter/02-plain/resources/plain.bpmn': bpmn({ width: 130 }),
  }
  const result = await lint('bpmn-lint', files)
  assert.deepEqual(result.errors.map((v) => v.file), ['deck/chapter/02-plain/resources/plain.bpmn'])

  delete files['.bpmnlintrc.zeebe.json']
  assert.equal((await lint('bpmn-lint', files)).errors.length, 2)
})

test('neither rule can be switched off', async () => {
  for (const rule of ['bpmn-lint', 'dmn-lint']) {
    for (const config of [{ rules: { [rule]: 'off' } }, { overrides: [{ files: ['deck/**'], rules: { [rule]: 'warn' } }] }]) {
      await assert.rejects(lint(rule, {}, config), (e) => e instanceof ConfigError && /REQUIRED/.test(e.message))
    }
  }
})

test('an exception covers its file only and stays in the report', async () => {
  const other = 'deck/chapter/02-other/resources/other.bpmn'
  const result = await lint(
    'bpmn-lint',
    { [MODEL]: bpmn({ width: 130 }), [other]: bpmn({ width: 130 }) },
    { exceptions: [{ rule: 'bpmn-lint', files: [MODEL], reason: 'shown as an example of a bad model' }] },
  )
  assert.deepEqual(result.errors.map((v) => v.file), [other])
  assert.deepEqual(result.suppressed.map(({ v, ex }) => [v.file, ex.reason]), [[MODEL, 'shown as an example of a bad model']])
})

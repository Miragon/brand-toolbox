// `bpmn-lint` and `dmn-lint`, run through `validate()` on decks written to a temp
// folder: which config a model gets, and that nothing about a model goes unreported.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'

import { ConfigError, validate } from '../src/index.mjs'

const MODEL = 'deck/chapter/01-intro/resources/order.bpmn'
const DECISION = 'deck/chapter/01-intro/resources/discount.dmn'

const ZEEBE_TASK = '<bpmn:extensionElements><zeebe:taskDefinition type="shipOrder" /></bpmn:extensionElements>'

/** A process that passes Miragon's strict rules, unless its task is drawn in another size. */
function bpmn({ width = 100, zeebe = false, taskBody = '' } = {}) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI"${zeebe ? ' xmlns:zeebe="http://camunda.org/schema/zeebe/1.0"' : ''} id="Definitions_order" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="order" isExecutable="false">
    <bpmn:startEvent id="startEvent_orderReceived" name="Order received"><bpmn:outgoing>flow_orderReceivedToShipOrder</bpmn:outgoing></bpmn:startEvent>
    <bpmn:serviceTask id="serviceTask_shipOrder" name="Ship order">${taskBody}<bpmn:incoming>flow_orderReceivedToShipOrder</bpmn:incoming><bpmn:outgoing>flow_shipOrderToOrderShipped</bpmn:outgoing></bpmn:serviceTask>
    <bpmn:endEvent id="endEvent_orderShipped" name="Order shipped"><bpmn:incoming>flow_shipOrderToOrderShipped</bpmn:incoming></bpmn:endEvent>
    <bpmn:sequenceFlow id="flow_orderReceivedToShipOrder" sourceRef="startEvent_orderReceived" targetRef="serviceTask_shipOrder" />
    <bpmn:sequenceFlow id="flow_shipOrderToOrderShipped" sourceRef="serviceTask_shipOrder" targetRef="endEvent_orderShipped" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="order">
      <bpmndi:BPMNShape id="startEvent_orderReceived_di" bpmnElement="startEvent_orderReceived"><dc:Bounds x="80" y="102" width="36" height="36" /></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="serviceTask_shipOrder_di" bpmnElement="serviceTask_shipOrder"><dc:Bounds x="176" y="80" width="${width}" height="80" /></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="endEvent_orderShipped_di" bpmnElement="endEvent_orderShipped"><dc:Bounds x="${236 + width}" y="102" width="36" height="36" /></bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="flow_orderReceivedToShipOrder_di" bpmnElement="flow_orderReceivedToShipOrder"><di:waypoint x="116" y="120" /><di:waypoint x="176" y="120" /></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="flow_shipOrderToOrderShipped_di" bpmnElement="flow_shipOrderToOrderShipped"><di:waypoint x="${176 + width}" y="120" /><di:waypoint x="${236 + width}" y="120" /></bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>
`
}

const dmn = (name) => `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="https://www.omg.org/spec/DMN/20191111/MODEL/" id="definitions_discount" name="Discount" namespace="http://camunda.org/schema/1.0/dmn">
  <decision id="decision_discount"${name ? ` name="${name}"` : ''} />
</definitions>
`

const rc = (config) => JSON.stringify(config)

/** Validate a deck made of `files` (path → content) and return one rule's result. */
async function lint(ruleId, files, config) {
  const root = mkdtempSync(join(tmpdir(), 'validator-models-'))
  const previousRoot = process.env.SLIDEV_VALIDATOR_ROOT
  process.env.SLIDEV_VALIDATOR_ROOT = root
  try {
    const all = { 'deck/slides.md': '# Deck\n', ...files }
    if (config) all['slidev-validator.config.mjs'] = `export default ${JSON.stringify({ extends: ['@miragon/slidev-validator/recommended'], ...config })}`
    for (const [path, content] of Object.entries(all)) {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), content)
    }
    const { results } = await validate()
    return results.find((r) => r.rule.id === ruleId)
  } finally {
    if (previousRoot === undefined) delete process.env.SLIDEV_VALIDATOR_ROOT
    else process.env.SLIDEV_VALIDATOR_ROOT = previousRoot
    rmSync(root, { recursive: true, force: true })
  }
}

const messages = (result) => result.errors.map((v) => v.message)

// --- The shipped config -------------------------------------------------------

test('a clean model and a deck without models pass', async () => {
  assert.equal((await lint('bpmn-lint', { [MODEL]: bpmn() })).status, 'pass')
  assert.equal((await lint('bpmn-lint', { [MODEL]: bpmn({ zeebe: true }) })).status, 'pass')
  assert.equal((await lint('bpmn-lint', {})).status, 'pass')
  assert.equal((await lint('dmn-lint', { [DECISION]: dmn('Discount') })).status, 'pass')
})

test('a task in another size than 100x80 is an error in the model file', async () => {
  const result = await lint('bpmn-lint', { [MODEL]: bpmn({ width: 130 }) })
  assert.equal(result.status, 'error')
  assert.deepEqual(result.errors, [
    { file: MODEL, message: 'serviceTask_shipOrder: Element has a non-standard size; expected 100x80 (standard-size)' },
  ])
})

test("Miragon's strict rules apply", async () => {
  const result = await lint('bpmn-lint', { [MODEL]: bpmn().replaceAll('serviceTask_shipOrder', 'Activity_0abc123') })
  assert.ok(messages(result).some((m) => m.includes('(@miragon/rules/')), messages(result).join('\n'))
})

test('a decision without a label is an error', async () => {
  const result = await lint('dmn-lint', { [DECISION]: dmn() })
  assert.equal(result.status, 'error')
  assert.equal(result.errors[0].file, DECISION)
  assert.match(messages(result)[0], /^decision_discount: .*\(label-required\)$/)
})

// --- Nothing goes unreported ----------------------------------------------------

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

// --- The deck's own rc file -------------------------------------------------------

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

// --- Required: an exception is the only way out ---------------------------------------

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

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MODEL, bpmn, lint, messages } from '../../support/models.mjs'

test('a clean model passes', async () => {
  assert.equal((await lint('bpmn-lint', { [MODEL]: bpmn() })).status, 'pass')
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

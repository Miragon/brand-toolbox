/**
 * Every BPMN model of the deck passes bpmnlint. The linter is async, so `validate()` runs
 * it up front (src/model-lint.mjs) and this rule reports what it found: each finding,
 * a warning included, counts as an error.
 */
export const bpmnLint = {
  id: 'bpmn-lint',
  type: 'source',
  title: 'BPMN models pass bpmnlint (warnings included)',
  message: 'BPMN models must pass bpmnlint without a finding',
  meta: { category: 'required', default: 'error' },
  check({ bpmnFindings = [] } = {}) {
    return bpmnFindings
  },
}

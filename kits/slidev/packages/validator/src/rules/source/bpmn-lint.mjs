import { SourceRule } from '../source-rule.mjs'

/**
 * Every BPMN model of the deck passes bpmnlint. The linter is async, so `DeckSources` runs
 * it up front (src/model-lint/) and this rule reports what it found: each finding,
 * a warning included, counts as an error.
 */
export class BpmnLint extends SourceRule {
  constructor() {
    super({
      id: 'bpmn-lint',
      title: 'BPMN models pass bpmnlint (warnings included)',
      message: 'BPMN models must pass bpmnlint without a finding',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ bpmnFindings }) {
    return bpmnFindings
  }
}

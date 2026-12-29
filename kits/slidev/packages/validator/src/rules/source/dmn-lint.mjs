import { SourceRule } from '../source-rule.mjs'

/**
 * Every DMN model of the deck passes dmnlint. The linter is async, so `DeckSources` runs
 * it up front (src/model-lint/) and this rule reports what it found: each finding,
 * a warning included, counts as an error.
 */
export class DmnLint extends SourceRule {
  constructor() {
    super({
      id: 'dmn-lint',
      title: 'DMN models pass dmnlint (warnings included)',
      message: 'DMN models must pass dmnlint without a finding',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ dmnFindings }) {
    return dmnFindings
  }
}

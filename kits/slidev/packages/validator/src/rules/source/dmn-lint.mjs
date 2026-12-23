/**
 * Every DMN model of the deck passes dmnlint. The linter is async, so `validate()` runs
 * it up front (src/model-lint.mjs) and this rule reports what it found: each finding,
 * a warning included, counts as an error.
 */
export const dmnLint = {
  id: 'dmn-lint',
  type: 'source',
  title: 'DMN models pass dmnlint (warnings included)',
  message: 'DMN models must pass dmnlint without a finding',
  meta: { category: 'required', default: 'error' },
  check({ dmnFindings = [] } = {}) {
    return dmnFindings
  },
}

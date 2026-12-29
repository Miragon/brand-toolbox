import { RuleResult } from './rule-result.mjs'

/**
 * Run the rules and classify every violation against the resolved config, so severity,
 * overrides, and exceptions behave identically for every rule. A rule that is off runs
 * only when an exception refers to it.
 * @param {import('./rules/rule.mjs').Rule[]} rules
 * @param {import('./config/validator-config.mjs').ValidatorConfig} config
 * @param {object} run
 * @param {import('./deck-sources.mjs').DeckSources} run.sources
 * @param {object[]} [run.measured]  one entry per slide; missing when nothing was rendered
 */
export function runRules(rules, config, run) {
  return rules.map((rule) => {
    const skipReason = rule.skipReason(run)
    if (skipReason) return RuleResult.skipped(rule, skipReason)
    if (!config.needs(rule.id)) return RuleResult.off(rule)
    return RuleResult.classify(config, rule, rule.outcome(run))
  })
}

/** Roll results up into totals + a pass/fail verdict. */
export function summarize(results) {
  const total = (kind) => results.reduce((sum, result) => sum + result[kind].length, 0)
  return {
    errorCount: total('errors'),
    warnCount: total('warns'),
    suppressedCount: total('suppressed'),
    expiredCount: total('expired'),
    failed: results.some((result) => result.status === 'error'),
  }
}

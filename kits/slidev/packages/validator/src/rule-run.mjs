import { RuleResult } from './rule-result.mjs'

/** The results of the rules on one deck, and what they add up to. */
export class RuleRun {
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
  static of(rules, config, run) {
    return new RuleRun(
      rules.map((rule) => {
        const skipReason = rule.skipReason(run)
        if (skipReason) return RuleResult.skipped(rule, skipReason)
        if (!config.needs(rule.id)) return RuleResult.off(rule)
        return RuleResult.classify(config, rule, rule.outcome(run))
      }),
    )
  }

  constructor(results) {
    this.results = results
  }

  /** The totals and the pass/fail verdict. */
  get summary() {
    return {
      errorCount: this.#total('errors'),
      warnCount: this.#total('warns'),
      suppressedCount: this.#total('suppressed'),
      expiredCount: this.#total('expired'),
      failed: this.results.some((result) => result.status === 'error'),
    }
  }

  #total(kind) {
    return this.results.reduce((sum, result) => sum + result[kind].length, 0)
  }
}

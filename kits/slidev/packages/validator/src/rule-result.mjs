/**
 * What one rule came to in a run.
 *   status: 'pass' | 'warn' | 'error' | 'off' | 'skipped'
 *   suppressed: violations silenced by an `off` severity or a live exception
 *   expired:    violations whose covering exception has lapsed (these fail)
 */
export class RuleResult {
  errors = []
  warns = []
  suppressed = []
  expired = []

  static off(rule) {
    return new RuleResult(rule, 'off')
  }

  /** The rule did not apply to this run. Reported apart from "ran and passed". */
  static skipped(rule, reason) {
    return new RuleResult(rule, 'skipped', reason)
  }

  /**
   * Sort a rule's outcome by the config's severities and exceptions. An outcome is an
   * array of violations ([] = pass) or `{ skipped: reason }`.
   */
  static classify(config, rule, outcome) {
    if (outcome?.skipped) return RuleResult.skipped(rule, outcome.skipped)
    const result = new RuleResult(rule, 'pass')
    for (const violation of Array.isArray(outcome) ? outcome : []) result.#add(violation, config)
    result.status = result.#verdict(config.isActive(rule.id))
    return result
  }

  constructor(rule, status, reason) {
    this.rule = rule
    this.status = status
    this.reason = reason
  }

  #add(v, config) {
    const ex = config.exceptionFor(this.rule.id, v.file)
    if (ex) {
      ;(ex.expired ? this.expired : this.suppressed).push({ v, ex })
      return
    }
    const severity = config.severityFor(this.rule.id, v.file)
    if (severity === 'off') this.suppressed.push({ v, ex: null })
    else if (severity === 'warn') this.warns.push(v)
    else this.errors.push(v)
  }

  #verdict(active) {
    if (this.errors.length || this.expired.length) return 'error'
    if (this.warns.length) return 'warn'
    return active || this.suppressed.length ? 'pass' : 'off'
  }
}

import { allRules } from '../rules/index.mjs'
import { ConfigError } from './config-error.mjs'

/** A deck's resolved config: which severity and which exception applies to a rule in a file. */
export class ValidatorConfig {
  /**
   * @param {object} config
   * @param {string | null} config.configPath  null when the deck has no config file
   * @param {string[]} config.presetNames
   * @param {Record<string, 'off' | 'warn' | 'error'>} config.base  severities of the presets and the `rules` block
   * @param {import('./override.mjs').Override[]} config.overrides  in order, the last match wins
   * @param {import('./rule-exception.mjs').RuleException[]} config.exceptions
   * @param {object} config.raw  what the config file exports
   */
  constructor({ configPath, presetNames, base, overrides, exceptions, raw }) {
    this.configPath = configPath
    this.presetNames = presetNames
    this.base = base
    this.overrides = overrides
    this.exceptions = exceptions
    this.raw = raw
    this.#refuseLoweredRequiredRules()
  }

  // `severityFor` and `exceptionFor` are public API that callers may destructure, hence bound.

  /** Effective severity of a rule for a given repo-relative file. */
  severityFor = (ruleId, relFile) => {
    const override = relFile && this.overrides.findLast((candidate) => candidate.appliesTo(ruleId, relFile))
    return override ? override.rules[ruleId] : (this.base[ruleId] ?? 'off')
  }

  /** The matching exception for a (rule, file), or null. */
  exceptionFor = (ruleId, relFile) => this.exceptions.find((exception) => exception.covers(ruleId, relFile)) ?? null

  /** Is a rule active anywhere (base severity or any override lifts it above 'off')? */
  isActive(ruleId) {
    return [this.base, ...this.overrides.map((override) => override.rules)].some((rules) => (rules[ruleId] || 'off') !== 'off')
  }

  /** Must the rule run? Also when it is off but has an exception, so the report shows what that waives. */
  needs(ruleId) {
    return this.isActive(ruleId) || this.exceptions.some((exception) => exception.rule === ruleId)
  }

  /** The sanctioned way around a required rule is an exception, which the report always lists. */
  #refuseLoweredRequiredRules() {
    for (const { id } of allRules.filter((rule) => rule.meta.category === 'required')) {
      if (this.base[id] !== undefined && this.base[id] !== 'error') {
        throw new ConfigError(`Rule "${id}" is REQUIRED and cannot be set to "${this.base[id]}". To suppress it deliberately, add an { rule: "${id}", reason: … } entry to "exceptions" (which is reported in CI) instead of lowering its severity.`)
      }
      const lowering = this.overrides.find((override) => override.sets(id) && override.rules[id] !== 'error')
      if (lowering) {
        throw new ConfigError(`Rule "${id}" is REQUIRED and cannot be lowered to "${lowering.rules[id]}" in an override. Use an "exceptions" entry (reported in CI) instead.`)
      }
    }
  }
}

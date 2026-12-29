/**
 * Programmatic entry point for the Miragon Slidev validator.
 *
 * `validate()` resolves the deck's config, measures the rendered slides (optionally),
 * runs the rules, classifies every violation by severity/override/exception,
 * and returns { results, summary, meta } ready for report.mjs. The CLI
 * (src/cli/) is a thin wrapper over this.
 */

import { Validation } from './validation.mjs'

export { loadConfig, ConfigError } from './config.mjs'
export { allRules, sourceRules, renderedRules, ruleById, knownRuleIds, ruleCatalog } from './rules/index.mjs'
export { formatText, toJson } from './report.mjs'
export { selfInfo, resolvedToolkitVersion, compat } from './versions.mjs'

/**
 * Run the validator against the deck in the current working directory.
 * opts: { rendered?: boolean, pages?: string, port?: number, configPath?: string, log?: fn }
 */
export async function validate(opts = {}) {
  return new Validation(opts).run()
}

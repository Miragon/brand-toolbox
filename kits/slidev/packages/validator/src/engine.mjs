/**
 * The engine: run rules and classify every violation against the resolved config.
 *
 * It is deliberately framework-agnostic. Source rules produce their violations by
 * reading files; rendered rules interpret a per-slide DOM measurement supplied by
 * the runner. Both end in a RuleResult, so severity, overrides, and exceptions
 * behave identically for either kind.
 */

import { RuleResult } from './rule-result.mjs'

/**
 * Run the source rules that are active (or referenced by an exception) and classify
 * them. `context` carries the pre-resolved file lists (`sourceFiles`,
 * `excalidrawFiles`) and the model lint results (`bpmnFindings`, `dmnFindings`), so
 * the async work (Slidev's loader, bpmnlint, dmnlint) happens ONCE up front and each
 * rule's sync `check()` just consumes the resolved set.
 */
export function runSourceRules(rules, config, context = {}) {
  return rules.map((rule) => {
    if (!config.needs(rule.id)) return RuleResult.off(rule)
    let outcome
    try {
      outcome = rule.check(context)
    } catch (err) {
      outcome = [{ file: undefined, message: `rule threw: ${err.message}` }]
    }
    return RuleResult.classify(config, rule, outcome)
  })
}

/**
 * Classify rendered rules from measured slides. `measured` is
 * [{ slide, file, metrics }]. A null `measured` means rendered checks did not run
 * (no --rendered): every rendered rule is reported as skipped/not-applicable.
 */
export function runRenderedRules(rules, config, measured) {
  return rules.map((rule) => {
    if (measured === null) return RuleResult.skipped(rule, 'rendered checks not run (pass --rendered)')
    if (!config.needs(rule.id)) return RuleResult.off(rule)
    // A rendered rule consumes the generic DOM metrics (default) or a dedicated
    // measurement it names (`safeArea`, `windowLayouts`).
    const pick = rule.consumes ? (m) => m[rule.consumes] : (m) => m.metrics
    const violations = []
    for (const m of measured) {
      const data = pick(m)
      if (!data) continue
      for (const v of rule.evaluate(data, { slide: m.slide, file: m.file })) violations.push(v)
    }
    return RuleResult.classify(config, rule, violations)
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

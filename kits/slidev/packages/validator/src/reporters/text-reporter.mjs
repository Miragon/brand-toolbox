import { Reporter } from './reporter.mjs'

const GLYPH = { pass: '✓', warn: '!', error: '✗', off: '·', skipped: '–' }

/**
 * The human report (default).
 *
 * It deliberately separates three states: rules that RAN (pass/warn/error), rules
 * DELIBERATELY DISABLED (off or a live exception, with where + why), and rules NOT
 * RUN (skipped / not applicable). The header always records the validator version,
 * the resolved toolkit version, and the config, so a report is self-describing and a
 * CI log shows exactly what was enforced.
 */
export class TextReporter extends Reporter {
  render({ results, summary, meta }) {
    return [
      ...this.#header(meta),
      '',
      ...results.flatMap((result) => this.#rule(result)),
      ...this.#section('Disabled rules (off — will not fail the build):', this.#disabled(results)),
      ...this.#section('Suppressed violations (exceptions / scoped off — reported, not failing):', this.#suppressed(results)),
      ...this.#section('Not run (not applicable):', this.#skipped(results)),
      '',
      this.#verdict(summary),
    ].join('\n')
  }

  #header(meta) {
    const lines = ['Miragon Slidev validator']
    if (meta.deckTitle) lines.push(`  deck "${meta.deckTitle}"`)
    lines.push(`  validator ${meta.validatorVersion}   toolkit ${meta.toolkitVersion ?? 'unresolved'}   mode ${meta.rendered ? 'source + rendered' : 'source'}`)
    lines.push(`  config ${meta.configPath ?? '(defaults: extends recommended)'}`)
    if (meta.presetNames?.length) lines.push(`  extends ${meta.presetNames.join(', ')}`)
    if (meta.compat && !meta.compat.ok) lines.push(`  ! toolkit ${meta.compat.installed} is outside the supported range ${meta.compat.range}`)
    return lines
  }

  #rule({ rule, status, errors, expired, warns }) {
    const tag = rule.meta.category === 'required' ? ' [required]' : ''
    return [
      `${GLYPH[status] ?? '?'} ${rule.id}${tag} — ${rule.title}`,
      ...errors.map((v) => `    error  ${this.locate(v)}`),
      ...expired.map(({ v, ex }) => `    error  ${this.locate(v)}  (exception expired ${ex.expires})`),
      ...warns.map((v) => `    warn   ${this.locate(v)}`),
    ]
  }

  #section(title, lines) {
    return lines.length ? ['', title, ...lines] : []
  }

  #disabled(results) {
    return results.filter((result) => result.status === 'off').map(({ rule }) => `  · ${rule.id}`)
  }

  #suppressed(results) {
    return results.flatMap(({ rule, suppressed }) => suppressed.map(({ v, ex }) => `  · ${rule.id}: ${this.locate(v)}  — ${this.#reasonOf(ex)}`))
  }

  #reasonOf(exception) {
    if (!exception) return 'scoped off'
    const { reason, ticket, expires } = exception
    return `${reason}${ticket ? ` [${ticket}]` : ''}${expires ? ` (expires ${expires})` : ''}`
  }

  #skipped(results) {
    return results.filter((result) => result.status === 'skipped').map(({ rule, reason }) => `  – ${rule.id}: ${reason}`)
  }

  #verdict({ failed, errorCount, warnCount, suppressedCount, expiredCount }) {
    return `${failed ? 'FAILED' : 'passed'}: ${errorCount} error(s), ${warnCount} warning(s), ${suppressedCount} suppressed, ${expiredCount} expired exception(s).`
  }
}

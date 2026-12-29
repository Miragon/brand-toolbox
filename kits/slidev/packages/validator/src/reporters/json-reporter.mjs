import { locate } from './locate.mjs'

/** The machine-readable report for CI (`--format json`). */
export class JsonReporter {
  render(report) {
    return JSON.stringify(this.toObject(report), null, 2)
  }

  toObject({ results, summary, meta }) {
    return { meta, summary, rules: results.map((result) => this.#rule(result)) }
  }

  #rule({ rule, status, reason, errors, warns, expired, suppressed }) {
    return {
      id: rule.id,
      title: rule.title,
      type: rule.type,
      category: rule.meta.category,
      status,
      reason,
      errors: errors.map(locate),
      warns: warns.map(locate),
      expired: expired.map(({ v, ex }) => ({ where: locate(v), expires: ex.expires })),
      suppressed: suppressed.map(({ v, ex }) => ({ where: locate(v), reason: ex?.reason ?? 'scoped off', ticket: ex?.ticket, expires: ex?.expires })),
    }
  }
}

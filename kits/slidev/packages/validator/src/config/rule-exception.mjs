import { matchesAny } from '../glob.mjs'
import { assertGlobs, assertKnownRule } from './assertions.mjs'
import { ConfigError } from './config-error.mjs'

/** One `exceptions` entry: waives a rule's violations, for a reason and maybe only until a date. */
export class RuleException {
  static parse(raw, index) {
    const where = `exceptions[${index}]`
    assertKnownRule(raw.rule, `${where}.rule`)
    if (!raw.reason || typeof raw.reason !== 'string') throw new ConfigError(`${where} for "${raw.rule}" needs a non-empty "reason".`)
    if (raw.files !== undefined) assertGlobs(raw.files, where)
    if (raw.expires !== undefined && Number.isNaN(Date.parse(raw.expires))) {
      throw new ConfigError(`${where}.expires "${raw.expires}" is not a valid date (use YYYY-MM-DD).`)
    }
    return new RuleException(raw)
  }

  constructor({ rule, files, reason, ticket, expires }) {
    this.rule = rule
    this.globs = files ?? null
    this.reason = reason
    this.ticket = ticket
    this.expires = expires
    this.expired = expires !== undefined && Date.parse(expires) < Date.now()
  }

  /** Does it waive this rule for this repo-relative file? Without globs it covers the whole deck. */
  covers(ruleId, relFile) {
    if (this.rule !== ruleId) return false
    return this.globs === null || Boolean(relFile && matchesAny(relFile, this.globs))
  }
}

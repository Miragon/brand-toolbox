import { FileSelector } from '../file-selector.mjs'
import { ConfigError } from './config-error.mjs'
import { ConfigPlace } from './config-place.mjs'

/** One `exceptions` entry: waives a rule's violations, for a reason and maybe only until a date. */
export class RuleException {
  #files

  static parse(raw, index) {
    const where = `exceptions[${index}]`
    new ConfigPlace(`${where}.rule`).ruleId(raw.rule)
    if (!raw.reason || typeof raw.reason !== 'string') throw new ConfigError(`${where} for "${raw.rule}" needs a non-empty "reason".`)
    if (raw.files !== undefined) new ConfigPlace(where).globs(raw.files)
    if (raw.expires !== undefined && Number.isNaN(Date.parse(raw.expires))) {
      throw new ConfigError(`${where}.expires "${raw.expires}" is not a valid date (use YYYY-MM-DD).`)
    }
    return new RuleException(raw)
  }

  constructor({ rule, files, reason, ticket, expires }) {
    this.rule = rule
    this.globs = files ?? null
    this.#files = files && new FileSelector(files)
    this.reason = reason
    this.ticket = ticket
    this.expires = expires
    this.expired = expires !== undefined && Date.parse(expires) < Date.now()
  }

  /** Does it waive this rule for this repo-relative file? Without globs it covers the whole deck. */
  covers(ruleId, relFile) {
    if (this.rule !== ruleId) return false
    return !this.#files || Boolean(relFile && this.#files.matches(relFile))
  }
}

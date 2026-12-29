import { FileSelector } from '../file-selector.mjs'
import { ConfigPlace } from './config-place.mjs'

/** One `overrides` entry: other severities for the files its globs match. */
export class Override {
  #files

  static parse({ files, rules = {} }, index) {
    const where = `overrides[${index}]`
    new ConfigPlace(where).globs(files)
    for (const [id, severity] of Object.entries(rules ?? {})) {
      new ConfigPlace(`${where}.rules`).ruleId(id)
      new ConfigPlace(`${where}.rules["${id}"]`).severity(severity)
    }
    return new Override(files, rules ?? {})
  }

  constructor(globs, rules) {
    this.globs = globs
    this.#files = new FileSelector(globs)
    this.rules = rules
  }

  sets(ruleId) {
    return this.rules[ruleId] !== undefined
  }

  /** Does it set the rule's severity for this repo-relative file? */
  appliesTo(ruleId, relFile) {
    return this.sets(ruleId) && this.#files.matches(relFile)
  }
}

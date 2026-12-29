import { matchesAny } from '../glob.mjs'
import { assertGlobs, assertKnownRule, assertSeverity } from './assertions.mjs'

/** One `overrides` entry: other severities for the files its globs match. */
export class Override {
  static parse({ files, rules = {} }, index) {
    const where = `overrides[${index}]`
    assertGlobs(files, where)
    for (const [id, severity] of Object.entries(rules ?? {})) {
      assertKnownRule(id, `${where}.rules`)
      assertSeverity(severity, `${where}.rules["${id}"]`)
    }
    return new Override(files, rules ?? {})
  }

  constructor(globs, rules) {
    this.globs = globs
    this.rules = rules
  }

  sets(ruleId) {
    return this.rules[ruleId] !== undefined
  }

  /** Does it set the rule's severity for this repo-relative file? */
  appliesTo(ruleId, relFile) {
    return this.sets(ruleId) && matchesAny(relFile, this.globs)
  }
}

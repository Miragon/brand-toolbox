import { DeckSources } from '../deck-sources.mjs'
import { Rule } from './rule.mjs'

/** A static check over the deck's files, no browser. Subclasses implement `findViolations(sources)`. */
export class SourceRule extends Rule {
  constructor(metadata) {
    super({ ...metadata, type: 'source' })
  }

  /**
   * @param {DeckSources | ConstructorParameters<typeof DeckSources>[0]} sources
   * @returns {object[] | { skipped: string }} the violations, or why the rule does not apply to the deck
   */
  check(sources) {
    return this.findViolations(sources instanceof DeckSources ? sources : new DeckSources(sources))
  }

  /** A rule that throws fails the deck with what it threw, and the other rules still run. */
  outcome({ sources }) {
    try {
      return this.check(sources)
    } catch (err) {
      return [{ file: undefined, message: `rule threw: ${err.message}` }]
    }
  }

  findViolations() {
    throw new Error(`${this.id} must implement findViolations(sources)`)
  }
}

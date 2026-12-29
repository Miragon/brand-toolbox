/**
 * One guardrail. Its `id` is the public API that config files reference.
 * `meta.category` says whether a deck may lower it ('recommended') or not
 * ('required'), `meta.default` is its severity in the recommended preset.
 *
 * SourceRule and RenderedRule say what a rule judges. The engine runs both the same way,
 * on a run `{ sources, measured }`.
 */
export class Rule {
  constructor({ id, type, title, message, meta }) {
    if (new.target === Rule) throw new Error('Rule is abstract; extend SourceRule or RenderedRule')
    this.id = id
    this.type = type
    this.title = title
    this.message = message
    this.meta = meta
  }

  /** Why the rule cannot judge this run, or null. */
  skipReason() {
    return null
  }

  /** The rule's violations in this run ([] = pass), or `{ skipped: reason }` when it does not apply to the deck. */
  outcome() {
    throw new Error(`${this.id} must implement outcome(run)`)
  }
}

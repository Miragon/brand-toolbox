/**
 * One guardrail. Its `id` is the public API that config files reference.
 * `meta.category` says whether a deck may lower it ('recommended') or not
 * ('required'), `meta.default` is its severity in the recommended preset.
 */
export class Rule {
  constructor({ id, type, title, message, meta }) {
    this.id = id
    this.type = type
    this.title = title
    this.message = message
    this.meta = meta
  }
}

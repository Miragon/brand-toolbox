/**
 * A tiny, dependency-free glob matcher for `overrides`/`exceptions` file
 * selectors. Supports the subset a deck config needs:
 *   **  any run of characters including `/`
 *   *   any run of characters except `/`
 *   ?   a single character except `/`
 * Everything else is matched literally. Paths are compared repo-relative with
 * forward slashes. A bare directory glob like `deck/chapter/99-legacy/` also
 * matches everything beneath it, so authors can omit the trailing `**`.
 */
const LITERAL_IN_REGEXP = /[\\^$.|+()[\]{}]/g
const WILDCARDS = /\*\*\/?|\*|\?|[^*?]+/g

export class Glob {
  #pattern
  #regExp

  /** Throws on an obviously malformed pattern. */
  constructor(pattern) {
    if (typeof pattern !== 'string' || !pattern.length) throw new Error(`Invalid file glob: ${JSON.stringify(pattern)}`)
    this.#pattern = pattern
    this.#regExp = new RegExp(`^${this.#withEverythingBelow.replace(WILDCARDS, (part) => this.#toRegExp(part))}$`)
  }

  matches(relPath) {
    return this.#regExp.test(relPath)
  }

  /** The literal path in front, i.e. everything before the first wildcard. */
  get root() {
    const segments = this.#pattern.split('/')
    const wildcard = segments.findIndex((segment) => /[*?]/.test(segment))
    return (wildcard === -1 ? segments : segments.slice(0, wildcard)).join('/')
  }

  /** A trailing "/" means "this directory and everything under it". */
  get #withEverythingBelow() {
    return this.#pattern.endsWith('/') ? `${this.#pattern}**` : this.#pattern
  }

  /** `**` also consumes a following slash, so `**\/x` matches `x` at the root too. */
  #toRegExp(part) {
    if (part.startsWith('**')) return '.*'
    if (part === '*') return '[^/]*'
    if (part === '?') return '[^/]'
    return part.replace(LITERAL_IN_REGEXP, '\\$&')
  }
}

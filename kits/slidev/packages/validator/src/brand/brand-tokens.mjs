const DEFINITION = /^\s*(--miragon-[a-z0-9-]+)\s*:/gm
/** A literal, closed reference. `[^)]*` keeps `var(--x, fallback)` in scope. */
const USAGE = /var\(\s*(--miragon-[a-z0-9-]+)\s*[),]/g

/** The `--miragon-*` tokens some stylesheets define. */
export class BrandTokens {
  #names

  constructor(stylesheets) {
    this.#names = new Set(stylesheets.flatMap((css) => [...css.matchAll(DEFINITION)].map(([, name]) => name)))
  }

  has(token) {
    return this.#names.has(token)
  }

  /**
   * Every literal `var(--miragon-*)` in a source text that names no defined token, as
   * `{ token, line }`.
   *
   * A `var(--x, fallback)` with a fallback still counts as undefined: the fallback
   * hides the breakage at render time, but the token is gone and the intent is lost.
   * That is worth one line of report, not silence.
   */
  undefinedUsagesIn(text) {
    return [...text.content.matchAll(USAGE)].filter(([, token]) => !this.has(token)).map(({ 1: token, index }) => ({ token, line: text.lineAt(index) }))
  }
}

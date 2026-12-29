/**
 * A path in quotes, which may contain spaces, or a bare one. The look-behind excludes the
 * tail of a URL and of a path like `src/main/resources/`.
 */
const REFERENCE = /(?<=(["']))\/resources\/[^"'\n]+?(?=\1)|(?<![\w./:@*}-])\/resources\/[^\s"'`)\],>?#]+/g

/** Globs, `:chapter`, `<chapter>`, `${name}` and `…` stand for a path, they are none. */
const PLACEHOLDER = /[*:<{[…]|\.{3}/

/** Without a file extension it is a folder or the start of a path a script completes. */
const NAMES_A_FILE = /\.\w+$/

/** A `/resources/…` path as a slide writes it. */
export class ResourceReference {
  #written

  /** The references to files on one line. */
  static allIn(line, lineNumber) {
    return [...line.matchAll(REFERENCE)].map(([written]) => new ResourceReference(written, lineNumber)).filter((reference) => reference.namesAFile)
  }

  constructor(written, line) {
    this.#written = written.replace(/[?#].*$/, '').replace(/[.;]+$/, '')
    this.line = line
  }

  get namesAFile() {
    return NAMES_A_FILE.test(this.#written) && !PLACEHOLDER.test(this.#written)
  }

  get path() {
    try {
      return decodeURIComponent(this.#written)
    } catch {
      return this.#written
    }
  }
}

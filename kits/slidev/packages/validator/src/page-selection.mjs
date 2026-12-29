/** A page selection like "4-10", "4,5,9", or a mix "4,5,9-11". Empty or undefined means "every slide". */
export class PageSelection {
  #spec

  constructor(spec) {
    this.#spec = spec
  }

  /**
   * The selected 1-based slide numbers of a deck with `total` slides, sorted and without
   * duplicates. Throws on a malformed segment or a selection entirely outside 1..total,
   * so a typo fails loudly.
   */
  within(total) {
    const all = Array.from({ length: total }, (_, index) => index + 1)
    if (!this.#spec?.trim()) return all
    const ranges = this.#ranges()
    const pages = all.filter((page) => ranges.some(({ from, to }) => page >= from && page <= to))
    if (!pages.length) throw new Error(`Page selection "${this.#spec}" selected no slides in the deck's range 1-${total}.`)
    return pages
  }

  #ranges() {
    return this.#spec
      .split(',')
      .map((segment) => segment.trim())
      .filter(Boolean)
      .map((segment) => this.#rangeOf(segment))
  }

  #rangeOf(segment) {
    const match = segment.match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    if (!match) throw new Error(`Invalid page segment "${segment}". Use e.g. "4-10", "4,5,9", or "4,5,9-11".`)
    const ends = [Number(match[1]), Number(match[2] ?? match[1])]
    return { from: Math.min(...ends), to: Math.max(...ends) }
  }
}

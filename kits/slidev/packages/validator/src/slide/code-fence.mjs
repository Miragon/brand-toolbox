const FENCE = /^\s*(?<marker>`{3,}|~{3,})(?<info>.*)$/

/** The line that opens a fenced code block, and the only one that knows what closes it. */
export class CodeFence {
  #marker

  static openedBy(line) {
    const { marker, info } = line.match(FENCE)?.groups ?? {}
    return marker && !info.includes('`') ? new CodeFence(marker) : undefined
  }

  constructor(marker) {
    this.#marker = marker
  }

  isClosedBy(line) {
    const { marker, info } = line.match(FENCE)?.groups ?? {}
    return Boolean(marker?.startsWith(this.#marker)) && info.trim() === ''
  }
}

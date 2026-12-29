import { createHash } from 'node:crypto'

/** The text of a markdown file, whatever line endings it was written with. */
export class MarkdownText {
  #raw

  constructor(raw) {
    this.#raw = raw
  }

  get normalised() {
    return this.#lines.join('\n')
  }

  /** The same for every checkout of a file, with Windows line endings too. */
  get hash() {
    return createHash('sha1').update(this.normalised).digest('hex')
  }

  /**
   * The text with an `id:` line as the first line of each slide's frontmatter. Bottom up:
   * every insertion shifts the line numbers below it.
   */
  withIdsOf(slides) {
    const lines = this.#lines
    for (const slide of slides.toSorted((a, b) => b.start - a.start))
      lines.splice(slide.start + 1, 0, `id: ${slide.id}`)
    return lines.join(this.#raw.includes('\r\n') ? '\r\n' : '\n')
  }

  get #lines() {
    return this.#raw.split(/\r?\n/)
  }
}

import { MarkdownText } from './markdown-text.mjs'
import { SlideTitle } from './slide-title.mjs'

/**
 * Assigns the ids of one load pass. `startFile` is called once per markdown
 * file (from `transformRawLines`), `next` once per slide of that file.
 */
export class SlideIdAssigner {
  #chaptersByHash
  #chapter = 'unknown'
  #timesUsed = new Map()

  constructor(chaptersByHash) {
    this.#chaptersByHash = chaptersByHash
  }

  startFile(rawLines) {
    this.#chapter = this.#chaptersByHash.get(new MarkdownText(rawLines.join('\n')).hash) ?? 'unknown'
    this.#timesUsed = new Map()
  }

  /**
   * Which chapter file we are in. The id no longer says, so the editor's
   * grouping asks here and the preparser hands the answer to the client.
   */
  file() {
    return this.#chapter
  }

  next(content, frontmatter) {
    if (typeof frontmatter?.id === 'string' && frontmatter.id.trim())
      return frontmatter.id.trim()
    const slug = SlideTitle.of(content, frontmatter).slug
    const n = (this.#timesUsed.get(slug) ?? 0) + 1
    this.#timesUsed.set(slug, n)
    return n === 1 ? `${this.#chapter}/${slug}` : `${this.#chapter}/${slug}~${n}`
  }
}

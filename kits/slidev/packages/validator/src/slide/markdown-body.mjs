import MarkdownIt from 'markdown-it'

const markdown = new MarkdownIt({ html: true })

/** The Markdown below a slide's frontmatter. */
export class MarkdownBody {
  #content

  constructor(content) {
    this.#content = typeof content === 'string' ? content : ''
  }

  /** How many list levels open while already inside a list. */
  countNestedLists() {
    let depth = 0
    let nested = 0
    for (const { type } of markdown.parse(this.#content, {})) {
      if (/(?:bullet|ordered)_list_open/.test(type)) {
        depth++
        if (depth >= 2) nested++
      } else if (/(?:bullet|ordered)_list_close/.test(type)) {
        depth--
      }
    }
    return nested
  }
}

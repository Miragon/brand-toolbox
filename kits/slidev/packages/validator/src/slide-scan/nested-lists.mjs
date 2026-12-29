import MarkdownIt from 'markdown-it'

const md = new MarkdownIt({ html: true })

/** How many list levels open while already inside a list. */
export function countNestedLists(content) {
  if (typeof content !== 'string' || !content.trim()) return 0
  let depth = 0
  let nested = 0
  for (const t of md.parse(content, {})) {
    if (/(?:bullet|ordered)_list_open/.test(t.type)) {
      depth++
      if (depth >= 2) nested++
    } else if (/(?:bullet|ordered)_list_close/.test(t.type)) {
      depth--
    }
  }
  return nested
}

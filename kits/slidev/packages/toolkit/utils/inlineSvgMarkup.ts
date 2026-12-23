/**
 * Prepares a fetched SVG for inlining into the slide.
 *
 * Ids are document-wide once an SVG is inlined, but every Excalidraw export names the
 * mask that keeps an arrow out of its label the same way (`mask-<arrow id>`). Two
 * diagrams then share one of the masks: the line runs through the label, or the whole
 * arrow disappears. Each inlined SVG therefore gets ids of its own.
 *
 * The same export paints the cut-out of such a mask in the label's text colour, which
 * lets the line shine through faintly. Only black hides it completely.
 */
export function inlineSvgMarkup(markup: string, scope: string): string {
  const ids = new Set([...markup.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]))
  const own = (id: string) => (ids.has(id) ? `${scope}-${id}` : id)
  return markup
    .replace(/<mask\b[^>]*>[\s\S]*?<\/mask>/g, (mask) => mask.replace(/fill="(?!#fff")[^"]*"/g, 'fill="#000"'))
    .replace(/(\sid=")([^"]+)"/g, (_, head, id) => `${head}${own(id)}"`)
    .replace(/(url\(\s*["']?#)([^"')\s]+)/g, (_, head, id) => `${head}${own(id)}`)
    .replace(/(\s(?:xlink:)?href="#)([^"]+)"/g, (_, head, id) => `${head}${own(id)}"`)
}

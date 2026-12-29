/**
 * Parse a page selection like "4-10", "4,5,9", or a mix "4,5,9-11" into a sorted,
 * de-duplicated list of 1-based slide numbers, clamped to the deck's slide count.
 * An empty/undefined spec means "every slide". Throws on a malformed segment or a
 * selection entirely outside 1..total, so a typo fails loudly.
 */
export function parsePages(spec, total) {
  if (!spec || !spec.trim()) return Array.from({ length: total }, (_, i) => i + 1)
  const out = new Set()
  for (const raw of spec.split(',')) {
    const seg = raw.trim()
    if (!seg) continue
    const range = seg.match(/^(\d+)\s*-\s*(\d+)$/)
    if (range) {
      let a = Number(range[1])
      let b = Number(range[2])
      if (a > b) [a, b] = [b, a]
      for (let n = a; n <= b; n++) out.add(n)
    } else if (/^\d+$/.test(seg)) {
      out.add(Number(seg))
    } else {
      throw new Error(`Invalid page segment "${seg}". Use e.g. "4-10", "4,5,9", or "4,5,9-11".`)
    }
  }
  const pages = [...out].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b)
  if (!pages.length) throw new Error(`Page selection "${spec}" selected no slides in the deck's range 1-${total}.`)
  return pages
}

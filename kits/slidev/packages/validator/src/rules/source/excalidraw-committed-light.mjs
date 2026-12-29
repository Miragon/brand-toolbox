import { SourceRule } from '../source-rule.mjs'

/**
 * The COMMITTED .excalidraw.svg is the editable source. It must render light in
 * editor previews (IntelliJ/Finder/GitHub): NO dark-mode invert filter on the root
 * <svg>, and a baked full-canvas LIGHT background (#F9F7F7 or #FFFFFF). The
 * chapter-resources plugin (deck/vite.config.ts) strips that background at
 * serve/build time — validated by the sibling excalidraw-built-transparent rule.
 */
const LIGHT = /^#(?:f9f7f7|ffffff)$/i

export class ExcalidrawCommittedLight extends SourceRule {
  constructor() {
    super({
      id: 'excalidraw-committed-light',
      title: 'committed excalidraw diagrams are light (no dark filter, light background)',
      message: 'Committed Excalidraw diagrams must be light (no dark filter, light background)',
      meta: { category: 'recommended', default: 'error' },
    })
  }

  findViolations({ diagrams }) {
    return diagrams.flatMap((diagram) => this.#reasonsAgainst(diagram.text.content).map((reason) => diagram.violation(reason)))
  }

  #reasonsAgainst(svg) {
    const [tag] = svg.match(/<svg\b[^>]*>/) ?? ['']
    const reasons = /\bfilter=/.test(tag) ? ['dark-mode filter on <svg> (must be light)'] : []
    const size = tag.match(/\bwidth="(\d+)"[^>]*\bheight="(\d+)"/)
    if (!size) return reasons
    const background = svg.match(new RegExp(`<rect x="0" y="0" width="${size[1]}" height="${size[2]}"[^>]*\\bfill="(#[0-9a-fA-F]{6})"`))?.[1]
    if (!background) reasons.push('no full-canvas background rect (needs a light <rect> so it previews light)')
    else if (!LIGHT.test(background)) reasons.push(`background ${background} is not light (must be #F9F7F7 or #FFFFFF)`)
    return reasons
  }
}

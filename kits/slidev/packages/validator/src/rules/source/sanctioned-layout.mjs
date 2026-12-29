import { readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { Toolkit } from '../../toolkit.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * Slidev built-in layouts allowed even though they are not theme archetypes.
 * Only `default`, which hosts full-bleed component slides (the Agenda). `none` is
 * deliberately NOT here: it renders a slide with no layout wrapper at all.
 */
const BUILTIN_LAYOUTS = ['default']

/**
 * Consistency guardrail: every slide must opt into a layout archetype, so no slide
 * silently falls back to a freehand/default rendering that drifts off the design
 * system. The allowed set is DERIVED (never hardcoded) from the installed toolkit's
 * `layouts/*.vue` AND any deck-local `deck/layouts/*.vue` (which Slidev natively
 * supports), plus the built-in `default`. `src:` import stubs are exempt.
 */
export class SanctionedLayout extends SourceRule {
  constructor() {
    super({
      id: 'sanctioned-layout',
      title: 'every slide declares a sanctioned layout',
      message: 'Every slide must declare a sanctioned layout archetype',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ deck, slideFiles }) {
    const allowed = this.#sanctionedLayouts(deck)
    const list = [...allowed].sort().join(', ')
    const problemWith = (layout) => {
      if (!layout) return `no layout: declared. Add one of: ${list}`
      return allowed.has(layout) ? null : `layout: ${layout} is not a sanctioned archetype. Use one of: ${list}`
    }
    return slideFiles.flatMap((file) =>
      file.slides
        .map(({ frontmatter, line }) => ({ line, problem: problemWith(frontmatter.layout) }))
        .filter(({ problem }) => problem)
        .map(({ line, problem }) => file.violation(problem, line)),
    )
  }

  /**
   * The theme's archetypes, one .vue file per layout, plus the custom layouts a deck
   * legitimately defines under its OWN `deck/layouts/`. Slidev natively resolves those, so
   * a deck adding an on-brand archetype there is using a real, working layout — not a
   * freehand drift.
   */
  #sanctionedLayouts(deck) {
    const own = [new Toolkit(deck).layoutsDir, join(deck.dir, 'layouts')]
      .filter((dir) => existsSync(dir))
      .flatMap((dir) => readdirSync(dir))
      .filter((name) => name.endsWith('.vue'))
      .map((name) => name.slice(0, -'.vue'.length))
    return new Set([...BUILTIN_LAYOUTS, ...own])
  }
}

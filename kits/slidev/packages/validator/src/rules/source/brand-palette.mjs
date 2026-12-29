import { StyledSource } from '../../brand/styled-source.mjs'
import { SourceFile } from '../../source-file.mjs'
import { SourceRule } from '../source-rule.mjs'
import BRAND from './brand-palette.json' with { type: 'json' }

/**
 * Every colour literal must be a Miragon palette value.
 *
 * The palette is a closed set (brand-review rule B1, a HARD fail): five brand
 * colours, two sanctioned derivations, four status colours. Anything else — a
 * Tailwind slate, a hand-picked tint, pure #000000 — is a foreign hue. Shades that
 * are NOT in the palette must be produced with `color-mix()` from a brand token,
 * never pasted as a hex, which is exactly what `styles/theme.css` does.
 *
 * The allowed values live in `brand-palette.json` next to this file, not in the
 * code, so the palette has ONE machine-readable home in the validator and cannot
 * drift between this rule and `brand-logo-asset`.
 *
 * All three ways of writing a colour count: a hex literal, an `rgb()`/`rgba()`
 * value, and a CSS colour keyword in value position (`color: black`).
 *
 * Scope (see `scan` in the JSON): the toolkit's own styles, components/layouts,
 * the mermaid theme, and the deck's committed Excalidraw diagrams. Slide markdown
 * is not scanned here because `no-raw-html` already forbids any hex reaching it.
 * The logo vectors are excluded and covered by `brand-logo-asset`.
 *
 * Comments are blanked before matching. This matters more than it sounds: the
 * repo documents the palette IN the files it governs — `theme.css` names #000000
 * to say the brand excludes it, `cover.vue` names the mesh stops to explain why
 * they are off-palette. A naive scanner reports every one of those and is turned
 * off within a day.
 */
export class BrandPalette extends SourceRule {
  constructor() {
    super({
      id: 'brand-palette',
      title: 'colours come from the Miragon palette',
      message: 'Colour literals must be Miragon palette values',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ deck }) {
    const files = deck.filesMatching(BRAND.scan.include, { except: BRAND.scan.exclude })
    if (!files.length) {
      return { skipped: 'nothing in scope (no vendored toolkit sources and no committed Excalidraw diagrams)' }
    }
    return files
      .map((path) => SourceFile.load(deck, path))
      .flatMap((file) => new StyledSource(file.text, file.relPath).offPaletteColors.map((color) => file.violation(this.#describe(color, file.text.lines[color.line - 1]), color.line)))
  }

  #describe({ value, nearest, column }, line) {
    const hint = nearest ? ` (nearest allowed: ${nearest.hex} ${nearest.name})` : ''
    return `${value} is not a Miragon palette colour${hint}. Use a brand token or derive the shade with color-mix(); the palette is src/rules/source/brand-palette.json.  →  ${this.#excerpt(line, column)}`
  }

  /** A short, readable window of the offending line (Excalidraw SVGs are one huge line). */
  #excerpt(line, column) {
    const from = Math.max(0, column - 40)
    const to = Math.min(line.length, column + 40)
    return `${from > 0 ? '…' : ''}${line.slice(from, to).trim()}${to < line.length ? '…' : ''}`
  }
}

import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { LogoSvg } from '../../brand/logo-svg.mjs'
import { SourceFile } from '../../source-file.mjs'
import { SourceRule } from '../source-rule.mjs'
import BRAND from './brand-palette.json' with { type: 'json' }

/**
 * The bundled logo vectors must stay the untouched official artwork.
 *
 * brand-review rule B5: a logo that is recoloured, reshaped, or redrawn is a hard
 * fail — and the failure mode is quiet. A single wrong digit (#00e476 instead of
 * #00e676) renders as "green" on every slide and survives review, because nobody
 * eyeballs a wordmark against a swatch. So the two properties that a hand edit
 * actually breaks are asserted mechanically:
 *
 *   1. the viewBox (proportions: a squashed or cropped mark changes it), and
 *   2. the single fill each variant carries (its colour).
 *
 * The expected values live in `brand-palette.json` next to this file — the same
 * file the `brand-palette` rule reads — so the validator keeps one machine-readable
 * brand source, not two.
 *
 * Not asserted: the path data. Comparing a full byte hash would fail on a
 * lossless re-export (formatting, id renaming) while catching nothing a human
 * would call a brand violation.
 */
export class BrandLogoAsset extends SourceRule {
  constructor() {
    super({
      id: 'brand-logo-asset',
      title: 'brand logo assets are the official vectors',
      message: 'Bundled logo SVGs must be the unaltered official vectors',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ deck }) {
    const isBundled = (asset) => existsSync(join(deck.root, asset.file))
    if (!BRAND.logo.assets.some(isBundled)) {
      // A scaffolded deck consumes the toolkit from node_modules and vendors no
      // assets. Nothing to check is NOT a pass, so report it as such.
      return { skipped: 'no bundled logo assets in this repo (the toolkit ships them from node_modules)' }
    }
    return BRAND.logo.assets.flatMap((asset) => {
      if (!isBundled(asset)) return [{ file: asset.file, message: 'missing: the toolkit must ship this official logo variant' }]
      const logo = SourceFile.load(deck, join(deck.root, asset.file))
      return new LogoSvg(logo.text, asset).problems.map(({ line, message }) => logo.violation(message, line))
    })
  }
}

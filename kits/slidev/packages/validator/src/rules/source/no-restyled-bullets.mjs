import { linesWithInlineStyle } from './inline-style.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * Bullets: the layout owns the marker; no per-slide inline list-style override.
 *
 * Like `no-inline-font`, an author can only override bullet styling through a
 * `style=` / `:style=` attribute or raw HTML (banned by `no-raw-html`), both visible
 * in the source. Pure source scan. Code samples do
 * not count: an illustrative `style="list-style: …"` in a sample is not flagged.
 */

/** Pure core (fixture-free, testable): 1-based line numbers of inline `list-style` in author content. */
export const findRestyledBullets = (source) => linesWithInlineStyle(source, 'list-style')

export class NoRestyledBullets extends SourceRule {
  constructor() {
    super({
      id: 'no-restyled-bullets',
      title: 'bullets not restyled',
      message: 'Slide content must not override bullet styling inline',
      meta: { category: 'recommended', default: 'error' },
    })
  }

  findViolations({ slideFiles }) {
    return slideFiles.flatMap((file) => findRestyledBullets(file.text).map((line) => file.quotingViolation('overrides bullet styling inline. Use plain <ul>/<li>; the layout provides the marker.', line)))
  }
}

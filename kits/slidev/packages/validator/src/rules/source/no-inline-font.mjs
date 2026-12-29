import { linesWithInlineStyle } from './inline-style.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * Layouts own typography: no inline `font-family` in author slide content.
 *
 * The only way an author can set an inline font is a `style=` / `:style=` attribute
 * on a component (the sanctioned escape hatch is spacing/layout only) or raw HTML
 * (already banned by `no-raw-html`). Both are visible in the source, so this is a
 * pure source scan. Code samples do not count: an
 * illustrative `style="font-family: …"` inside a code sample is not flagged.
 */

/** Pure core (fixture-free, testable): 1-based line numbers of inline `font-family` in author content. */
export const findInlineFonts = (source) => linesWithInlineStyle(source, 'font-family')

export class NoInlineFont extends SourceRule {
  constructor() {
    super({
      id: 'no-inline-font',
      title: 'typography not overridden',
      message: 'Slide content must not set font-family inline',
      meta: { category: 'recommended', default: 'error' },
    })
  }

  findViolations({ slideFiles }) {
    return slideFiles.flatMap((file) => findInlineFonts(file.text).map((line) => file.quotingViolation('sets font-family inline. Let the layout own typography.', line)))
  }
}

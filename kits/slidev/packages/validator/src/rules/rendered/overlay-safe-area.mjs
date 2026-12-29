import { Deck } from '../../deck.mjs'
import { SafeArea } from '../../safe-area/safe-area.mjs'
import { Toolkit } from '../../toolkit.mjs'
import { RenderedRule } from '../rendered-rule.mjs'

/**
 * Author content must clear the global template overlays (page/chapter display,
 * progress bar) — not just fit the canvas. This rule consumes the dedicated
 * safe-area measurement (`consumes: 'safeArea'`) and the toolkit-owned safe-area
 * model. The model is read from the TOOLKIT, so a deck cannot switch the protection
 * off; the only escape hatch is a per-slide, per-overlay `safeAreaExceptions`
 * frontmatter entry (a reason is required), which downgrades a collision to an
 * allowed exception — reported, never failing.
 */
export class OverlaySafeArea extends RenderedRule {
  constructor() {
    super({
      id: 'overlay-safe-area',
      consumes: 'safeArea',
      title: 'content clears the global overlays',
      message: 'Author content must clear the global template overlays (page display, progress bar)',
      meta: { category: 'required', default: 'error' },
    })
  }

  evaluate(measurement, ctx) {
    const safeArea = measurement && SafeArea.of(new Toolkit(Deck.current()))
    if (!safeArea) return []
    const violations = safeArea.violationsOn(measurement).filter(({ excepted }) => !excepted)
    return safeArea.overlays.flatMap(({ id, label }) => this.#report(label, violations.filter(({ overlayId }) => overlayId === id), ctx))
  }

  /** One violation per overlay: the worst collision, and how many more there are. */
  #report(label, violations, { file, slide }) {
    if (!violations.length) return []
    const [worst, ...others] = violations.toSorted((a, b) => b.intrusionPx - a.intrusionPx)
    const more = others.length ? ` (+${others.length} more)` : ''
    return [{ file, slide, message: `does not clear the ${label}: [${worst.code}] ${worst.content} ${worst.detail}${more} Move or shrink the element to clear the reserved zone.` }]
  }
}

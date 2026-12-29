import { RenderedRule } from '../rendered-rule.mjs'

/**
 * Sub-pixel slack: layout/scroll measurements jitter by ~1px. Real overflow
 * (an extra bullet, a too-wide card) is tens of pixels, so this never masks it.
 */
const TOLERANCE = 2

/**
 * Content must clear the bottom of the canvas by at least this many px. Fitting
 * is not enough: content jammed against the floor reads as cut off. The static
 * layouts keep a 24-32px bottom margin by design; 16px sits below that healthy
 * floor but well above the few-px gap a too-tall slide leaves.
 */
const MIN_BOTTOM_MARGIN = 16

/**
 * The slide must fit the 980x552 canvas AND clear the bottom by a healthy margin.
 * Content jammed against the floor or past the right edge reads as cut off.
 */
export class ElementOverflow extends RenderedRule {
  constructor() {
    super({
      id: 'element-overflow',
      title: 'fits the canvas with a bottom margin',
      message: 'Slide content must fit the 980x552 canvas with breathing room',
      meta: { category: 'recommended', default: 'error' },
    })
  }

  evaluate(m, ctx) {
    const byX = m.right - m.cw
    const bottomMargin = m.ch - m.contentBottom
    const issues = []
    if (bottomMargin < MIN_BOTTOM_MARGIN) {
      issues.push(
        bottomMargin < 0
          ? `content runs ${-bottomMargin}px past the bottom (reaches ${m.contentBottom}px, canvas is ${m.ch}px)`
          : `only ${bottomMargin}px clear of the bottom (content reaches ${m.contentBottom}px; needs >= ${MIN_BOTTOM_MARGIN}px)`,
      )
    }
    if (byX > TOLERANCE) issues.push(`${byX}px past the right edge (content reaches ${m.right}px, canvas is ${m.cw}px)`)
    if (!issues.length) return []
    return [{ file: ctx.file, slide: ctx.slide, message: `${issues.join(' and ')}. Reduce content (split the slide, fewer items, shrink the visual, or move detail to speaker notes).` }]
  }
}

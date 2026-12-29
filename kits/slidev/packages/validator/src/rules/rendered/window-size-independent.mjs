import { LayoutComparison } from '../../layout-comparison.mjs'
import { RenderedRule } from '../rendered-rule.mjs'

/**
 * A slide must look the same in every browser window.
 *
 * Slidev draws a slide on a fixed 980x552 canvas and scales it to the window. A
 * size in viewport units (`vw`, `vh`, `vmin`, `vmax`), a media query on the
 * window width or a script reading the window size follows the window instead,
 * so the slide changes with it: it fits in the validator's small window and its
 * title wraps onto the footer on a presentation screen. The runner measures every
 * slide's layout in slide space in a second, presentation-sized window too
 * (see `SlideMeasurer`); this rule reports a slide whose layout differs.
 */
export class WindowSizeIndependent extends RenderedRule {
  constructor() {
    super({
      id: 'window-size-independent',
      consumes: 'windowLayouts',
      title: 'looks the same in every window size',
      message: 'A slide must not change with the browser window',
      meta: { category: 'recommended', default: 'error' },
    })
  }

  evaluate(layouts, ctx) {
    if (!layouts.reference || !layouts.presentation) return []
    const { change } = new LayoutComparison(layouts.reference, layouts.presentation)
    if (!change) return []
    return [
      {
        file: ctx.file,
        slide: ctx.slide,
        message: `differs between a ${layouts.referenceWindow} and a ${layouts.presentationWindow} window: ${change}. Size slide content in px or rem: viewport units (vw, vh, vmin, vmax), window media queries and window-size scripts make the slide change, and overflow, with the window. A component you cannot change goes into an exceptions entry for this rule.`,
      },
    ]
  }
}

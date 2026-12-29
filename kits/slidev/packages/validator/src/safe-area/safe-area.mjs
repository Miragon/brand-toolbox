import { existsSync, readFileSync } from 'node:fs'
import { OverlayInstance } from './overlay-instance.mjs'

/**
 * The safe area of a slide — the pure core of the "no content collides with a
 * global template overlay" guardrail (ported from the original verify/safe-area.ts).
 *
 * The template injects global chrome onto (almost) every slide: the page/chapter
 * display bottom-left and the progress bar top. Both are `position: fixed`,
 * `pointer-events: none` overlays that paint ON TOP of slide content. The generic
 * rendered checks deliberately skip fixed elements and only enforce a uniform 16px
 * bottom band, so content can sit close to the bottom, pass, and still render
 * through the page display. This module closes that gap.
 *
 * Its overlays come from the TOOLKIT (global/safe-areas.json), never from the deck. That
 * stops a presentation from quietly switching the global protection off: a deck can add
 * per-slide exceptions, but it cannot edit this file.
 *
 * It is framework-agnostic: it takes already-measured rectangles (the caller reads
 * real getBoundingClientRect()s in the browser, converted to CANVAS pixels — origin
 * top-left of the 980x552 canvas) and returns violations.
 */
export class SafeArea {
  /** The one a toolkit defines, or null when it ships none. */
  static of(toolkit) {
    if (!existsSync(toolkit.safeAreasFile)) return null
    return new SafeArea(JSON.parse(readFileSync(toolkit.safeAreasFile, 'utf8')))
  }

  constructor({ canvas, overlays }) {
    this.canvas = canvas
    this.overlays = overlays
  }

  /**
   * How the content of one slide collides with each overlay painted there: one violation per
   * offending element (empty = clean). An overlay without a rect (hidden on this layout)
   * reserves nothing.
   */
  violationsOn({ overlays, content, exceptions = [] }) {
    const rects = new Map(overlays.map(({ id, rect }) => [id, rect]))
    return this.overlays
      .filter(({ id }) => rects.get(id))
      .map((descriptor) => new OverlayInstance({ descriptor, rect: rects.get(descriptor.id) }, { canvas: this.canvas, exceptions }))
      .flatMap((overlay) => content.map((element) => overlay.violationBy(element)).filter(Boolean))
  }
}

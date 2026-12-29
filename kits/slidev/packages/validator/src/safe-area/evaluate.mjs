import { OverlayInstance } from './overlay-instance.mjs'

/**
 * Safe-area geometry evaluator — the pure core of the "no content collides with a
 * global template overlay" guardrail (ported from the original verify/safe-area.ts).
 *
 * The template injects global chrome onto (almost) every slide: the page/chapter
 * display bottom-left and the progress bar top. Both are `position: fixed`,
 * `pointer-events: none` overlays that paint ON TOP of slide content. The generic
 * rendered checks deliberately skip fixed elements and only enforce a uniform 16px
 * bottom band, so content can sit close to the bottom, pass, and still render
 * through the page display. This module closes that gap.
 *
 * It is framework-agnostic: it takes already-measured rectangles (the caller reads
 * real getBoundingClientRect()s in the browser, converted to CANVAS pixels — origin
 * top-left of the 980x552 canvas) plus the central config, and returns violations.
 */

const CANVAS = { width: 980, height: 552 }

/**
 * Evaluate every content box against one overlay. Returns one violation per offending
 * element (empty = clean). A null overlay rect (hidden on this layout) reserves nothing.
 */
export function evaluateOverlay(overlay, content, { canvas = CANVAS, exceptions = [] } = {}) {
  if (!overlay.rect) return []
  const instance = new OverlayInstance(overlay, { canvas, exceptions })
  return content.map((element) => instance.violationBy(element)).filter(Boolean)
}

/** Evaluate every overlay on a slide and flatten the violations. */
export function evaluateSlide(overlays, content, options) {
  return overlays.flatMap((overlay) => evaluateOverlay(overlay, content, options))
}

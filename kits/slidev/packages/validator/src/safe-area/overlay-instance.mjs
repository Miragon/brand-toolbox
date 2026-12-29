import { Rect } from './rect.mjs'
import { ReservedZone } from './reserved-zone.mjs'

/** Overlaps up to this many px are measuring noise. */
const TOLERANCE = 1

/**
 * One global overlay as painted on one slide, with the zone it reserves there and the
 * slide's documented exception for it. `rect` is in canvas pixels.
 */
export class OverlayInstance {
  #descriptor
  #rect
  #canvas
  #exception
  #zone

  constructor({ descriptor, rect }, { canvas, exceptions }) {
    this.#descriptor = descriptor
    this.#rect = new Rect(rect)
    this.#canvas = canvas
    this.#exception = exceptions.find(({ overlay }) => overlay === descriptor.id)
    this.#zone = new ReservedZone(descriptor, this.#rect, canvas)
  }

  /**
   * How a content box collides with the overlay, or null. A box without a rect is a
   * `missing-geometry` violation, so incomplete measurements fail loud, not silent.
   */
  violationBy(content) {
    if (!content.rect) return this.#violation(content, { code: 'missing-geometry', px: 0, detail: 'element reported no bounding box; geometry could not be verified.' })
    const rect = new Rect(content.rect)
    if (!rect.overlaps(this.#zone, TOLERANCE)) return null
    return this.#violation(content, rect.overlaps(this.#rect, TOLERANCE) ? this.#paintedOver(rect, content) : this.#tooClose(rect))
  }

  #violation(content, { code, px, detail }) {
    const { id, label } = this.#descriptor
    return { code, overlayId: id, overlayLabel: label, content: content.label, intrusionPx: px, detail, excepted: !!this.#exception, reason: this.#exception?.reason }
  }

  /** The box shares painted area with the overlay. */
  #paintedOver(rect, { zIndex, opaque }) {
    const painted = rect.intersection(this.#rect)
    const px = Math.round(Math.min(painted.width, painted.height))
    const area = `${Math.round(painted.width)}x${Math.round(painted.height)}px`
    if (zIndex != null && zIndex > this.#descriptor.zIndex && opaque) {
      return { code: 'hidden-by-overlay', px, detail: `element paints an opaque background at z-index ${zIndex} over the overlay (z-index ${this.#descriptor.zIndex}), hiding it across ${area}.` }
    }
    return { code: 'overlap', px, detail: `element's box enters the overlay's painted area by ${area}, so the two render on top of each other.` }
  }

  /** The box stays off the overlay but inside its reserved zone. */
  #tooClose(rect) {
    const vertical = this.#verticalIntrusion(rect)
    const horizontal = this.#horizontalIntrusion(rect)
    const isViolated = (intrusion) => intrusion?.px > TOLERANCE
    const besideOverlay = rect.right <= this.#rect.left + TOLERANCE || rect.left >= this.#rect.right - TOLERANCE
    const { code, px } = isViolated(vertical) && !(isViolated(horizontal) && besideOverlay) ? vertical : (horizontal ?? this.#zoneOverlap(rect))
    return { code, px: Math.round(px), detail: this.#clearanceDetail(rect, Math.round(px)) }
  }

  /** How far the box reaches past the overlay's vertical safe line (> 0 = violating), or null without one. */
  #verticalIntrusion(rect) {
    const { anchor, margins } = this.#descriptor
    if (anchor.vertical === 'bottom') return { code: 'insufficient-bottom-margin', px: rect.bottom - (this.#rect.top - margins.top) }
    if (anchor.vertical === 'top') return { code: 'insufficient-top-margin', px: this.#rect.bottom + margins.bottom - rect.top }
    return null
  }

  #horizontalIntrusion(rect) {
    const { anchor, margins } = this.#descriptor
    if (anchor.horizontal === 'left') return { code: 'insufficient-left-margin', px: this.#rect.right + margins.right - rect.left }
    if (anchor.horizontal === 'right') return { code: 'insufficient-right-margin', px: rect.right - (this.#rect.left - margins.left) }
    return null
  }

  #zoneOverlap(rect) {
    const shared = rect.intersection(this.#zone)
    return { code: 'overlap', px: Math.min(shared.width, shared.height) }
  }

  /** A human, actionable sentence for a buffer intrusion. */
  #clearanceDetail(rect, intrusion) {
    const { anchor, margins, label } = this.#descriptor
    const overlay = this.#rect
    const clause = (required, side, actual) => `>= ${Math.round(required)}px from the ${side} (now ${Math.round(actual)}px)`
    const clauses = []
    if (anchor.vertical === 'bottom') clauses.push(clause(this.#canvas.height - overlay.top + margins.top, 'bottom', this.#canvas.height - rect.bottom))
    if (anchor.vertical === 'top') clauses.push(clause(overlay.bottom + margins.bottom, 'top', rect.top))
    if (anchor.horizontal === 'left') clauses.push(clause(overlay.right + margins.right, 'left', rect.left))
    if (anchor.horizontal === 'right') clauses.push(clause(this.#canvas.width - overlay.left + margins.left, 'right', this.#canvas.width - rect.right))
    return `element reaches ${intrusion}px into the ${label}'s reserved zone. Keep it ${clauses.join(' and ')}.`
  }
}

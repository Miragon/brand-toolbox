/** A rectangle in canvas pixels. */
export class Rect {
  constructor({ left, top, right, bottom }) {
    this.left = left
    this.top = top
    this.right = right
    this.bottom = bottom
  }

  get width() {
    return Math.max(0, this.right - this.left)
  }

  get height() {
    return Math.max(0, this.bottom - this.top)
  }

  /** The area it shares with the other (width or height 0 when they share none). */
  intersection(other) {
    return new Rect({
      left: Math.max(this.left, other.left),
      top: Math.max(this.top, other.top),
      right: Math.min(this.right, other.right),
      bottom: Math.min(this.bottom, other.bottom),
    })
  }

  /** True when the two share any area beyond `tolerance` px on each axis. */
  overlaps(other, tolerance = 0) {
    const { width, height } = this.intersection(other)
    return width > tolerance && height > tolerance
  }
}

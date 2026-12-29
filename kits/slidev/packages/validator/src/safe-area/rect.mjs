export function width(r) {
  return Math.max(0, r.right - r.left)
}
export function height(r) {
  return Math.max(0, r.bottom - r.top)
}
/** Intersection of two rectangles (width or height 0 when they share no area). */
export function intersect(a, b) {
  return {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  }
}

/** True when the two rectangles share any area beyond `tolerance` px on each axis. */
export function overlaps(a, b, tolerance = 0) {
  const i = intersect(a, b)
  return width(i) > tolerance && height(i) > tolerance
}

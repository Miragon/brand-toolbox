/**
 * Build the reserved zone for an overlay: the painted rect grown by its margins on
 * the interior sides and extended to the canvas edges it is anchored to.
 */
export function reservedZone(o, rect, canvas) {
  const { anchor: a, margins: m } = o
  return {
    left: a.horizontal === 'left' || a.horizontal === 'full' ? 0 : rect.left - m.left,
    right: a.horizontal === 'right' || a.horizontal === 'full' ? canvas.width : rect.right + m.right,
    top: a.vertical === 'top' || a.vertical === 'full' ? 0 : rect.top - m.top,
    bottom: a.vertical === 'bottom' || a.vertical === 'full' ? canvas.height : rect.bottom + m.bottom,
  }
}

import { Rect } from './rect.mjs'

/**
 * The zone an overlay reserves: its painted rect grown by its margins on
 * the interior sides and extended to the canvas edges it is anchored to.
 */
export class ReservedZone extends Rect {
  constructor({ anchor, margins }, painted, canvas) {
    const reaches = (axis, edge) => anchor[axis] === edge || anchor[axis] === 'full'
    super({
      left: reaches('horizontal', 'left') ? 0 : painted.left - margins.left,
      right: reaches('horizontal', 'right') ? canvas.width : painted.right + margins.right,
      top: reaches('vertical', 'top') ? 0 : painted.top - margins.top,
      bottom: reaches('vertical', 'bottom') ? canvas.height : painted.bottom + margins.bottom,
    })
  }
}

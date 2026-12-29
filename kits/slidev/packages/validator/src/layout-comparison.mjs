import { LaidOutElement } from './laid-out-element.mjs'

/** The layout of one slide, measured in the reference window and in a larger one. */
export class LayoutComparison {
  #reference
  #other

  constructor(reference, other) {
    this.#reference = reference.map((element) => new LaidOutElement(element))
    this.#other = other.map((element) => new LaidOutElement(element))
  }

  /** A sentence describing how the layout changed, or null when it did not. */
  get change() {
    if (this.#reference.length !== this.#other.length) return `${this.#other.length} elements instead of ${this.#reference.length} in the larger window`
    const pairs = this.#reference.map((element, index) => [element, this.#other[index]])
    const first = this.#firstChange(pairs)
    if (!first) return null
    const others = pairs.filter((pair) => pair !== first && pair[0].differsFrom(pair[1])).length
    return `${this.#describe(first)}${others ? `, and ${others} more element${others === 1 ? '' : 's'}` : ''}`
  }

  /**
   * The change to name: the first element whose font size changed, else the first
   * one that moved or resized, looking at visible elements before empty ones.
   */
  #firstChange(pairs) {
    const visible = pairs.filter(([a, b]) => a.isVisible || b.isVisible)
    const fontChanged = ([a, b]) => a.hasOtherFontThan(b)
    const boxChanged = ([a, b]) => a.hasOtherBoxThan(b)
    return visible.find(fontChanged) ?? visible.find(boxChanged) ?? pairs.find(fontChanged) ?? pairs.find(boxChanged)
  }

  #describe([a, b]) {
    const font = a.hasOtherFontThan(b) ? `font-size ${a.fontSize} → ${b.fontSize}, ` : ''
    return `${a.name} ${font}${a.size} → ${b.size} at ${a.position} → ${b.position}`
  }
}

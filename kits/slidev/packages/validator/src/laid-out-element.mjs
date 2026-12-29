/** Slack for sub-pixel rounding: a real change (a wrapped line, a bigger title) is tens of pixels. */
const MOVED_BY = 1

/** One element of a measured layout, as `measureLayout` reports it: name, x, y, width, height, font size. */
export class LaidOutElement {
  constructor([name, x, y, width, height, fontSize]) {
    this.name = name
    this.box = [x, y, width, height]
    this.fontSize = fontSize
  }

  get isVisible() {
    const [, , width, height] = this.box
    return width * height > 0
  }

  get size() {
    const [, , width, height] = this.box
    return `${Math.round(width)}x${Math.round(height)}px`
  }

  get position() {
    return this.box.slice(0, 2).join(',')
  }

  hasOtherFontThan(other) {
    return this.fontSize !== other.fontSize
  }

  hasOtherBoxThan(other) {
    return this.box.some((value, index) => Math.abs(value - other.box[index]) > MOVED_BY)
  }

  differsFrom(other) {
    return this.hasOtherFontThan(other) || this.hasOtherBoxThan(other)
  }
}

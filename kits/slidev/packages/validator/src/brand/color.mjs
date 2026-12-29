const HEX = /^#?([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/

/** An sRGB colour with an alpha channel, as a CSS literal spells it. */
export class Color {
  /**
   * Accepts #rgb, #rgba, #rrggbb and #rrggbbaa. Returns null for a length CSS never
   * defines (so `#Ebene_2`-style ids are safe).
   */
  static parseHex(literal) {
    const digits = literal.match(HEX)?.[1]
    if (!digits) return null
    const long = digits.length <= 4 ? digits.replace(/./g, '$&$&') : digits
    const [r, g, b, a = 255] = long.match(/../g).map((pair) => parseInt(pair, 16))
    return new Color({ r, g, b, a: a / 255 })
  }

  /**
   * Reads the inside of an `rgb()` / `rgba()` value, in the legacy comma form or the modern
   * space/slash form, with numbers or percentages. Returns null when a channel is not a
   * literal number (e.g. `rgb(var(--x))`): there is nothing to compare with the palette.
   */
  static parseRgb(inner) {
    const parts = inner.split(/[\s,/]+/).filter(Boolean)
    if (parts.length < 3) return null
    const [r, g, b] = parts.map((part) => Color.#channel(part, 255))
    if (![r, g, b].every((value) => value >= 0 && value <= 255)) return null
    const a = parts[3] === undefined ? 1 : Color.#channel(parts[3], 1)
    return new Color({ r, g, b, a: Number.isFinite(a) ? a : 1 })
  }

  /** A number, or a percentage of `max`; NaN for anything else. */
  static #channel(part, max) {
    if (/^[+-]?\d*\.?\d+%$/.test(part)) return (parseFloat(part) / 100) * max
    if (/^[+-]?\d*\.?\d+$/.test(part)) return parseFloat(part)
    return NaN
  }

  constructor({ r, g, b, a }) {
    this.r = r
    this.g = g
    this.b = b
    this.a = a
    Object.freeze(this)
  }

  /** The canonical lowercase `#rrggbb`, without the alpha channel. */
  get hex() {
    return `#${[this.r, this.g, this.b].map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`
  }

  get isTransparent() {
    return this.a === 0
  }

  /** Squared distance in RGB space: enough to compare distances. */
  distanceTo(other) {
    return (this.r - other.r) ** 2 + (this.g - other.g) ** 2 + (this.b - other.b) ** 2
  }
}

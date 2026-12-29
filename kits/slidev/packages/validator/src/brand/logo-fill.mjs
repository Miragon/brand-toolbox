/** One fill of a logo, as the SVG or the brand manifest writes it. */
export class LogoFill {
  constructor(literal) {
    this.literal = literal
  }

  /** `#fff` -> `#ffffff`, lowercased, so the short and long forms compare equal. */
  get hex() {
    const digits = this.literal.replace(/^#/, '').toLowerCase()
    return `#${digits.length === 3 || digits.length === 4 ? digits.replace(/./g, '$&$&') : digits}`
  }

  equals(other) {
    return this.hex === other.hex
  }
}

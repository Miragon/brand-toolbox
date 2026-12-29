import { Color } from './color.mjs'
import { CssColorKeyword } from './css-color-keyword.mjs'

/** Longest-first so `#ffffffcc` is read as 8 digits, not `#ffffff` + junk. */
const HEX_LITERAL = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g
const RGB_LITERAL = /\brgba?\(([^)]*)\)/gi

/** Shorthands whose value carries a colour but whose name does not end in `color`. */
const COLOR_PROPS = new Set([
  'fill', 'stroke', 'background', 'border', 'border-top', 'border-right', 'border-bottom',
  'border-left', 'border-block', 'border-inline', 'outline', 'box-shadow', 'text-shadow',
  'text-decoration', 'column-rule',
])

// Keywords only count in value position, never in prose, a class name, or a
// property name: `slategray` in a comment is documentation, `--gray` is a token
// reference, `grayscale(1)` is a filter.
const DECLARATION = /(--[a-zA-Z0-9_-]+|[a-zA-Z][a-zA-Z-]*)\s*:\s*([^;{}<\n]*)/g
const COLOR_ATTR = /\b(fill|stroke|color|stop-color|flood-color|lighting-color)\s*=\s*(["'])([^"']*)\2/gi
/** A whole word, where `-` counts as a word character: `sans-serif` yields neither `sans` nor `serif`. */
const WORD = /(?<![\w-])([a-zA-Z]+)(?![\w-])/g

/** One line of source without its comments, which knows the colours written on it. */
export class StyleLine {
  #text

  constructor(text) {
    this.#text = text
  }

  /** Every colour literal, as `{ column, value, color }`; `color` is null for a keyword whose value is not asserted. */
  get colorLiterals() {
    return [...this.#literals(HEX_LITERAL, (digits) => Color.parseHex(digits)), ...this.#literals(RGB_LITERAL, (inner) => Color.parseRgb(inner)), ...this.#keywords]
  }

  #literals(pattern, parse) {
    return [...this.#text.matchAll(pattern)]
      .map(({ 0: value, 1: inner, index }) => ({ column: index, value, color: parse(inner) }))
      .filter(({ color }) => color && !color.isTransparent)
  }

  get #keywords() {
    const inDeclarations = [...this.#text.matchAll(DECLARATION)]
      .filter(([, property]) => this.#takesColor(property))
      .flatMap(({ 0: declaration, 2: value, index }) => this.#keywordsIn(value, index + declaration.length - value.length))
    const inAttributes = [...this.#text.matchAll(COLOR_ATTR)].flatMap(({ 0: attribute, 3: value, index }) => this.#keywordsIn(value, index + attribute.length - value.length - 1))
    return [...new Map([...inDeclarations, ...inAttributes].map((keyword) => [keyword.column, keyword])).values()]
  }

  /**
   * Is this property's value a colour? `*color` covers CSS (`background-color`,
   * `stop-color`) and camelCase theme keys alike (`primaryTextColor` in the mermaid
   * setup); a custom property may hold anything, so it is always inspected.
   */
  #takesColor(property) {
    const name = property.toLowerCase()
    return name.startsWith('--') || name.endsWith('color') || COLOR_PROPS.has(name)
  }

  #keywordsIn(value, offset) {
    const withoutUrls = value.replace(/url\([^)]*\)/gi, (url) => ' '.repeat(url.length))
    return [...withoutUrls.matchAll(WORD)]
      .map(({ 1: word, index }) => ({ column: offset + index, value: word, keyword: new CssColorKeyword(word) }))
      .filter(({ keyword }) => keyword.namesAColor)
      .map(({ column, value: word, keyword }) => ({ column, value: word, color: keyword.color }))
  }
}

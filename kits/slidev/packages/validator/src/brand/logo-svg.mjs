import { LogoFill } from './logo-fill.mjs'

/** Every fill declared in an SVG, as an attribute (`fill="#…"`) or in a <style> rule (`fill:#…`). */
const FILL = /\bfill\s*[:=]\s*["']?(#[0-9a-fA-F]{3,8})/g

/** One bundled logo, held against its entry in the brand manifest. */
export class LogoSvg {
  #text
  #official

  constructor(text, official) {
    this.#text = text
    this.#official = official
  }

  /** What differs from the official vector, as `{ line, message }`; [] = nothing. */
  get problems() {
    return [...this.#viewBoxProblems, ...this.#fillProblems]
  }

  get #viewBoxProblems() {
    const viewBox = this.#text.content.match(/\bviewBox\s*=\s*["']([^"']*)["']/)
    if (!viewBox) return [{ line: 1, message: 'has no viewBox (the official vector declares one)' }]
    const actual = this.#oneSpaced(viewBox[1])
    const expected = this.#oneSpaced(this.#official.viewBox)
    if (actual === expected) return []
    return [{ line: this.#text.lineAt(viewBox.index), message: `viewBox "${actual}" is not the official "${expected}". The mark has been rescaled, cropped, or redrawn.` }]
  }

  #oneSpaced(viewBox) {
    return viewBox.trim().replace(/\s+/g, ' ')
  }

  get #fillProblems() {
    const { fill: official, variant } = this.#official
    const fills = [...this.#text.content.matchAll(FILL)].map(({ 1: literal, index }) => ({ fill: new LogoFill(literal), line: this.#text.lineAt(index) }))
    if (!fills.length) return [{ line: 1, message: `declares no fill (expected exactly one, ${official} for the "${variant}" variant)` }]
    const distinct = [...new Set(fills.map(({ fill }) => fill.hex))]
    const severalFills = { line: fills[0].line, message: `declares ${distinct.length} fills (${distinct.join(', ')}); the official vector is single-colour (${official})` }
    const wrongFills = fills
      .filter(({ fill }) => !fill.equals(new LogoFill(official)))
      .map(({ fill, line }) => ({ line, message: `fill ${fill.literal} is not the official "${variant}" colour ${official}. Check every digit.` }))
    return distinct.length > 1 ? [severalFills, ...wrongFills] : wrongFills
  }
}

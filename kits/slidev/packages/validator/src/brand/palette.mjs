import { FileSelector } from '../file-selector.mjs'
import BRAND from '../rules/source/brand-palette.json' with { type: 'json' }
import { Color } from './color.mjs'

/** The colours one file may use: the brand palette, plus any restricted set the file is allowlisted for. */
export class Palette {
  #swatches

  static forFile(relPath) {
    const restricted = (BRAND.restricted ?? []).filter(({ files }) => new FileSelector(files).matches(relPath))
    return new Palette([
      ...BRAND.palette,
      ...restricted.flatMap(({ name, files, hexes }) => hexes.map((hex) => ({ hex, name: `${name}, only in ${files.join(' / ')}` }))),
    ])
  }

  constructor(entries) {
    const swatches = entries.map(({ hex, name }) => ({ name, color: Color.parseHex(hex) }))
    this.#swatches = new Map(swatches.map((swatch) => [swatch.color.hex, swatch]))
  }

  has(hex) {
    return this.#swatches.has(hex)
  }

  /** The allowed colour closest to `color`, as `{ hex, name }`, to make the fix obvious. */
  nearestTo(color) {
    const [[hex, { name }]] = [...this.#swatches].sort(([, a], [, b]) => color.distanceTo(a.color) - color.distanceTo(b.color))
    return { hex, name }
  }
}

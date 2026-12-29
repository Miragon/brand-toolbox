import { extname } from 'node:path'
import { CommentSyntax } from './comment-syntax.mjs'
import { Palette } from './palette.mjs'
import { StyleLine } from './style-line.mjs'

/** A file that may set colours. Its path decides which comments it has and which palette it may use. */
export class StyledSource {
  #lines
  #palette

  constructor(text, relPath) {
    const comments = CommentSyntax.of(extname(relPath).toLowerCase())
    this.#lines = comments.blankIn(text).lines.map((line) => new StyleLine(line))
    this.#palette = Palette.forFile(relPath)
  }

  /**
   * Every off-palette colour literal, as { line, column, value, hex, nearest }.
   *
   * Fully transparent values (alpha 0) are skipped: they paint nothing and carry no
   * brand colour, so `rgba(0, 0, 0, 0)` is a spelling of `transparent`, not black.
   */
  get offPaletteColors() {
    return this.#lines.flatMap((line, index) =>
      line.colorLiterals
        .filter(({ color }) => !color || !this.#palette.has(color.hex))
        .sort((a, b) => a.column - b.column)
        .map(({ column, value, color }) => ({ line: index + 1, column, value, hex: color?.hex ?? null, nearest: color && this.#palette.nearestTo(color) })),
    )
  }
}

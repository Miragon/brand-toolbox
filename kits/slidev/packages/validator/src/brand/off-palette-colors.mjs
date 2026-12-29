import { extname } from 'node:path'
import { Color } from './color.mjs'
import { findColorKeywords } from './color-keywords.mjs'
import { blankComments } from './comments.mjs'
import { Palette } from './palette.mjs'

/** Longest-first so `#ffffffcc` is read as 8 digits, not `#ffffff` + junk. */
const HEX_LITERAL = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g
const RGB_LITERAL = /\brgba?\(([^)]*)\)/gi

const literalsOf = (line, pattern, parse) =>
  [...line.matchAll(pattern)]
    .map(({ 0: value, 1: inner, index }) => ({ column: index, value, color: parse(inner) }))
    .filter(({ color }) => color && !color.isTransparent)

/**
 * Every off-palette colour literal in `source`, as { line, column, value, hex, nearest }.
 * `relPath` decides both the comment syntax (by extension) and the restricted-set allowlist.
 *
 * Fully transparent values (alpha 0) are skipped: they paint nothing and carry no
 * brand colour, so `rgba(0, 0, 0, 0)` is a spelling of `transparent`, not black.
 */
export function findOffPaletteColors(source, relPath) {
  const palette = Palette.forFile(relPath)
  return blankComments(source, extname(relPath).toLowerCase())
    .split('\n')
    .flatMap((line, index) =>
      [...literalsOf(line, HEX_LITERAL, Color.parseHex), ...literalsOf(line, RGB_LITERAL, Color.parseRgb), ...findColorKeywords(line)]
        .filter(({ color }) => !color || !palette.has(color.hex))
        .sort((a, b) => a.column - b.column)
        .map(({ column, value, color }) => ({ line: index + 1, column, value, hex: color?.hex ?? null, nearest: color && palette.nearestTo(color) })),
    )
}

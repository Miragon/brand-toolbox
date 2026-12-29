import { linesWhere, withoutCodeAndNotes } from '../text.mjs'

/**
 * An inline `style` / `:style` attribute, single- or double-quoted; group 2 is its
 * value. The look-behind keeps `data-style` / `x-style` fragments from matching.
 */
const STYLE_ATTR = /(?<![-\w]):?style\s*=\s*(['"])([\s\S]*?)\1/gi

/** 1-based numbers of the lines, outside code samples, whose inline `style` sets the CSS property. */
function linesWithInlineStyle(source, property) {
  const setsProperty = ([, , value]) => value.toLowerCase().includes(property)
  return linesWhere(withoutCodeAndNotes(source), (line) => [...line.matchAll(STYLE_ATTR)].some(setsProperty))
}

/** 1-based line numbers of inline `font-family` in author content. */
export const findInlineFonts = (source) => linesWithInlineStyle(source, 'font-family')

/** 1-based line numbers of inline `list-style` in author content. */
export const findRestyledBullets = (source) => linesWithInlineStyle(source, 'list-style')

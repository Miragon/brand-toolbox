import { lineOf } from '../text.mjs'

/** Every fill declared in an SVG, as an attribute (`fill="#…"`) or in a <style> rule (`fill:#…`). */
const FILL = /\bfill\s*[:=]\s*["']?(#[0-9a-fA-F]{3,8})/g

/** `#fff` -> `#ffffff`, lowercased, so the short and long forms compare equal. */
export function normalizeFill(hex) {
  let h = String(hex).replace(/^#/, '').toLowerCase()
  if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('')
  return `#${h}`
}

const oneSpaced = (viewBox) => viewBox.trim().replace(/\s+/g, ' ')

function viewBoxProblems(svg, asset) {
  const viewBox = svg.match(/\bviewBox\s*=\s*["']([^"']*)["']/)
  if (!viewBox) return [{ line: 1, message: 'has no viewBox (the official vector declares one)' }]
  const actual = oneSpaced(viewBox[1])
  const expected = oneSpaced(asset.viewBox)
  if (actual === expected) return []
  return [{ line: lineOf(svg, viewBox.index), message: `viewBox "${actual}" is not the official "${expected}". The mark has been rescaled, cropped, or redrawn.` }]
}

function fillProblems(svg, asset) {
  const fills = [...svg.matchAll(FILL)].map(({ 1: raw, index }) => ({ raw, hex: normalizeFill(raw), line: lineOf(svg, index) }))
  if (!fills.length) return [{ line: 1, message: `declares no fill (expected exactly one, ${asset.fill} for the "${asset.variant}" variant)` }]
  const distinct = [...new Set(fills.map(({ hex }) => hex))]
  const severalFills = { line: fills[0].line, message: `declares ${distinct.length} fills (${distinct.join(', ')}); the official vector is single-colour (${asset.fill})` }
  const wrongFills = fills
    .filter(({ hex }) => hex !== normalizeFill(asset.fill))
    .map(({ raw, line }) => ({ line, message: `fill ${raw} is not the official "${asset.variant}" colour ${asset.fill}. Check every digit.` }))
  return distinct.length > 1 ? [severalFills, ...wrongFills] : wrongFills
}

/**
 * What is wrong with one logo SVG, given its manifest entry. Returns an array of
 * `{ line, message }`, empty when the asset is the official vector.
 */
export function checkLogoSvg(svg, asset) {
  return [...viewBoxProblems(svg, asset), ...fillProblems(svg, asset)]
}

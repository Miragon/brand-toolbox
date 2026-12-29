/** Slack for sub-pixel rounding: a real change (a wrapped line, a bigger title) is tens of pixels. */
const MOVED_BY = 1

const size = (e) => `${Math.round(e[3])}x${Math.round(e[4])}px`
const moved = (a, b) => [1, 2, 3, 4].some((i) => Math.abs(a[i] - b[i]) > MOVED_BY)

/**
 * The change to name: the first element whose font size changed, else the first
 * one that moved or resized, looking at visible elements before empty ones.
 */
function firstChange(reference, other) {
  const pairs = reference.map((element, i) => [element, other[i]])
  const visible = pairs.filter(([a, b]) => a[3] * a[4] > 0 || b[3] * b[4] > 0)
  const fontChanged = ([a, b]) => a[5] !== b[5]
  const boxChanged = ([a, b]) => moved(a, b)
  return visible.find(fontChanged) ?? visible.find(boxChanged) ?? pairs.find(fontChanged) ?? pairs.find(boxChanged) ?? null
}

/** A sentence describing how the layout changed, or null when it did not. */
export function describeChange(reference, other) {
  if (reference.length !== other.length) return `${other.length} elements instead of ${reference.length} in the larger window`
  const change = firstChange(reference, other)
  if (!change) return null
  const [a, b] = change
  const font = a[5] !== b[5] ? `font-size ${a[5]} → ${b[5]}, ` : ''
  const changed = reference.filter((element, i) => a !== element && (element[5] !== other[i][5] || moved(element, other[i]))).length
  return `${a[0]} ${font}${size(a)} → ${size(b)} at ${a[1]},${a[2]} → ${b[1]},${b[2]}${changed ? `, and ${changed} more element${changed === 1 ? '' : 's'}` : ''}`
}

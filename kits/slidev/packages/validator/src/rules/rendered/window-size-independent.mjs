import { RenderedRule } from '../rendered-rule.mjs'

/**
 * A slide must look the same in every browser window.
 *
 * Slidev draws a slide on a fixed 980x552 canvas and scales it to the window. A
 * size in viewport units (`vw`, `vh`, `vmin`, `vmax`), a media query on the
 * window width or a script reading the window size follows the window instead,
 * so the slide changes with it: it fits in the validator's small window and its
 * title wraps onto the footer on a presentation screen. The runner measures every
 * slide's layout in slide space in a second, presentation-sized window too
 * (see `SlideMeasurer`); this rule reports a slide whose layout differs.
 */

/** Slack for sub-pixel rounding: a real change (a wrapped line, a bigger title) is tens of pixels. */
const MOVED_BY = 1

/**
 * Browser-side: the slide's layout in slide space, one entry per element in DOM
 * order: [name, x, y, width, height, font-size], relative to the slide. Self-contained, because
 * Playwright serialises it into the page.
 */
export function measureLayout(n) {
  // The slide itself: the canvas around it also holds every other slide Slidev has
  // mounted so far, which differs between the two windows by timing alone.
  const root = document.querySelector(`.slidev-page-${n}:not(.disable-view-transition)`)
  if (!root) return null
  const box = root.getBoundingClientRect()
  const scale = box.width / (root.offsetWidth || 980)
  const round = (v) => Math.round(v * 10) / 10
  const nameOf = (el) => {
    const firstClass = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : ''
    const tag = el.tagName.toLowerCase()
    if (firstClass) return `${tag}.${firstClass}`
    const text = el.children.length === 0 ? (el.textContent ?? '').trim().slice(0, 30) : ''
    return text ? `${tag} "${text}"` : tag
  }
  return [...root.querySelectorAll('*')].map((el) => {
    const r = el.getBoundingClientRect()
    // A hidden element sits at the window's origin, which moves with the letterbox: no position.
    if (!r.width && !r.height) return [nameOf(el), 0, 0, 0, 0, getComputedStyle(el).fontSize]
    return [nameOf(el), round((r.left - box.left) / scale), round((r.top - box.top) / scale), round(r.width / scale), round(r.height / scale), getComputedStyle(el).fontSize]
  })
}

const size = (e) => `${Math.round(e[3])}x${Math.round(e[4])}px`
const moved = (a, b) => [1, 2, 3, 4].some((i) => Math.abs(a[i] - b[i]) > MOVED_BY)

/**
 * The change to name: the first element whose font size changed, else the first
 * one that moved or resized, looking at visible elements before empty ones.
 */
export function firstChange(reference, other) {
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

export class WindowSizeIndependent extends RenderedRule {
  constructor() {
    super({
      id: 'window-size-independent',
      consumes: 'windowLayouts',
      title: 'looks the same in every window size',
      message: 'A slide must not change with the browser window',
      meta: { category: 'recommended', default: 'error' },
    })
  }

  evaluate(layouts, ctx) {
    if (!layouts.reference || !layouts.presentation) return []
    const change = describeChange(layouts.reference, layouts.presentation)
    if (!change) return []
    return [
      {
        file: ctx.file,
        slide: ctx.slide,
        message: `differs between a ${layouts.referenceWindow} and a ${layouts.presentationWindow} window: ${change}. Size slide content in px or rem: viewport units (vw, vh, vmin, vmax), window media queries and window-size scripts make the slide change, and overflow, with the window. A component you cannot change goes into an exceptions entry for this rule.`,
      },
    ]
  }
}

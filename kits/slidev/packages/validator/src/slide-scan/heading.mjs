/**
 * Base single-line budget for a content title. Calibrated against the rendered
 * heading, not guessed: limit ≈ floor(titleWidthPx / advancePerChar) minus a ~12%
 * margin, where advancePerChar is measured once in the brand font at the title's
 * size/weight/letter-spacing (Geist, weight 800, ~33.7px, letter-spacing -0.02em →
 * ~17.3px/char over an ~820px title column ⇒ ~47-char wrap point ⇒ 44 with margin).
 * The margin keeps limits clear of the pixel boundary where a few px of
 * kerning/hinting flips a heading onto a second line in the presenter's browser.
 */
const BASE_LIMIT = 44

/**
 * Statement layouts whose heading is a markdown `#` → `<h1>` that may legitimately
 * wrap; never budget-checked. Everything not listed here is budgeted.
 */
const STATEMENT_LAYOUTS = new Set(['hero', 'section', 'subsection', 'cover', 'closing', 'default'])

/**
 * Per-layout budget where the title area differs from the base content column.
 * `content-image`'s title sits in one narrow grid column; the wide diagram/showcase
 * layouts give the title the full slide width. Layouts absent here use BASE_LIMIT.
 * Same re-calibration formula as BASE_LIMIT, per layout's title width.
 */
const HEADING_LIMITS = {
  content: 44,
  compare: 44,
  'content-image': 24,
  showcase: 49,
  goodbad: 49,
  excalidraw: 49,
  bpmn: 49,
  dmn: 49,
  mermaid: 49,
}

/** Visible length: code points (emoji/umlauts = 1), spaces counted, trimmed. */
function visibleLength(title) {
  return [...title.trim()].length
}

/** `<br>`/`<br/>`, an embedded newline, or a trailing backslash continuation. */
function hasExplicitBreak(title) {
  return /<br\s*\/?>/i.test(title) || /[\r\n]/.test(title) || /\\\s*$/.test(title)
}

/** Why a heading may not stay on one line; [] = it does. */
export function scanHeading(title, layout, optOut = false) {
  if (optOut) return []
  if (!layout || STATEMENT_LAYOUTS.has(layout)) return []
  if (typeof title !== 'string' || !title.trim()) return []

  const reasons = []
  if (hasExplicitBreak(title)) {
    reasons.push('content heading contains an explicit line break; write it as a single-line heading')
  }
  const limit = HEADING_LIMITS[layout] ?? BASE_LIMIT
  const len = visibleLength(title)
  if (len > limit) {
    reasons.push(`content heading is ${len} characters; the ${layout} layout allows up to ${limit}. Shorten it or use a shorter heading`)
  }
  return reasons
}

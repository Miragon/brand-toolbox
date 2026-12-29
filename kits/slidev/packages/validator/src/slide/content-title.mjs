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

/** The title of a slide, which its layout gives one line. */
export class ContentTitle {
  #title
  #layout
  #mayWrap

  constructor({ title, layout, allowMultilineHeading }) {
    this.#title = title
    this.#layout = layout
    this.#mayWrap = allowMultilineHeading === true
  }

  /** Why the title may not stay on one line; [] = it does. */
  get problems() {
    if (!this.#isBudgeted) return []
    return [this.#explicitBreak, this.#tooLong].filter(Boolean)
  }

  get #isBudgeted() {
    return !this.#mayWrap && Boolean(this.#layout) && !STATEMENT_LAYOUTS.has(this.#layout) && typeof this.#title === 'string' && this.#title.trim() !== ''
  }

  /** `<br>`/`<br/>`, an embedded newline, or a trailing backslash continuation. */
  get #explicitBreak() {
    const hasBreak = /<br\s*\/?>/i.test(this.#title) || /[\r\n]/.test(this.#title) || /\\\s*$/.test(this.#title)
    return hasBreak && 'content heading contains an explicit line break; write it as a single-line heading'
  }

  get #tooLong() {
    const limit = HEADING_LIMITS[this.#layout] ?? BASE_LIMIT
    const length = this.#visibleLength
    return length > limit && `content heading is ${length} characters; the ${this.#layout} layout allows up to ${limit}. Shorten it or use a shorter heading`
  }

  /** Code points (emoji/umlauts = 1), spaces counted, trimmed. */
  get #visibleLength() {
    return [...this.#title.trim()].length
  }
}

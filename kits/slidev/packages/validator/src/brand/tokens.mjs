import { lineOf } from '../text.mjs'

const DEFINITION = /^\s*(--miragon-[a-z0-9-]+)\s*:/gm
/** A literal, closed reference. `[^)]*` keeps `var(--x, fallback)` in scope. */
const USAGE = /var\(\s*(--miragon-[a-z0-9-]+)\s*[),]/g

/** The token names a stylesheet defines. */
export function definedTokens(css) {
  return new Set([...css.matchAll(DEFINITION)].map((m) => m[1]))
}

/**
 * Every literal `var(--miragon-*)` in a source file that is not in
 * `defined`. Returns `{ token, line }[]`.
 *
 * A `var(--x, fallback)` with a fallback still counts as undefined: the fallback
 * hides the breakage at render time, but the token is gone and the intent is lost.
 * That is worth one line of report, not silence.
 */
export function undefinedUsages(src, defined) {
  const out = []
  for (const m of src.matchAll(USAGE)) {
    if (!defined.has(m[1])) out.push({ token: m[1], line: lineOf(src, m.index) })
  }
  return out
}

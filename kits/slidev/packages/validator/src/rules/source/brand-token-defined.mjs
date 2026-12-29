import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { SourceFile } from '../../source-file.mjs'
import { lineOf } from '../../text.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * Every `var(--miragon-*)` must resolve to a token that theme.css actually defines.
 *
 * This exists because of a real, silent regression: a palette cleanup removed
 * `--miragon-blue-dark`, but `code.css` still read it. CSS does not warn about an
 * undefined custom property. The declaration is simply dropped and the element
 * inherits instead, so inline code on the closing slide rendered white-on-white.
 * The build was green, the deck was broken, and nothing but a human eye on that
 * one slide would have caught it.
 *
 * The failure mode is the point: an undefined token is invisible everywhere except
 * the one place it renders, and it renders as "inherited", which usually looks
 * plausible. So it gets asserted mechanically instead.
 *
 * Deliberately narrow:
 *   - only the `--miragon-*` namespace (the theme's own contract; a deck is free
 *     to define its own variables anywhere)
 *   - only fully closed, literal references `var(--miragon-foo)`. A computed name
 *     (`var(--miragon-gradient-${accent})` in a Vue binding) cannot be resolved
 *     statically and is skipped rather than guessed at.
 */

/** Where a token may be DEFINED. theme.css is the single token file by design. */
const DEFINITION_FILES = ['packages/toolkit/styles/theme.css']

/** Where a token may be USED (`deck/` stands for the deck's folder, see `Deck.glob`). */
const USAGE_GLOBS = [
  'packages/toolkit/**/*.vue',
  'packages/toolkit/**/*.css',
  'packages/toolkit/**/*.ts',
  'deck/**/*.md',
  'deck/**/*.vue',
]

const DEFINITION = /^\s*(--miragon-[a-z0-9-]+)\s*:/gm
/** A literal, closed reference. `[^)]*` keeps `var(--x, fallback)` in scope. */
const USAGE = /var\(\s*(--miragon-[a-z0-9-]+)\s*[),]/g

/** Pure core (fixture-free, testable): the token names a stylesheet defines. */
export function definedTokens(css) {
  return new Set([...css.matchAll(DEFINITION)].map((m) => m[1]))
}

/**
 * Pure core: every literal `var(--miragon-*)` in a source file that is not in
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

/** Directory names never worth walking. */
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.slidev', 'coverage'])

export class BrandTokenDefined extends SourceRule {
  constructor() {
    super({
      id: 'brand-token-defined',
      title: 'every brand token reference resolves',
      message: 'var(--miragon-*) must point at a token theme.css defines',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ deck }) {
    const themeFiles = DEFINITION_FILES.map((file) => join(deck.root, file)).filter((file) => existsSync(file))
    if (!themeFiles.length) {
      // A scaffolded deck consumes the toolkit from node_modules and vendors no
      // theme.css. Nothing to check is NOT a pass, so report it as such.
      return { skipped: 'no bundled theme.css in this repo (the toolkit ships it from node_modules)' }
    }
    const defined = new Set(themeFiles.flatMap((file) => [...definedTokens(readFileSync(file, 'utf8'))]))
    return deck
      .filesMatching(USAGE_GLOBS, { skipDirs: SKIP_DIRS })
      .map((path) => SourceFile.load(deck, path))
      .flatMap((file) =>
        undefinedUsages(file.text, defined).map(({ token, line }) =>
          file.violation(
            `${token} is never defined in packages/toolkit/styles/theme.css. CSS drops the declaration silently and the element inherits instead, so this renders wrong on exactly the slides that use it. Define the token, or point the reference at an existing one.`,
            line,
          ),
        ),
      )
  }
}

import { linesOutsideCode } from './lines-outside-code.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * Every `/resources/…` path on a slide points at a file the deck serves. The build copies
 * the files that exist and never asks for the ones that do not, so a renamed image would
 * otherwise show up as an empty slide, in front of the audience.
 *
 * Only `/resources/…` paths are checked. Any other root path (`/komet.svg`) can also come
 * from the `public/` folder of the theme or of an addon, or be the path of an API.
 */

/**
 * A path in quotes, which may contain spaces, or a bare one. The look-behind excludes the
 * tail of a URL and of a path like `src/main/resources/`.
 */
const REFERENCE = /(?<=(["']))\/resources\/[^"'\n]+?(?=\1)|(?<![\w./:@*}-])\/resources\/[^\s"'`)\],>?#]+/g

/** Globs, `:chapter`, `<chapter>`, `${name}` and `…` stand for a path, they are none. */
const PLACEHOLDER = /[*:<{[…]|\.{3}/

/** Without a file extension it is a folder or the start of a path a script completes. */
const NAMES_A_FILE = /\.\w+$/

function decoded(path) {
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
}

/** Pure core (fixture-free, testable): every resource path a slide file shows, as `{ path, line }`. */
export function findResourcePaths(source) {
  return linesOutsideCode(source).flatMap((text, index) =>
    [...text.matchAll(REFERENCE)]
      .map(([reference]) => reference.replace(/[?#].*$/, '').replace(/[.;]+$/, ''))
      .filter((path) => NAMES_A_FILE.test(path) && !PLACEHOLDER.test(path))
      .map((path) => ({ path: decoded(path), line: index + 1 })),
  )
}

export class MissingResource extends SourceRule {
  constructor() {
    super({
      id: 'missing-resource',
      title: 'every /resources/ path on a slide exists',
      message: 'A /resources/ path must point at a file the deck serves',
      meta: { category: 'recommended', default: 'warn' },
    })
  }

  findViolations({ slideFiles, servedResources }) {
    const { unknownBecause, failure } = servedResources
    if (unknownBecause) return { skipped: unknownBecause }
    // Skipping here would keep a deck green that relies on the rule.
    if (failure) return [{ file: failure.file, message: `${failure.message}. No /resources/ path of the deck was checked.` }]
    return slideFiles.flatMap((file) =>
      findResourcePaths(file.text)
        .filter(({ path }) => !servedResources.has(path))
        .map(({ path, line }) => file.violation(`${path} does not exist, so the slide shows nothing there. Check the chapter folder and the file name, including upper and lower case.`, line)),
    )
  }
}

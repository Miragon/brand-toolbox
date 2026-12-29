import { linesOutsideCode } from './lines-outside-code.mjs'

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

/** Every resource path a slide file shows, as `{ path, line }`. */
export function findResourcePaths(source) {
  return linesOutsideCode(source).flatMap((text, index) =>
    [...text.matchAll(REFERENCE)]
      .map(([reference]) => reference.replace(/[?#].*$/, '').replace(/[.;]+$/, ''))
      .filter((path) => NAMES_A_FILE.test(path) && !PLACEHOLDER.test(path))
      .map((path) => ({ path: decoded(path), line: index + 1 })),
  )
}

import { blank } from '../text.mjs'

/**
 * Which comment syntaxes a file actually has. `//` is a comment in TS/JS and in
 * a `.vue` <script>, but NOT in CSS, where blanking it would silently hide real
 * declarations. `.vue` gets all three because it is HTML + JS + CSS in one file.
 */
const COMMENT_SYNTAX = {
  '.css': ['block'],
  '.ts': ['block', 'line'],
  '.js': ['block', 'line'],
  '.mjs': ['block', 'line'],
  '.vue': ['block', 'line', 'html'],
  '.svg': ['html'],
  '.html': ['html'],
  '.md': ['html'],
}

const SYNTAX_RE = {
  block: '\\/\\*[\\s\\S]*?\\*\\/',
  html: '<!--[\\s\\S]*?-->',
  // `(?<!:)` keeps `https://…` and other `scheme://` URLs from swallowing the
  // rest of the line. Alternation order (block, html, line) resolves nesting:
  // the scanner takes whichever opener comes first, so `/* // */` and `// /*`
  // both behave.
  line: '(?<!:)\\/\\/[^\\n]*',
}

/**
 * Replace every comment with blanks, preserving newlines AND column positions so
 * reported line/column numbers stay true to the original file.
 */
export function blankComments(source, extension) {
  const syntaxes = COMMENT_SYNTAX[extension] ?? ['block', 'html']
  return blank(source, new RegExp(syntaxes.map((syntax) => SYNTAX_RE[syntax]).join('|'), 'g'))
}

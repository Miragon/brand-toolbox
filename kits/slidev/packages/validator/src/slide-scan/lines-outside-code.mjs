import { blank, withoutNotes } from '../text.mjs'
import { CodeFence } from './code-fence.mjs'

const INLINE_CODE = /(`+)(?!`).*?(?<!`)\1(?!`)/g
const COMMENTED_OUT_KEY = /^\s*#\s*[\w-]+:\s.*$/

/**
 * The lines of a slide file with everything emptied that no slide shows: speaker notes,
 * commented-out frontmatter, inline code and fenced blocks, also one fence inside a
 * longer one (`magic-move`). Every line stays, so line numbers do too.
 */
export function linesOutsideCode(source) {
  let fence
  return withoutNotes(source)
    .split('\n')
    .map((line) => {
      if (fence) {
        if (fence.isClosedBy(line)) fence = undefined
        return ''
      }
      fence = CodeFence.openedBy(line)
      return fence || COMMENTED_OUT_KEY.test(line) ? '' : blank(line, INLINE_CODE)
    })
}

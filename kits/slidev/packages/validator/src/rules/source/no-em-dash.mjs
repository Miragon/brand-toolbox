import { linesWhere, withoutNotes } from '../../text.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * No em-dashes in slide content. Use commas, periods, parentheses, or colons.
 *
 * This is a pure source scan and it is deckungsgleich with the old rendered check:
 * Slidev does NOT enable the markdown-it `typographer` (no `---` → `—` conversion),
 * and HTML entities are already banned at source (`no-html-entities`), so a literal
 * `—` in the source is the only way one can reach the DOM. Speaker-note comments
 * (`<!-- … -->`) are exempt: notes may be in another language and use em-dashes.
 */

/** Pure core (fixture-free, testable): 1-based line numbers of every em-dash outside speaker notes. */
export function findEmDashes(source) {
  return linesWhere(withoutNotes(source), (line) => line.includes('—'))
}

export class NoEmDash extends SourceRule {
  constructor() {
    super({
      id: 'no-em-dash',
      title: 'no em-dashes',
      message: 'Slide content must not contain an em-dash (—)',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ slideFiles }) {
    return slideFiles.flatMap((file) => findEmDashes(file.text).map((line) => file.quotingViolation('contains an em-dash (—). Use commas, periods, parentheses, or colons.', line)))
  }
}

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
    return slideFiles.flatMap((file) =>
      file.text
        .withoutNotes()
        .lineNumbersWhere((line) => line.includes('—'))
        .map((line) => file.quotingViolation('contains an em-dash (—). Use commas, periods, parentheses, or colons.', line)),
    )
  }
}

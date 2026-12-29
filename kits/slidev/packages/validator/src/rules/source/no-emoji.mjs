import { SourceRule } from '../source-rule.mjs'

const EMOJI = /\p{Extended_Pictographic}/u

/**
 * No emoji icons in slide content. Use inline SVG or Iconify (`i-*`) classes.
 *
 * Pure source scan, deckungsgleich with the old rendered check: an emoji can only
 * reach the DOM as a literal code point in the source (HTML entities are banned by
 * `no-html-entities`). Same `\p{Extended_Pictographic}` test as before. Speaker-note
 * comments are exempt.
 */
export class NoEmoji extends SourceRule {
  constructor() {
    super({
      id: 'no-emoji',
      title: 'no emoji icons',
      message: 'Slide content must not contain emoji',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ slideFiles }) {
    return slideFiles.flatMap((file) =>
      file.text
        .withoutNotes()
        .lineNumbersWhere((line) => EMOJI.test(line))
        .map((line) => file.quotingViolation('contains an emoji. Use inline SVG or Iconify (i-*) icon classes instead.', line)),
    )
  }
}

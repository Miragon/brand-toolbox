import { linesWhere, withoutNotes } from '../../text.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * No emoji icons in slide content. Use inline SVG or Iconify (`i-*`) classes.
 *
 * Pure source scan, deckungsgleich with the old rendered check: an emoji can only
 * reach the DOM as a literal code point in the source (HTML entities are banned by
 * `no-html-entities`). Same `\p{Extended_Pictographic}` test as before. Speaker-note
 * comments are exempt.
 */

const EMOJI = /\p{Extended_Pictographic}/u

/** Pure core (fixture-free, testable): 1-based line numbers of every emoji outside speaker notes. */
export function findEmojis(source) {
  return linesWhere(withoutNotes(source), (line) => EMOJI.test(line))
}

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
    return slideFiles.flatMap((file) => findEmojis(file.text).map((line) => file.quotingViolation('contains an emoji. Use inline SVG or Iconify (i-*) icon classes instead.', line)))
  }
}

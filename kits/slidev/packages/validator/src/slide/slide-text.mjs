import { SourceText } from '../source-text.mjs'

const SPEAKER_NOTES = /<!--[\s\S]*?-->/g

/**
 * An inline `style` / `:style` attribute, single- or double-quoted; group 2 is its
 * value. The look-behind keeps `data-style` / `x-style` fragments from matching.
 */
const STYLE_ATTR = /(?<![-\w]):?style\s*=\s*(['"])([\s\S]*?)\1/gi

/** The text of a slide file, which knows what of it a slide shows. */
export class SlideText extends SourceText {
  /** Without the `<!-- … -->` comments, which hold the speaker notes. */
  withoutNotes() {
    return this.blank(SPEAKER_NOTES)
  }

  /** Without fenced code blocks, speaker notes, and inline code spans: what is left is markup and prose. */
  withoutCodeAndNotes() {
    return this.blank(/```[\s\S]*?```/g).withoutNotes().blank(/`[^`\n]*`/g)
  }

  /** 1-based numbers of the lines, outside code samples, whose inline `style` sets the CSS property. */
  linesWithInlineStyle(property) {
    const setsProperty = ([, , value]) => value.toLowerCase().includes(property)
    return this.withoutCodeAndNotes().lineNumbersWhere((line) => [...line.matchAll(STYLE_ATTR)].some(setsProperty))
  }
}

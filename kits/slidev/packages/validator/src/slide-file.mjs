import { parseSync } from '@slidev/parser'
import { SlideText } from './slide/slide-text.mjs'
import { SourceFile } from './source-file.mjs'

/** A Slidev markdown file. */
export class SlideFile extends SourceFile {
  static Text = SlideText

  /**
   * The slides written in this file, with the line each starts on. An `src:` import stub
   * is none: its layout, title and body live in the imported file.
   */
  get slides() {
    return parseSync(this.text.content, this.path)
      .slides.filter((slide) => !slide.frontmatter?.src)
      .map((slide) => ({ frontmatter: slide.frontmatter ?? {}, content: slide.content, line: (slide.start ?? 0) + 1 }))
  }
}

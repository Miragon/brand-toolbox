import { readFileSync } from 'node:fs'
import { parseSync } from '@slidev/parser'

/** A text file of the deck. Its violations carry its repo-relative path. */
export class SourceFile {
  static load(deck, path) {
    return new this(path, deck.relative(path), readFileSync(path, 'utf8'))
  }

  constructor(path, relPath, text) {
    this.path = path
    this.relPath = relPath
    this.text = text
    this.lines = text.split('\n')
  }

  violation(message, line) {
    return line === undefined ? { file: this.relPath, message } : { file: this.relPath, line, message }
  }

  /** A violation that ends with the line it is about. */
  quotingViolation(message, line) {
    return this.violation(`${message}  →  ${this.lines[line - 1].trim()}`, line)
  }
}

/** A Slidev markdown file. */
export class SlideFile extends SourceFile {
  /**
   * The slides written in this file, with the line each starts on. An `src:` import stub
   * is none: its layout, title and body live in the imported file.
   */
  get slides() {
    return parseSync(this.text, this.path)
      .slides.filter((slide) => !slide.frontmatter?.src)
      .map((slide) => ({ frontmatter: slide.frontmatter ?? {}, content: slide.content, line: (slide.start ?? 0) + 1 }))
  }
}

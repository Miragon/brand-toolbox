import { readFileSync } from 'node:fs'
import { SourceText } from './source-text.mjs'

/** A text file of the deck. Its violations carry its repo-relative path. */
export class SourceFile {
  static Text = SourceText

  static load(deck, path) {
    return new this(path, deck.relative(path), readFileSync(path, 'utf8'))
  }

  constructor(path, relPath, content) {
    this.path = path
    this.relPath = relPath
    this.text = new new.target.Text(content)
  }

  violation(message, line) {
    return line === undefined ? { file: this.relPath, message } : { file: this.relPath, line, message }
  }

  /** A violation that ends with the line it is about. */
  quotingViolation(message, line) {
    return this.violation(`${message}  →  ${this.text.lines[line - 1].trim()}`, line)
  }
}

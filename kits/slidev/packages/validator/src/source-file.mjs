import { readFileSync } from 'node:fs'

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

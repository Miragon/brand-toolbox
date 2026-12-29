/** The text of a file, which knows its lines. Blanking a part keeps every line and column where it was. */
export class SourceText {
  #lines

  constructor(content) {
    this.content = content
  }

  get lines() {
    return (this.#lines ??= this.content.split('\n'))
  }

  /** The same text with every match replaced by spaces. */
  blank(pattern) {
    return new this.constructor(this.content.replace(pattern, (match) => match.replace(/[^\n]/g, ' ')))
  }

  /** 1-based line number of a character offset. */
  lineAt(offset) {
    return this.content.slice(0, offset).split('\n').length
  }

  /** 1-based numbers of the lines `matches` accepts. */
  lineNumbersWhere(matches) {
    return this.lines.flatMap((line, index) => (matches(line) ? [index + 1] : []))
  }
}

/** Turns the report of a run into text. One subclass per `--format`. */
export class Reporter {
  render() {
    throw new Error(`${this.constructor.name} must implement render(report)`)
  }

  /** A violation as one line: where it is (file, line, slide), then its message. */
  locate({ file, line, slide, message }) {
    const where = file ? (line ? `${file}:${line}` : file) : ''
    const head = [where, slide ? `slide ${slide}` : ''].filter(Boolean).join(' ')
    return head ? `${head}  ${message}` : message
  }
}

/** A violation as one line: where it is (file, line, slide), then its message. */
export function locate({ file, line, slide, message }) {
  const where = file ? (line ? `${file}:${line}` : file) : ''
  const head = [where, slide ? `slide ${slide}` : ''].filter(Boolean).join(' ')
  return head ? `${head}  ${message}` : message
}

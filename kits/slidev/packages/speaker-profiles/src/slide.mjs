import path from 'node:path'
import process from 'node:process'
import { RE_ID } from './slide-id-pool.mjs'

/** One slide of the deck, anchored to the file and line it is written at. */
export class Slide {
  /** `parsed` is a slide of Slidev's parser. An imported one names its own place in `source`. */
  constructor(parsed) {
    const source = parsed.source ?? parsed
    const frontmatter = source.frontmatter ?? parsed.frontmatter ?? {}
    this.file = source.filepath
    this.start = source.start
    this.style = source.frontmatterStyle
    this.title = (parsed.title ?? '').trim()
    this.id = typeof frontmatter.id === 'string' ? frontmatter.id.trim() : ''
  }

  /** File plus starting line is what makes a slide one slide. */
  get anchor() {
    return `${this.file}:${this.start}`
  }

  get relativeFile() {
    return path.relative(process.cwd(), this.file)
  }

  get location() {
    return `${this.relativeFile}:${this.start + 1}`
  }

  get name() {
    return this.title || '(untitled)'
  }

  get hasMalformedId() {
    return this.id !== '' && !RE_ID.test(this.id)
  }

  /** An `id:` line needs a frontmatter block to go into. */
  get canBeStamped() {
    return this.style === 'frontmatter'
  }

  takeId(id) {
    this.id = id
  }

  comparePosition(other) {
    return this.file === other.file ? this.start - other.start : this.file.localeCompare(other.file)
  }
}

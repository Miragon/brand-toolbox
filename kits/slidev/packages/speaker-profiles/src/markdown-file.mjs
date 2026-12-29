import { readFileSync, writeFileSync } from 'node:fs'
import { basename, extname, relative, sep } from 'node:path'
import { MarkdownText } from './markdown-text.mjs'

/**
 * Folder names that only say "slides live in here" and carry no meaning of
 * their own. Dropped from the front of a label so the useful part leads.
 */
const CONTAINER_DIRS = new Set(['chapter', 'chapters', 'content', 'contents', 'slides', 'pages', 'src'])

/** A markdown file of the deck. */
export class MarkdownFile {
  constructor(path) {
    this.path = path
  }

  get text() {
    return new MarkdownText(readFileSync(this.path, 'utf-8'))
  }

  /**
   * The label a slide's file contributes to the editor's grouping.
   *
   * Deliberately NOT the file name. A deck is free to call every one of its files
   * `slides.md` and tell them apart by folder (both developer trainings do), and
   * a basename would then collapse the whole deck into one group. The folder path
   * is what actually says where a slide sits, at any nesting depth:
   *
   *   chapter/03-bpmn-foundations/03-bpmn-foundations.md -> 03-bpmn-foundations
   *   content/1-fundamentals/01-about-miragon/slides.md  -> 1-fundamentals/01-about-miragon
   *   slides.md                                          -> slides
   */
  chapterIn(root) {
    const dirs = this.pathIn(root).split('/').slice(0, -1)
    if (!dirs.length)
      return basename(this.path, extname(this.path))
    const trimmed = CONTAINER_DIRS.has(dirs[0]) ? dirs.slice(1) : dirs
    return (trimmed.length ? trimmed : dirs).join('/')
  }

  pathIn(root) {
    return relative(root, this.path).split(sep).join('/')
  }

  /** Give each of its slides an id, in memory and in the file. */
  stamp(slides, pool) {
    for (const slide of slides.toSorted((a, b) => b.start - a.start))
      slide.takeId(pool.mint())
    writeFileSync(this.path, this.text.withIdsOf(slides), 'utf-8')
  }
}

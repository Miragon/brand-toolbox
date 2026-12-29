import { readdirSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'
import { Glob } from './glob.mjs'
import { MarkdownFile } from './markdown-file.mjs'

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', 'public', 'resources', '.slidev'])

/** The folder a deck lives in, with the markdown files below it. */
export class DeckFolder {
  #root

  constructor(root) {
    this.#root = root
  }

  /** Every markdown file, in a stable order. */
  get markdownFiles() {
    return this.#pathsIn(this.#root).map(path => new MarkdownFile(path))
  }

  /** Map sha1(file content) -> chapter label, for every readable markdown file. */
  get chaptersByHash() {
    const index = new Map()
    for (const file of this.markdownFiles) {
      try {
        index.set(file.text.hash, file.chapterIn(this.#root))
      }
      catch {
        // unreadable file, skip
      }
    }
    return index
  }

  markdownFilesMatching(patterns) {
    const globs = patterns.map(pattern => new Glob(pattern))
    return this.markdownFiles.filter(file => globs.some(glob => glob.matches(file.pathIn(this.#root))))
  }

  #pathsIn(dir) {
    return this.#entriesOf(dir).flatMap((name) => {
      const path = join(dir, name)
      const stat = this.#statOf(path)
      if (stat?.isDirectory())
        return this.#pathsIn(path)
      return stat && extname(name) === '.md' ? [path] : []
    })
  }

  #entriesOf(dir) {
    try {
      return readdirSync(dir).sort().filter(name => !SKIP_DIRS.has(name) && !name.startsWith('.'))
    }
    catch {
      return []
    }
  }

  #statOf(path) {
    try {
      return statSync(path)
    }
    catch {
      return undefined
    }
  }
}

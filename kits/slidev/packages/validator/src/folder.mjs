import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

/** Dependencies, build output and tool caches: never a deck's own sources. */
const GENERATED_DIRS = new Set(['node_modules', '.git', 'dist', '.slidev', '.vite', 'coverage'])

/** A folder on disk, which may not exist. */
export class Folder {
  #dir
  #skipDirs

  constructor(dir, { skipDirs = GENERATED_DIRS } = {}) {
    this.#dir = dir
    this.#skipDirs = skipDirs
  }

  /** Every file in it, at any depth, following links. */
  get files() {
    if (!existsSync(this.#dir)) return []
    return readdirSync(this.#dir)
      .filter((name) => !this.#skipDirs.has(name))
      .flatMap((name) => {
        const path = join(this.#dir, name)
        const stats = statSync(path, { throwIfNoEntry: false })
        if (!stats) return []
        return stats.isDirectory() ? new Folder(path, { skipDirs: this.#skipDirs }).files : [path]
      })
  }

  /** The root-relative URL of every file, as a web server serves the folder. */
  get urls() {
    return this.files.map((file) => `/${relative(this.#dir, file).split(sep).join('/')}`)
  }
}

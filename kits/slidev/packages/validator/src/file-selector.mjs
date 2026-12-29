import { Glob } from './glob.mjs'

/** The files a list of globs selects. */
export class FileSelector {
  #globs

  constructor(patterns) {
    this.#globs = patterns.map((pattern) => new Glob(pattern))
  }

  /** Does one of the globs match this repo-relative path? */
  matches(relPath) {
    const path = String(relPath).split('\\').join('/')
    return this.#globs.some((glob) => glob.matches(path))
  }

  /** The folders that hold every selected file. */
  get roots() {
    return [...new Set(this.#globs.map((glob) => glob.root))]
  }
}

import { existsSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'

/** The search for an rc file from a folder up to the Git root, or to the deck's root outside a repository. */
export class RcFileSearch {
  #from
  #deck

  constructor(from, deck) {
    this.#from = from
    this.#deck = deck
  }

  /** The nearest file with one of the names, or null. `names` are in order of preference per folder. */
  find(names) {
    const top = this.#top
    for (const dir of this.#foldersUpwards()) {
      const name = names.find((candidate) => existsSync(join(dir, candidate)))
      if (name) return join(dir, name)
      if (dir === top) return null
    }
    return null
  }

  get #top() {
    const gitRoot = this.#foldersUpwards().find((dir) => existsSync(join(dir, '.git')))
    if (gitRoot) return gitRoot
    return relative(this.#deck.root, this.#from).startsWith('..') ? this.#from : this.#deck.root
  }

  #foldersUpwards() {
    const folders = [this.#from]
    while (dirname(folders.at(-1)) !== folders.at(-1)) folders.push(dirname(folders.at(-1)))
    return folders
  }
}

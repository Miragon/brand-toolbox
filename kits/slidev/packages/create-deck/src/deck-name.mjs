import { basename } from 'node:path'

/** What a deck is called, taken from the directory it goes into. */
export class DeckName {
  #folder

  constructor(dir) {
    this.#folder = basename(dir)
  }

  /** A valid, lowercase npm package name. */
  get packageName() {
    return this.#folder.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'my-deck'
  }

  /** The title a hub gets when nobody names one. */
  get title() {
    return this.#folder.replace(/[-_]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()).trim() || 'Training'
  }
}

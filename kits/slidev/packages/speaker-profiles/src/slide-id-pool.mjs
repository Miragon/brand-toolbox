import { randomBytes } from 'node:crypto'

export const ID_PREFIX = 's-'
export const RE_ID = /^s-[0-9a-f]{8}$/

/** The ids already spoken for: every id it mints is free and is taken from then on. */
export class SlideIdPool {
  #taken

  constructor(taken) {
    this.#taken = new Set(taken)
  }

  mint() {
    for (let attempt = 0; attempt < 1000; attempt++) {
      const candidate = ID_PREFIX + randomBytes(4).toString('hex')
      if (!this.#taken.has(candidate)) {
        this.#taken.add(candidate)
        return candidate
      }
    }
    throw new Error('could not mint a free slide id')
  }
}

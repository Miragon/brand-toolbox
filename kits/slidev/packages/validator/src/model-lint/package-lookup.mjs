import { createRequire } from 'node:module'
import { isAbsolute, join } from 'node:path'

const requireFromValidator = createRequire(import.meta.url)

const requireIn = (dir) => createRequire(join(dir, '__placeholder__.js'))

/**
 * Finds the packages a lint config names: in the deck, then in the rc file's folder, then in
 * this validator, so a deck only installs what the validator does not bring. A relative
 * path always starts at the rc file.
 */
export class PackageLookup {
  #requireFromDeck
  #requireFromConfig

  constructor({ deckDir, configDir }) {
    this.#requireFromDeck = requireIn(deckDir)
    this.#requireFromConfig = requireIn(configDir)
  }

  /** The lookup in the shape of Node's `require`, which the linters expect. */
  get require() {
    return Object.assign((id) => this.#requireFor(id)(id), { resolve: (id) => this.#requireFor(id).resolve(id) })
  }

  #requireFor(id) {
    if (id.startsWith('.') || isAbsolute(id)) return this.#requireFromConfig
    const candidates = [this.#requireFromDeck, this.#requireFromConfig, requireFromValidator]
    return candidates.find((candidate) => this.#canResolve(candidate, id)) ?? this.#requireFromConfig
  }

  #canResolve(candidate, id) {
    try {
      candidate.resolve(id)
      return true
    } catch {
      return false
    }
  }
}

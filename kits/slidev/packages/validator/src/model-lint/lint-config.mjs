import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { PackageLookup } from './package-lookup.mjs'
import { RcFileSearch } from './rc-file-search.mjs'

/** The lint config of one model. */
export class LintConfig {
  #packages
  #content

  /**
   * The nearest rc file from the model's folder up to the Git root, else the bundled
   * config. A deck's own rc file stands alone, nothing is merged in.
   * @param {string[]} rcNames  in order of preference per folder
   */
  static of(model, { rcNames, bundled, deck }) {
    return new LintConfig(new RcFileSearch(dirname(model), deck).find(rcNames) ?? bundled, deck)
  }

  constructor(path, deck) {
    this.path = path
    this.#packages = new PackageLookup({ deckDir: deck.dir, configDir: dirname(path) })
  }

  /** What the file says. Throws when it is not a JSON object. */
  get content() {
    return (this.#content ??= this.#read())
  }

  /** The `require` the config's plugins and moddle extensions load through. */
  get require() {
    return this.#packages.require
  }

  moddleExtensions() {
    return Object.fromEntries(Object.entries(this.content.moddleExtensions ?? {}).map(([prefix, extension]) => [prefix, this.require(extension)]))
  }

  #read() {
    const value = JSON.parse(readFileSync(this.path, 'utf8'))
    if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('it must be a JSON object')
    return value
  }
}

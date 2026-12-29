import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, isAbsolute, join, relative } from 'node:path'

const requireFromValidator = createRequire(import.meta.url)

/** The lint config of one model, and the packages it names. */
export class LintConfig {
  #requireFromDeck
  #requireFromConfig
  #content

  /**
   * The nearest rc file from the model's folder up to the Git root, else the bundled
   * config. A deck's own rc file stands alone, nothing is merged in.
   * @param {string[]} rcNames  in order of preference per folder
   */
  static of(model, { rcNames, bundled, deck }) {
    return new LintConfig(nearestRc(dirname(model), rcNames, deck) ?? bundled, deck)
  }

  constructor(path, deck) {
    this.path = path
    this.#requireFromDeck = requireIn(deck.dir)
    this.#requireFromConfig = requireIn(dirname(path))
  }

  /** What the file says. Throws when it is not a JSON object. */
  get content() {
    return (this.#content ??= readJsonObject(this.path))
  }

  moddleExtensions() {
    return Object.fromEntries(Object.entries(this.content.moddleExtensions ?? {}).map(([prefix, extension]) => [prefix, this.require(extension)]))
  }

  /**
   * The `require` the config's plugins and moddle extensions load through: a package from
   * the deck, then from the rc file's folder, then from this validator, so a deck only
   * installs what the validator does not bring. A relative path always starts at the rc file.
   */
  get require() {
    return Object.assign((id) => this.#requireFor(id)(id), { resolve: (id) => this.#requireFor(id).resolve(id) })
  }

  #requireFor(id) {
    if (id.startsWith('.') || isAbsolute(id)) return this.#requireFromConfig
    const candidates = [this.#requireFromDeck, this.#requireFromConfig, requireFromValidator]
    return candidates.find((candidate) => canResolve(candidate, id)) ?? this.#requireFromConfig
  }
}

function readJsonObject(path) {
  const value = JSON.parse(readFileSync(path, 'utf8'))
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('it must be a JSON object')
  return value
}

function nearestRc(from, names, deck) {
  const top = searchRoot(from, deck)
  for (let dir = from; ; dir = dirname(dir)) {
    const name = names.find((candidate) => existsSync(join(dir, candidate)))
    if (name) return join(dir, name)
    if (dir === top || dir === dirname(dir)) return null
  }
}

/** Where the search for an rc file ends: the Git root, or the deck's root outside a repository. */
function searchRoot(from, deck) {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.git'))) return dir
    if (dir === dirname(dir)) break
  }
  return relative(deck.root, from).startsWith('..') ? from : deck.root
}

function canResolve(candidate, id) {
  try {
    candidate.resolve(id)
    return true
  } catch {
    return false
  }
}

function requireIn(dir) {
  return createRequire(join(dir, '__placeholder__.js'))
}

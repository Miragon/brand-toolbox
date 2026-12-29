import { existsSync } from 'node:fs'
import path from 'node:path'
import { Deck } from '../deck.mjs'

export const USAGE = `slide-ids - stable ids for the slides of a Slidev deck

  slide-ids [--check | --stamp] [options]

  --stamp            write an id into every slide that has none
  --check            exit 1 if an id is missing, malformed or duplicated
  (neither)          list the deck with its ids

  --entry <file>     the deck entry (default: slides.md, else deck/slides.md)
  --also <glob>      additionally parse files no entry imports, relative to the
                     deck root; repeatable. Supports * and **. Use it when the
                     deck parks a chapter by removing its src: line, so the
                     parked file keeps its ids instead of coming back as new
                     slides for every speaker.
  --help
`

/** What the arguments of one call ask for. Throws on an argument it does not know. */
export class CommandLine {
  #entry
  #also = []

  constructor(argv) {
    this.mode = 'list'
    this.wantsHelp = false
    const rest = [...argv]
    while (rest.length)
      this.#read(rest.shift(), rest)
  }

  /**
   * Where the deck is. Slidev's own default is `slides.md` next to you, which is
   * right when the scripts live in the deck's own workspace; `deck/slides.md`
   * covers the repo that keeps the deck in a subfolder. Anything else says so
   * with --entry.
   */
  get deck() {
    if (this.#entry)
      return new Deck({ entry: path.resolve(this.#entry), also: this.#also })
    const found = ['slides.md', path.join('deck', 'slides.md')].find(candidate => existsSync(path.resolve(candidate)))
    if (!found)
      throw new Error('no deck entry found (looked for slides.md and deck/slides.md). Pass --entry <file>.')
    return new Deck({ entry: path.resolve(found), also: this.#also })
  }

  #read(arg, rest) {
    if (arg === '--stamp' || arg === '--check')
      this.mode = arg.slice(2)
    else if (arg === '--entry')
      this.#entry = rest.shift()
    else if (arg === '--also')
      this.#also.push(rest.shift())
    else if (arg === '--help' || arg === '-h')
      this.wantsHelp = true
    else
      throw new Error(`unknown argument "${arg}"`)
  }
}

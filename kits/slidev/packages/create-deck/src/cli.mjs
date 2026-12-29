import { resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { DeckName } from './deck-name.mjs'
import { Options, USAGE } from './options.mjs'
import { Scaffold } from './scaffold.mjs'
import { Skeleton } from './skeleton.mjs'
import { TargetDirectory } from './target-directory.mjs'
import { CREATE_DECK_VERSION } from './versions.mjs'

/** One call of `create-slidev-deck`. */
export class Cli {
  #options

  constructor(argv) {
    this.#options = new Options(argv)
  }

  /** Resolves to the exit code. */
  async run() {
    if (this.#options.version) {
      console.log(CREATE_DECK_VERSION)
      return 0
    }
    if (this.#options.help || !this.#options.target) {
      console.log(USAGE)
      return this.#options.help ? 0 : 1
    }
    await this.#createDeck()
    return 0
  }

  async #createDeck() {
    const { ref, versions } = this.#options
    const hub = await this.#hub()
    const target = await TargetDirectory.claim(resolve(this.#options.target))
    const name = this.#name.packageName

    console.log(`Scaffolding ${name} from ${Skeleton.sourceOf(ref)} ...`)
    this.#printNextSteps(await new Scaffold({ ref, name, versions, hub }).into(target))
  }

  get #name() {
    return new DeckName(resolve(this.#options.target))
  }

  /** The hub to scaffold too, or undefined for the deck only. */
  async #hub() {
    const { hub = await this.#askForHub(), title = this.#name.title, locale } = this.#options
    return hub ? { slug: this.#name.packageName, title, locale } : undefined
  }

  /** Non-interactive runs get the deck only. */
  async #askForHub() {
    if (!process.stdin.isTTY || !process.stdout.isTTY) return false
    const terminal = createInterface({ input: process.stdin, output: process.stdout })
    try {
      const answer = await terminal.question('Also scaffold a training hub (Netlify site with sign-in page)? [y/N] ')
      return /^y(es)?$/i.test(answer.trim())
    } finally {
      terminal.close()
    }
  }

  #printNextSteps(hubNextSteps) {
    const { target } = this.#options
    console.log(`
Done. Your deck is ready in ${target}

Next steps:
  cd ${target}
  npm install
  npx portless service install   # one-time per machine: HTTPS proxy for the .localhost dev URL
  npm run dev                  # serves at https://${new DeckName(target).packageName}.localhost

Build with 'npm run ${hubNextSteps ? 'build:deck' : 'build'}', check brand guardrails with 'npm run verify'. The deck needs npm: its overrides and workspaces are npm features.`)
    if (hubNextSteps) console.log(hubNextSteps.trimEnd())
  }
}

import { loadConfig } from './config.mjs'
import { Deck } from './deck.mjs'
import { DeckRendering } from './deck-rendering.mjs'
import { DeckSources } from './deck-sources.mjs'
import { RuleRun } from './rule-run.mjs'
import { allRules } from './rules/index.mjs'
import { compat, resolvedToolkitVersion, selfInfo } from './versions.mjs'

/** One run of the validator against the deck in the current working directory. */
export class Validation {
  #options

  /** options: { rendered?: boolean, pages?: string, port?: number, configPath?: string, log?: fn } */
  constructor(options) {
    this.#options = options
  }

  async run() {
    const config = await loadConfig(this.#options.configPath)
    const sources = await DeckSources.of(Deck.current(), { resolveResources: config.needs('missing-resource') })
    const rendering = this.#options.rendered ? await this.#rendering(config).measure() : undefined
    const { results, summary } = RuleRun.of(allRules, config, { sources, measured: rendering?.measured })
    return { results, summary, meta: this.#meta(config, rendering), config }
  }

  #rendering(config) {
    const { port, pages, log } = this.#options
    return new DeckRendering({
      port: port ?? Number(process.env.VERIFY_PORT ?? 3030),
      pages: pages ?? process.env.VERIFY_PAGES,
      // The second, presentation-sized window only when its rule can report.
      compareWindows: config.needs('window-size-independent'),
      log,
    })
  }

  #meta(config, rendering) {
    return {
      validatorVersion: selfInfo().version,
      toolkitVersion: resolvedToolkitVersion(),
      configPath: config.configPath,
      presetNames: config.presetNames,
      rendered: !!this.#options.rendered,
      deckTitle: rendering?.title,
      compat: compat(),
    }
  }
}

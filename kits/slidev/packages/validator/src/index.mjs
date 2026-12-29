/**
 * Programmatic entry point for the Miragon Slidev validator.
 *
 * `validate()` resolves the deck's config, measures the rendered slides (optionally),
 * runs the rules, classifies every violation by severity/override/exception,
 * and returns { results, summary, meta } ready for report.mjs. The CLI
 * (src/cli/) is a thin wrapper over this.
 */

import { loadConfig } from './config.mjs'
import { Deck } from './deck.mjs'
import { DeckSources } from './deck-sources.mjs'
import { runRules, summarize } from './engine.mjs'
import { allRules } from './rules/index.mjs'
import { measureDeck } from './rendered-runner.mjs'
import { selfInfo, resolvedToolkitVersion, compat } from './versions.mjs'

export { loadConfig, ConfigError } from './config.mjs'
export { allRules, sourceRules, renderedRules, ruleById, knownRuleIds, ruleCatalog } from './rules/index.mjs'
export { formatText, toJson } from './report.mjs'
export { selfInfo, resolvedToolkitVersion, compat } from './versions.mjs'

/**
 * Run the validator against the deck in the current working directory.
 * opts: { rendered?: boolean, pages?: string, port?: number, configPath?: string, log?: fn }
 */
export async function validate(opts = {}) {
  const config = await loadConfig(opts.configPath)

  const sources = await DeckSources.of(Deck.current(), { resolveResources: config.needs('missing-resource') })
  const rendering = opts.rendered ? await measureDeck(renderingOptions(opts, config)) : undefined
  const results = runRules(allRules, config, { sources, measured: rendering?.measured })

  const summary = summarize(results)
  const meta = {
    validatorVersion: selfInfo().version,
    toolkitVersion: resolvedToolkitVersion(),
    configPath: config.configPath,
    presetNames: config.presetNames,
    rendered: !!opts.rendered,
    deckTitle: rendering?.title,
    compat: compat(),
  }
  return { results, summary, meta, config }
}

function renderingOptions({ port, pages, log }, config) {
  return {
    port: port ?? Number(process.env.VERIFY_PORT ?? 3030),
    pages: pages ?? process.env.VERIFY_PAGES,
    // The second, presentation-sized window only when its rule can report.
    compareWindows: config.needs('window-size-independent'),
    log,
  }
}

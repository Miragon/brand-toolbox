import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { ChapterResourcesPlugin } from './chapter-resources-plugin.mjs'
import { Folder } from './folder.mjs'
import { Headline } from './headline.mjs'

const VITE_CONFIGS = ['js', 'mjs', 'ts', 'cjs', 'mts', 'cts'].map((extension) => `vite.config.${extension}`)

/**
 * The `/resources/…` paths a deck serves. The deck's own Vite plugin decides which file
 * gets which path, and that differs between decks, so it writes them to a temporary
 * folder here exactly as it does in the build.
 */
export class ServedResources {
  #paths

  static async of(deck) {
    const { pluginName } = ChapterResourcesPlugin
    const configPath = VITE_CONFIGS.map((name) => join(deck.dir, name)).find((path) => existsSync(path))
    if (!configPath) return ServedResources.unknown(`the deck has no Vite config with the plugin ${pluginName}`)
    const configFile = deck.relative(configPath)
    let step = 'load the Vite config'
    try {
      const plugin = await ChapterResourcesPlugin.in(configPath)
      if (!plugin) return ServedResources.unknown(`${configFile} has no plugin ${pluginName}`)
      step = `run the plugin ${pluginName}`
      return new ServedResources([...(await plugin.urlsFor(deck)), ...this.#publicResources(deck)])
    } catch (err) {
      return new ServedResources([], { failure: { file: configFile, message: `cannot ${step}: ${new Headline(err)}` } })
    }
  }

  /** Slidev serves `public/` at the root, so a file can also reach `/resources/…` from there. */
  static #publicResources(deck) {
    return new Folder(join(deck.dir, 'public'), { skipDirs: new Set() }).urls.filter((url) => url.startsWith('/resources/'))
  }

  /** The deck does not say which resources it serves. */
  static unknown(reason) {
    return new ServedResources([], { unknownBecause: reason })
  }

  /**
   * @param {string[]} paths
   * @param {object} [unresolved]
   * @param {string} [unresolved.unknownBecause]  why the deck does not say what it serves
   * @param {{ file: string, message: string }} [unresolved.failure]  what broke in the config that would say it
   */
  constructor(paths, { unknownBecause = null, failure = null } = {}) {
    this.#paths = new Set(paths)
    this.unknownBecause = unknownBecause
    this.failure = failure
  }

  /** Compares names, not files, so a wrong upper or lower case also counts as missing on macOS. */
  has(path) {
    return this.#paths.has(path)
  }
}

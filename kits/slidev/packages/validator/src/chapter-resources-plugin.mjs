import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Folder } from './folder.mjs'

/** The Vite plugin of a deck that serves its chapters' files below `/resources/`. */
export class ChapterResourcesPlugin {
  static pluginName = 'miragon-chapter-resources'

  #plugin

  /** The plugin a Vite config lists, or null. Runs the config file. */
  static async in(configPath) {
    const { default: exported } = await import(pathToFileURL(configPath).href)
    const config = await (typeof exported === 'function' ? exported({ command: 'build', mode: 'production' }) : exported)
    const plugin = [config?.plugins].flat(Infinity).find((candidate) => candidate?.name === this.pluginName)
    return plugin ? new ChapterResourcesPlugin(plugin) : null
  }

  constructor(plugin) {
    this.#plugin = plugin
  }

  /** The URLs of the files it adds to a build of the deck, written to a temporary folder. */
  async urlsFor(deck) {
    const outDir = mkdtempSync(join(tmpdir(), 'slidev-validator-resources-'))
    try {
      await this.#plugin.configResolved({ root: deck.dir, build: { outDir } })
      await this.#plugin.writeBundle()
      return new Folder(outDir, { skipDirs: new Set() }).urls
    } finally {
      rmSync(outDir, { recursive: true })
    }
  }
}

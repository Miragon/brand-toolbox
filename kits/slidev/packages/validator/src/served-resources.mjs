import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { filesBelow } from './file-tree.mjs'

const PLUGIN = 'miragon-chapter-resources'
const VITE_CONFIGS = ['js', 'mjs', 'ts', 'cjs', 'mts', 'cts'].map((extension) => `vite.config.${extension}`)

/**
 * The `/resources/…` paths a deck serves. The deck's own Vite plugin decides which file
 * gets which path, and that differs between decks, so it writes them to a temporary
 * folder here exactly as it does in the build.
 */
export class ServedResources {
  #paths

  static async of(deck) {
    const configPath = VITE_CONFIGS.map((name) => join(deck.dir, name)).find((path) => existsSync(path))
    if (!configPath) return ServedResources.unknown(`the deck has no Vite config with the plugin ${PLUGIN}`)
    const configName = deck.relative(configPath)
    try {
      const plugin = await loadPlugin(configPath)
      if (!plugin) return ServedResources.unknown(`${configName} has no plugin ${PLUGIN}`)
      return new ServedResources([...writtenBy(plugin, deck), ...publicResources(deck)])
    } catch (err) {
      return ServedResources.unknown(`cannot run the plugin ${PLUGIN} of ${configName}: ${err.message.split('\n')[0]}`)
    }
  }

  static unknown(reason) {
    return new ServedResources([], reason)
  }

  constructor(paths, unknownBecause = null) {
    this.#paths = new Set(paths)
    this.unknownBecause = unknownBecause
  }

  /** Compares names, not files, so a wrong upper or lower case also counts as missing on macOS. */
  has(path) {
    return this.#paths.has(path)
  }
}

async function loadPlugin(configPath) {
  const { default: config } = await import(pathToFileURL(configPath).href)
  return [config?.plugins].flat(Infinity).find((plugin) => plugin?.name === PLUGIN)
}

function writtenBy(plugin, deck) {
  const outDir = mkdtempSync(join(tmpdir(), 'slidev-validator-resources-'))
  try {
    plugin.configResolved({ root: deck.dir, build: { outDir } })
    plugin.writeBundle()
    return urlsBelow(outDir)
  } finally {
    rmSync(outDir, { recursive: true })
  }
}

/** Slidev serves `public/` at the root, so a file can also reach `/resources/…` from there. */
function publicResources(deck) {
  return urlsBelow(join(deck.dir, 'public')).filter((url) => url.startsWith('/resources/'))
}

function urlsBelow(dir) {
  return filesBelow(dir, { skipDirs: new Set() }).map((file) => `/${relative(dir, file).split(sep).join('/')}`)
}

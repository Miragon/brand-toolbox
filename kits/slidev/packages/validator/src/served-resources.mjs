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
    const configFile = deck.relative(configPath)
    let step = 'load the Vite config'
    try {
      const plugin = await loadPlugin(configPath)
      if (!plugin) return ServedResources.unknown(`${configFile} has no plugin ${PLUGIN}`)
      step = `run the plugin ${PLUGIN}`
      return new ServedResources([...(await writtenBy(plugin, deck)), ...publicResources(deck)])
    } catch (err) {
      const reason = String(err?.message ?? err).split('\n')[0]
      return new ServedResources([], { failure: { file: configFile, message: `cannot ${step}: ${reason}` } })
    }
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

async function loadPlugin(configPath) {
  const { default: exported } = await import(pathToFileURL(configPath).href)
  const config = await (typeof exported === 'function' ? exported({ command: 'build', mode: 'production' }) : exported)
  return [config?.plugins].flat(Infinity).find((plugin) => plugin?.name === PLUGIN)
}

async function writtenBy(plugin, deck) {
  const outDir = mkdtempSync(join(tmpdir(), 'slidev-validator-resources-'))
  try {
    await plugin.configResolved({ root: deck.dir, build: { outDir } })
    await plugin.writeBundle()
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

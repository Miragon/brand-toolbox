import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Deck } from '../deck.mjs'
import { ConfigError } from './config-error.mjs'
import { ConfigPlace } from './config-place.mjs'
import { Override } from './override.mjs'
import { Preset } from './preset.mjs'
import { RuleException } from './rule-exception.mjs'
import { ValidatorConfig } from './validator-config.mjs'

const CONFIG_NAMES = ['slidev-validator.config.mjs', 'slidev-validator.config.js']
const DEFAULT_CONFIG = { extends: ['@miragon/slidev-validator/recommended'] }

/** The deck's config file, or the default config when the deck ships none. */
export class ConfigFile {
  #path
  #raw

  /** The file at the explicit path, else the one in the deck's root. */
  static async load(explicitPath) {
    const path = explicitPath ? ConfigFile.#existing(explicitPath) : ConfigFile.#inDeckRoot()
    return new ConfigFile(path, path ? await ConfigFile.#read(path) : DEFAULT_CONFIG)
  }

  static #existing(explicitPath) {
    const path = resolve(explicitPath)
    if (!existsSync(path)) throw new ConfigError(`Config file not found: ${explicitPath}`)
    return path
  }

  static #inDeckRoot() {
    return CONFIG_NAMES.map((name) => join(Deck.current().root, name)).find((path) => existsSync(path)) ?? null
  }

  static async #read(path) {
    const mod = await import(pathToFileURL(path).href)
    const raw = mod.default ?? mod
    if (typeof raw !== 'object' || raw === null) throw new ConfigError(`${path} must default-export a config object.`)
    return raw
  }

  constructor(path, raw) {
    this.#path = path
    this.#raw = raw
  }

  /** The config with its presets resolved. Throws a ConfigError on the first mistake. */
  async resolve() {
    const presets = await this.#presets()
    return new ValidatorConfig({
      configPath: this.#path,
      presetNames: presets.map(({ name }) => name),
      base: Object.assign({}, ...presets.map(({ rules }) => rules), this.#ownRules()),
      overrides: this.#list('overrides').map((entry, index) => Override.parse(entry, index)),
      exceptions: this.#list('exceptions').map((entry, index) => RuleException.parse(entry, index)),
      raw: this.#raw,
    })
  }

  async #presets() {
    const configDir = this.#path ? dirname(this.#path) : Deck.current().root
    const presets = []
    for (const spec of this.#list('extends', 'an array of preset specifiers')) presets.push(await Preset.resolve(spec, configDir))
    return presets
  }

  #ownRules() {
    const rules = this.#raw.rules ?? {}
    if (typeof rules !== 'object') throw new ConfigError('"rules" must be an object of ruleId → severity.')
    for (const [id, severity] of Object.entries(rules)) {
      new ConfigPlace('"rules"').ruleId(id)
      new ConfigPlace(`rule "${id}"`).severity(severity)
    }
    return rules
  }

  #list(key, expected = 'an array') {
    const list = this.#raw[key] ?? []
    if (!Array.isArray(list)) throw new ConfigError(`"${key}" must be ${expected}.`)
    return list
  }
}

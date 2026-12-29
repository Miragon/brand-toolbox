import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ConfigError } from './config-error.mjs'

const BUNDLED = {
  '@miragon/slidev-validator/recommended': () => import('../presets/recommended.mjs'),
  '@miragon/slidev-validator/required': () => import('../presets/required.mjs'),
}

/** What one `extends` entry brings: a name for the report and the severities of its rules. */
export class Preset {
  /** `spec` is a bundled preset, a package, or a path relative to the config file. */
  static async resolve(spec, configDir) {
    const module = BUNDLED[spec] ? await BUNDLED[spec]() : await Preset.#import(spec, configDir)
    const preset = module.default ?? module
    if (!preset || typeof preset.rules !== 'object') throw new ConfigError(`extends "${spec}" does not export a { rules } object`)
    return new Preset(preset.name ?? spec, preset.rules)
  }

  static async #import(spec, configDir) {
    try {
      return await import(spec.startsWith('.') ? pathToFileURL(resolve(configDir, spec)).href : spec)
    } catch (err) {
      throw new ConfigError(`Could not resolve extends "${spec}": ${err.message}`)
    }
  }

  constructor(name, rules) {
    this.name = name
    this.rules = rules
  }
}

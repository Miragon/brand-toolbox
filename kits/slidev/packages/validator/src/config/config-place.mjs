import { Glob } from '../glob.mjs'
import { knownRuleIds } from '../rules/index.mjs'
import { ConfigError } from './config-error.mjs'

const SEVERITIES = new Set(['off', 'warn', 'error'])

/** A place in the config file. It refuses a wrong value there and names itself in the message. */
export class ConfigPlace {
  #where

  constructor(where) {
    this.#where = where
  }

  severity(value) {
    if (!SEVERITIES.has(value)) throw new ConfigError(`Invalid severity ${JSON.stringify(value)} for ${this.#where}. Use 'off', 'warn', or 'error'.`)
    return value
  }

  ruleId(value) {
    if (!knownRuleIds().has(value)) throw new ConfigError(`Unknown rule id "${value}" in ${this.#where}. It is not a known validator rule.`)
    return value
  }

  globs(value) {
    if (!Array.isArray(value) || !value.length) throw new ConfigError(`${this.#where} needs a non-empty "files" array of globs.`)
    for (const glob of value) this.#refuseInvalidGlob(glob)
    return value
  }

  #refuseInvalidGlob(glob) {
    if (typeof glob !== 'string') throw new ConfigError(`${this.#where} has a non-string glob: ${JSON.stringify(glob)}`)
    try {
      new Glob(glob)
    } catch (err) {
      throw new ConfigError(`${this.#where} has an invalid glob "${glob}": ${err.message}`)
    }
  }
}

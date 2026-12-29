import { knownRuleIds } from '../rules/index.mjs'
import { globToRegExp } from '../glob.mjs'
import { ConfigError } from './config-error.mjs'

const SEVERITIES = new Set(['off', 'warn', 'error'])

export function assertSeverity(severity, where) {
  if (!SEVERITIES.has(severity)) {
    throw new ConfigError(`Invalid severity ${JSON.stringify(severity)} for ${where}. Use 'off', 'warn', or 'error'.`)
  }
}

export function assertKnownRule(id, where) {
  if (!knownRuleIds().has(id)) {
    throw new ConfigError(`Unknown rule id "${id}" in ${where}. It is not a known validator rule.`)
  }
}

export function assertGlobs(globs, where) {
  if (!Array.isArray(globs) || !globs.length) throw new ConfigError(`${where} needs a non-empty "files" array of globs.`)
  for (const glob of globs) {
    if (typeof glob !== 'string') throw new ConfigError(`${where} has a non-string glob: ${JSON.stringify(glob)}`)
    try {
      globToRegExp(glob)
    } catch (err) {
      throw new ConfigError(`${where} has an invalid glob "${glob}": ${err.message}`)
    }
  }
}

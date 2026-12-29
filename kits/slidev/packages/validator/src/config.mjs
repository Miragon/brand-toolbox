/**
 * Loads the deck's config — ESLint/tsconfig-shaped.
 *
 *   export default {
 *     extends: ['@miragon/slidev-validator/recommended'],
 *     rules:   { 'no-em-dash': 'error', 'slide-number-overlap': 'off' },
 *     overrides: [{ files: ['deck/chapter/99-legacy/**'], rules: { 'element-overflow': 'off' } }],
 *     exceptions: [{ rule: 'card-white', files: ['deck/chapter/07-*\/**'], reason: '…', ticket: 'ABC-1', expires: '2026-12-31' }],
 *   }
 *
 * Severities: 'off' | 'warn' | 'error'. Invalid rule ids, severities, globs and
 * malformed exceptions fail loudly with a ConfigError, and so does a rule marked
 * `required` that is set below 'error' (see config/validator-config.mjs).
 */

import { existsSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { assertKnownRule, assertSeverity } from './config/assertions.mjs'
import { ConfigError } from './config/config-error.mjs'
import { Override } from './config/override.mjs'
import { RuleException } from './config/rule-exception.mjs'
import { ValidatorConfig } from './config/validator-config.mjs'
import { Deck } from './deck.mjs'

export { ConfigError }

const CONFIG_NAMES = ['slidev-validator.config.mjs', 'slidev-validator.config.js']
const DEFAULT_CONFIG = { extends: ['@miragon/slidev-validator/recommended'] }

/** Locate the deck's config file (explicit path wins), or null if none exists. */
export function findConfigFile(explicit) {
  if (explicit) {
    const path = resolve(explicit)
    if (!existsSync(path)) throw new ConfigError(`Config file not found: ${explicit}`)
    return path
  }
  return CONFIG_NAMES.map((name) => join(Deck.current().root, name)).find((path) => existsSync(path)) ?? null
}

async function readConfigFile(path) {
  const mod = await import(pathToFileURL(path).href)
  const raw = mod.default ?? mod
  if (typeof raw !== 'object' || raw === null) throw new ConfigError(`${path} must default-export a config object.`)
  return raw
}

/** A preset/extends module resolved to its `{ rules }` map. */
async function importExtends(spec, configDir) {
  if (spec === '@miragon/slidev-validator/recommended') return (await import('./presets/recommended.mjs')).default
  if (spec === '@miragon/slidev-validator/required') return (await import('./presets/required.mjs')).default
  const url = spec.startsWith('.') ? pathToFileURL(resolve(configDir, spec)).href : spec
  let mod
  try {
    mod = await import(url)
  } catch (err) {
    throw new ConfigError(`Could not resolve extends "${spec}": ${err.message}`)
  }
  const preset = mod.default ?? mod
  if (!preset || typeof preset.rules !== 'object') {
    throw new ConfigError(`extends "${spec}" does not export a { rules } object`)
  }
  return preset
}

function listIn(raw, key, expected = 'an array') {
  const list = raw[key] ?? []
  if (!Array.isArray(list)) throw new ConfigError(`"${key}" must be ${expected}.`)
  return list
}

/**
 * Load and fully validate the deck's config. Applies the default (extends
 * recommended) when the deck ships no config file.
 */
export async function loadConfig(explicitPath) {
  const configPath = findConfigFile(explicitPath)
  const raw = configPath ? await readConfigFile(configPath) : DEFAULT_CONFIG
  const configDir = configPath ? dirname(configPath) : Deck.current().root

  const base = {}
  const presetNames = []
  for (const spec of listIn(raw, 'extends', 'an array of preset specifiers')) {
    const preset = await importExtends(spec, configDir)
    presetNames.push(preset.name ?? spec)
    Object.assign(base, preset.rules)
  }
  const rules = raw.rules ?? {}
  if (typeof rules !== 'object') throw new ConfigError('"rules" must be an object of ruleId → severity.')
  for (const [id, severity] of Object.entries(rules)) {
    assertKnownRule(id, '"rules"')
    assertSeverity(severity, `rule "${id}"`)
    base[id] = severity
  }

  const overrides = listIn(raw, 'overrides').map((entry, index) => Override.parse(entry, index))
  const exceptions = listIn(raw, 'exceptions').map((entry, index) => RuleException.parse(entry, index))
  return new ValidatorConfig({ configPath, presetNames, base, overrides, exceptions, raw })
}

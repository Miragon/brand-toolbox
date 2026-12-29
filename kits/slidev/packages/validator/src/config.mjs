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

import { ConfigFile } from './config/config-file.mjs'

export { ConfigError } from './config/config-error.mjs'

/**
 * Load and fully validate the deck's config. Applies the default (extends
 * recommended) when the deck ships no config file.
 */
export async function loadConfig(explicitPath) {
  const file = await ConfigFile.load(explicitPath)
  return file.resolve()
}

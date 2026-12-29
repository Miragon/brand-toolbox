/**
 * Version + compatibility resolution.
 *
 * The validator declares a peerDependency range on `@miragon/slidev-toolkit`
 * (package.json). The rules encode brand invariants that must match the theme, and
 * `sanctioned-layout` reads the theme's installed layouts — so a validator run must
 * know which toolkit it is validating against and warn when the pair is out of
 * range. `VersionRange` covers the simple ranges we ship (">=1.15.0 <2").
 */

import { Deck } from './deck.mjs'
import { Toolkit } from './toolkit.mjs'
import { ValidatorPackage } from './versions/validator-package.mjs'

/** This validator's own version + declared toolkit peer range. */
export function selfInfo() {
  const { version, toolkitRange } = new ValidatorPackage()
  return { version, toolkitRange }
}

/** The version of the toolkit the deck uses, or null. */
export function resolvedToolkitVersion() {
  return new Toolkit(Deck.current()).version
}

/** { ok, installed, range } describing toolkit ↔ validator compatibility. */
export function compat() {
  return new ValidatorPackage().compatibilityWith(new Toolkit(Deck.current()))
}

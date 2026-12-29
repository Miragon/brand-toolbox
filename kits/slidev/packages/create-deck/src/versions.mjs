import { readFileSync } from 'node:fs'

const SELF = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

export const CREATE_DECK_VERSION = SELF.version

/**
 * The versions written into the generated package.json: this package's own pinned
 * devDependencies, so Dependabot keeps the defaults current and a given
 * create-slidev-deck version emits a byte-identical deck.
 */
export const PINNED_VERSIONS = {
  toolkit: SELF.devDependencies['@miragon/slidev-toolkit'],
  validator: SELF.devDependencies['@miragon/slidev-validator'],
  speakerProfiles: SELF.devDependencies['@miragon/slidev-speaker-profiles'],
}

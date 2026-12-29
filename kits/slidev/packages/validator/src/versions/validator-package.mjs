import { readFileSync } from 'node:fs'
import { VersionRange } from './version-range.mjs'

const MANIFEST = new URL('../../package.json', import.meta.url)

/** This validator as npm knows it. */
export class ValidatorPackage {
  #manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))

  get version() {
    return this.#manifest.version
  }

  /** The toolkit versions it supports. */
  get toolkitRange() {
    return this.#manifest.peerDependencies?.['@miragon/slidev-toolkit'] ?? '*'
  }

  compatibilityWith(toolkit) {
    const installed = toolkit.version
    return { ok: installed ? new VersionRange(this.toolkitRange).includes(installed) : false, installed, range: this.toolkitRange }
  }
}

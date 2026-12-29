import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

/**
 * The `@miragon/slidev-toolkit` a deck uses: the one installed for it, or the in-repo
 * source, so the template monorepo verifies itself.
 */
export class Toolkit {
  constructor(deck) {
    try {
      this.dir = dirname(createRequire(join(deck.root, 'package.json')).resolve('@miragon/slidev-toolkit/package.json'))
    } catch {
      this.dir = join(deck.root, 'packages', 'toolkit')
    }
  }

  /** Its version, or null when the deck has no toolkit. */
  get version() {
    try {
      return JSON.parse(readFileSync(join(this.dir, 'package.json'), 'utf8')).version
    } catch {
      return null
    }
  }

  get layoutsDir() {
    return join(this.dir, 'layouts')
  }

  get safeAreasFile() {
    return join(this.dir, 'global', 'safe-areas.json')
  }
}

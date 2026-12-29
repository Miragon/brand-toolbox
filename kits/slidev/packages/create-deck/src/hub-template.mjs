import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'

/**
 * The `hub-template` command, the latest from npm: no dependency ties create-slidev-deck
 * to a hub-template version, so the slidev and hub kits are released separately.
 * CREATE_DECK_HUB_TEMPLATE names a local package instead.
 */
export class HubTemplate {
  #command

  constructor() {
    const local = process.env.CREATE_DECK_HUB_TEMPLATE
    this.#command = local ? [process.execPath, join(resolve(local), 'bin', 'hub-template.mjs')] : ['npx', '--yes', '@miragon/hub-template@latest']
  }

  /** Add the training hub to the deck in `dir`. Returns the next steps the command prints. */
  init(dir, { slug, title, locale }) {
    const [program, ...args] = this.#command
    const init = ['init', '--slug', slug, '--title', title, '--locale', locale]
    return execFileSync(program, [...args, ...init], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
  }
}

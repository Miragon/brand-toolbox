import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'

/**
 * Add the training hub to the deck in `target` with `hub-template init`, the latest
 * from npm: no dependency ties create-slidev-deck to a hub-template version, so
 * the slidev and hub kits are released separately. Returns the next steps it prints.
 */
export function addHub(target, { slug, title, locale }) {
  const local = process.env.CREATE_DECK_HUB_TEMPLATE
  const [command, ...hubTemplate] = local
    ? [process.execPath, join(resolve(local), 'bin', 'hub-template.mjs')]
    : ['npx', '--yes', '@miragon/hub-template@latest']
  const init = ['init', '--slug', slug, '--title', title, '--locale', locale]
  return execFileSync(command, [...hubTemplate, ...init], { cwd: target, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
}

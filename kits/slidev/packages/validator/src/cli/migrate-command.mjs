import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { InitCommand } from './init-command.mjs'

const SCRIPTS = { verify: 'slidev-validator --rendered', 'verify:source': 'slidev-validator', 'verify:ci': 'slidev-validator' }
const SUPERSEDED_DEPENDENCIES = ['@playwright/test', 'playwright-chromium']

/** `migrate`: adopt the validator in an existing (statically-copied) deck: config + scripts. */
export class MigrateCommand {
  run() {
    new InitCommand().run()
    const manifestPath = join(process.cwd(), 'package.json')
    if (!existsSync(manifestPath)) {
      console.log('No package.json here — skipping script migration.')
      return 0
    }
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    const changes = [...this.#replaceScripts(manifest), ...this.#dropDependencies(manifest), ...this.#remindOfValidator(manifest)]
    if (changes.length) {
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
      console.log('Updated package.json:')
      console.log(changes.join('\n'))
    }
    if (existsSync(join(process.cwd(), 'verify'))) {
      console.log('You can now delete the old, statically-copied verify/ folder — the validator supersedes it.')
    }
    return 0
  }

  #replaceScripts(manifest) {
    manifest.scripts ??= {}
    const isReplaceable = (script) => script === undefined || script.includes('playwright') || script.includes('verify/')
    const replaced = Object.entries(SCRIPTS).filter(([name]) => isReplaceable(manifest.scripts[name]))
    Object.assign(manifest.scripts, Object.fromEntries(replaced))
    return replaced.map(([name, script]) => `  scripts.${name} → ${script}`)
  }

  #dropDependencies(manifest) {
    const dropped = SUPERSEDED_DEPENDENCIES.filter((name) => manifest.devDependencies?.[name])
    for (const name of dropped) delete manifest.devDependencies[name]
    return dropped.map((name) => `  removed devDependency ${name} (now transitive via @miragon/slidev-validator)`)
  }

  #remindOfValidator(manifest) {
    if (manifest.devDependencies?.['@miragon/slidev-validator']) return []
    return ['  NOTE: add "@miragon/slidev-validator" to devDependencies (pin an exact version) and run npm install']
  }
}

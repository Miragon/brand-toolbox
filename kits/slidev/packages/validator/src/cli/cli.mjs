import { parseArgs } from 'node:util'
import { resolvedToolkitVersion, selfInfo } from '../index.mjs'
import { InitCommand } from './init-command.mjs'
import { MigrateCommand } from './migrate-command.mjs'
import { RulesCommand } from './rules-command.mjs'
import { RunCommand } from './run-command.mjs'

const OPTIONS = {
  rendered: { type: 'boolean' },
  entry: { type: 'string' },
  pages: { type: 'string' },
  port: { type: 'string' },
  format: { type: 'string' },
  config: { type: 'string' },
  'max-warnings': { type: 'string' },
  version: { type: 'boolean', short: 'v' },
  help: { type: 'boolean', short: 'h' },
}

const USAGE = `Usage: slidev-validator [command] [options]

Commands:
  (default)                run the validator over the deck (source rules)
  init                     write a starter slidev-validator.config.mjs
  migrate                  adopt the validator in an existing deck (config + scripts)
  rules                    list every rule id, type, category, and default severity

Options:
  --rendered               also run the rendered (browser) checks
  --entry <file>           the deck's entry file (default deck/slides.md)
  --pages "4-6"            limit the rendered run to some slides ("2,5,9" or "4-6")
  --port <n>               dev-server port for the rendered run (default 3030)
  --format json            machine-readable report
  --config <path>          use a specific config file
  --max-warnings <n>       fail if warnings exceed <n> (default: unlimited)
  -v, --version            print versions
  -h, --help               show this help`

/** Picks the command the arguments name. A command's `run(options)` returns the exit code. */
export class Cli {
  #commands = new Map([
    ['run', new RunCommand()],
    ['init', new InitCommand()],
    ['migrate', new MigrateCommand()],
    ['rules', new RulesCommand()],
  ])

  async run(args) {
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options: OPTIONS })
    if (values.help) return this.#printUsage(0)
    if (values.version) return this.#printVersions()
    const name = positionals[0] || 'run'
    const command = this.#commands.get(name)
    if (command) return command.run(values)
    console.error(`Unknown command: ${name}\n`)
    return this.#printUsage(2)
  }

  #printUsage(exitCode) {
    console.log(USAGE)
    return exitCode
  }

  #printVersions() {
    console.log(`@miragon/slidev-validator ${selfInfo().version}`)
    console.log(`@miragon/slidev-toolkit    ${resolvedToolkitVersion() ?? 'unresolved'}`)
    return 0
  }
}

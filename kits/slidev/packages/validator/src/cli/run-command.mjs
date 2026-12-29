import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { ConfigError, validate } from '../index.mjs'
import { JsonReporter } from '../reporters/json-reporter.mjs'
import { TextReporter } from '../reporters/text-reporter.mjs'

/** The default command: validate the deck and print the report. */
export class RunCommand {
  async run(options) {
    if (options.entry) {
      if (!existsSync(resolve(options.entry))) {
        console.error(`Deck entry not found: ${options.entry}`)
        return 2
      }
      process.env.SLIDEV_VALIDATOR_ENTRY = resolve(options.entry)
    }
    try {
      return await this.#validate(options)
    } catch (err) {
      if (!(err instanceof ConfigError)) throw err
      console.error(`Config error: ${err.message}`)
      return 2
    }
  }

  async #validate(options) {
    const report = await validate({
      rendered: !!options.rendered,
      pages: options.pages,
      port: options.port ? Number(options.port) : undefined,
      configPath: options.config,
      log: (message) => console.error(message),
    })
    const reporter = options.format === 'json' ? new JsonReporter() : new TextReporter()
    console.log(reporter.render(report))

    const maxWarnings = options['max-warnings'] !== undefined ? Number(options['max-warnings']) : Infinity
    const tooManyWarnings = report.summary.warnCount > maxWarnings
    if (tooManyWarnings) console.error(`\n${report.summary.warnCount} warning(s) exceed --max-warnings ${maxWarnings}.`)
    return report.summary.failed || tooManyWarnings ? 1 : 0
  }
}

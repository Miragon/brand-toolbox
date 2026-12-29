import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Headline } from '../headline.mjs'
import { LintConfig } from './lint-config.mjs'
import { Unlintable } from './unlintable.mjs'

/**
 * Lints the deck's models of one language. Every report of the linter becomes a finding,
 * whatever its category. Subclasses name the linter, its config files and its parser.
 */
export class ModelLinter {
  #deck
  #Linter
  #NodeResolver
  #bundledConfig

  constructor(deck, { Linter, NodeResolver, bundledConfig }) {
    this.#deck = deck
    this.#Linter = Linter
    this.#NodeResolver = NodeResolver
    this.#bundledConfig = fileURLToPath(new URL(`../../config/${bundledConfig}`, import.meta.url))
  }

  /** The names of the rc files that can configure this model, preferred one first. */
  rcNames() {
    throw new Error(`${this.constructor.name} must implement rcNames(xml)`)
  }

  createModdle() {
    throw new Error(`${this.constructor.name} must implement createModdle(extensions)`)
  }

  /** The findings of every given model, as `{ file, message }` violations. */
  async lint(files) {
    const findings = []
    for (const file of files) {
      const messages = await this.#lintModel(file)
      findings.push(...messages.map((message) => ({ file: this.#deck.relative(file), message })))
    }
    return findings
  }

  async #lintModel(file) {
    const messages = []
    try {
      const xml = await Unlintable.ifThrows('cannot read the model', () => readFileSync(file, 'utf8'))
      const config = LintConfig.of(file, { rcNames: this.rcNames(xml), bundled: this.#bundledConfig, deck: this.#deck })
      const badConfig = `cannot use the lint config ${this.#deck.relative(config.path)}`
      const moddle = await Unlintable.ifThrows(badConfig, () => this.createModdle(config.moddleExtensions()))
      const model = await Unlintable.ifThrows('cannot parse the model', () => moddle.fromXML(xml))
      messages.push(...(model.warnings ?? []).map((warning) => this.#describe({ id: warning.element?.id, message: `import warning: ${new Headline(warning)}` })))
      messages.push(...(await Unlintable.ifThrows(badConfig, () => this.#report(model, config))))
    } catch (err) {
      if (!(err instanceof Unlintable)) throw err
      messages.push(err.message)
    }
    return messages
  }

  async #report(model, config) {
    const linter = new this.#Linter({ config: config.content, resolver: new this.#NodeResolver({ require: config.require }) })
    const reports = await linter.lint(model.rootElement)
    return Object.entries(reports).flatMap(([rule, found]) => found.map((report) => this.#describe(report, rule)))
  }

  #describe({ id, message }, rule) {
    return `${id ? `${id}: ` : ''}${message}${rule ? ` (${rule})` : ''}`
  }
}

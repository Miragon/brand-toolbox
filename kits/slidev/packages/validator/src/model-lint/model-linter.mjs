import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { LintConfig } from './lint-config.mjs'

const require = createRequire(import.meta.url)

/** Something keeps the model from being linted. That is a finding too: no model is skipped silently. */
class Unlintable extends Error {}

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
      const xml = await orUnlintable('cannot read the model', () => readFileSync(file, 'utf8'))
      const config = LintConfig.of(file, { rcNames: this.rcNames(xml), bundled: this.#bundledConfig, deck: this.#deck })
      const badConfig = `cannot use the lint config ${this.#deck.relative(config.path)}`
      const moddle = await orUnlintable(badConfig, () => this.createModdle(config.moddleExtensions()))
      const model = await orUnlintable('cannot parse the model', () => moddle.fromXML(xml))
      messages.push(...(model.warnings ?? []).map((warning) => describe({ id: warning.element?.id, message: `import warning: ${firstLine(warning)}` })))
      messages.push(...(await orUnlintable(badConfig, () => this.#report(model, config))))
    } catch (err) {
      if (!(err instanceof Unlintable)) throw err
      messages.push(err.message)
    }
    return messages
  }

  async #report(model, config) {
    const linter = new this.#Linter({ config: config.content, resolver: new this.#NodeResolver({ require: config.require }) })
    const reports = await linter.lint(model.rootElement)
    return Object.entries(reports).flatMap(([rule, found]) => found.map((report) => describe(report, rule)))
  }
}

async function orUnlintable(problem, step) {
  try {
    return await step()
  } catch (err) {
    throw new Unlintable(`${problem}: ${firstLine(err)}`)
  }
}

function describe({ id, message }, rule) {
  return `${id ? `${id}: ` : ''}${message}${rule ? ` (${rule})` : ''}`
}

function firstLine(err) {
  return String(err?.message ?? err).split('\n')[0]
}

/** Load a linter's own dependency, so parser and linter stay on versions that belong together. */
export function requireFrom(owner, id) {
  return createRequire(require.resolve(owner))(id)
}

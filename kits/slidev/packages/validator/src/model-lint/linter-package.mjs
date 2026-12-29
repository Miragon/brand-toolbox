import { createRequire } from 'node:module'

const requireFromValidator = createRequire(import.meta.url)

/** An installed linter. */
export class LinterPackage {
  #require

  constructor(name) {
    this.#require = createRequire(requireFromValidator.resolve(name))
  }

  /** Load the linter's own dependency, so parser and linter stay on versions that belong together. */
  dependency(id) {
    return this.#require(id)
  }
}

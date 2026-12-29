import { Rule } from './rule.mjs'

/**
 * A check on the measured slides of a rendered run. `consumes` names the measurement it
 * judges (see `SlideMeasurer`). Subclasses implement `evaluate(measurement, { slide, file })`,
 * which returns the slide's violations.
 */
export class RenderedRule extends Rule {
  constructor({ consumes = 'metrics', ...metadata }) {
    super({ ...metadata, type: 'rendered' })
    this.consumes = consumes
  }

  skipReason({ measured }) {
    return measured ? null : 'rendered checks not run (pass --rendered)'
  }

  outcome({ measured }) {
    return measured.flatMap(({ slide, file, [this.consumes]: measurement }) => (measurement ? this.evaluate(measurement, { slide, file }) : []))
  }

  evaluate() {
    throw new Error(`${this.id} must implement evaluate(measurement, { slide, file })`)
  }
}

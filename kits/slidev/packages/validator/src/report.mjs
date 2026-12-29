/** The report of a run, for callers of the package. */

import { JsonReporter } from './reporters/json-reporter.mjs'
import { TextReporter } from './reporters/text-reporter.mjs'

/** The plain-text report as a string. */
export function formatText(report) {
  return new TextReporter().render(report)
}

/** The machine-readable report as an object. */
export function toJson(report) {
  return new JsonReporter().toObject(report)
}

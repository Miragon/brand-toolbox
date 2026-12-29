/** The report of a run, through one reporter per `--format`. A reporter's `render(report)` returns the text to print. */

import { JsonReporter } from './reporters/json-reporter.mjs'
import { TextReporter } from './reporters/text-reporter.mjs'

const text = new TextReporter()
const json = new JsonReporter()

export const reporterFor = (format) => (format === 'json' ? json : text)

/** The plain-text report as a string. */
export const formatText = (report) => text.render(report)

/** The machine-readable report as an object. */
export const toJson = (report) => json.toObject(report)

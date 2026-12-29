import { SemanticVersion } from './semantic-version.mjs'

const COMPARATOR = /^(>=|<=|>|<|=)?\s*v?(\d+(?:\.\d+){0,2})/

const HOLDS = {
  '>=': (order) => order >= 0,
  '<=': (order) => order <= 0,
  '>': (order) => order > 0,
  '<': (order) => order < 0,
  '=': (order) => order === 0,
}

/** A range of space-separated comparators (>=, >, <=, <, =), all of which have to hold. */
export class VersionRange {
  #range

  constructor(range) {
    this.#range = range
  }

  includes(version) {
    if (!this.#range || this.#range === '*') return true
    const parsed = SemanticVersion.parse(version)
    return parsed !== null && this.#range.trim().split(/\s+/).every((comparator) => this.#holds(comparator, parsed))
  }

  /** A comparator it cannot read does not restrict the range. */
  #holds(comparator, version) {
    const [, operator = '=', bound] = comparator.match(COMPARATOR) ?? []
    return bound === undefined || HOLDS[operator](version.compareTo(SemanticVersion.parse(bound)))
  }
}

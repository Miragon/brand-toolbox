/** A version of three numbers. A partial one counts as its first release: "2" is 2.0.0, "1.15" is 1.15.0. */
export class SemanticVersion {
  #numbers

  /** The version a text starts with, or null. */
  static parse(text) {
    const match = String(text).match(/^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/)
    return match && new SemanticVersion(match.slice(1).map((number) => Number(number ?? 0)))
  }

  constructor(numbers) {
    this.#numbers = numbers
  }

  /** Below 0 when it is older than the other, above 0 when newer, 0 when equal. */
  compareTo(other) {
    const differing = this.#numbers.findIndex((number, index) => number !== other.#numbers[index])
    return differing === -1 ? 0 : this.#numbers[differing] - other.#numbers[differing]
  }
}

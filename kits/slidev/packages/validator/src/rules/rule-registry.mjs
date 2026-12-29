import { Rule } from './rule.mjs'

/** Every rule by its stable id, in report order. */
export class RuleRegistry {
  #rules = new Map()

  register(...rules) {
    for (const rule of rules) {
      if (!(rule instanceof Rule)) throw new Error(`${rule?.constructor?.name ?? rule} is not a Rule`)
      if (this.#rules.has(rule.id)) throw new Error(`Rule "${rule.id}" is registered twice`)
      this.#rules.set(rule.id, rule)
    }
    return this
  }

  get rules() {
    return [...this.#rules.values()]
  }

  get ids() {
    return new Set(this.#rules.keys())
  }

  find(id) {
    return this.#rules.get(id)
  }

  ofType(type) {
    return this.rules.filter((rule) => rule.type === type)
  }

  /** Every rule as a plain row of the stable shape { id, type, category, default, title }. */
  catalog() {
    return this.rules.map(({ id, type, meta, title }) => ({ id, type, category: meta.category, default: meta.default, title }))
  }
}

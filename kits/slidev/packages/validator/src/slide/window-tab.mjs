const TAB_KEYS = new Set(['label', 'icon', 'caption', 'lang'])

/** One entry of the `tabs:` list of a `window` slide. */
export class WindowTab {
  #tab
  #where

  constructor(tab, index) {
    this.#tab = tab
    this.#where = `tabs[${index}]`
  }

  get problems() {
    if (!this.#isObject) return [`${this.#where} must be an object with a \`label\`, e.g. \`- label: Main.kt\``]
    return [...this.#labelProblems, ...this.#unknownKeys, ...this.#iconProblems, ...this.#nonStrings]
  }

  get #isObject() {
    return this.#tab !== null && typeof this.#tab === 'object' && !Array.isArray(this.#tab)
  }

  get #labelProblems() {
    const { label } = this.#tab
    return typeof label === 'string' && label.trim() ? [] : [`${this.#where} needs a \`label\``]
  }

  get #unknownKeys() {
    return Object.keys(this.#tab)
      .filter((key) => !TAB_KEYS.has(key))
      .map((key) => `${this.#where} has unknown key \`${key}\`; allowed are label, icon, caption, lang`)
  }

  get #iconProblems() {
    const { icon } = this.#tab
    return icon === undefined || icon === false || typeof icon === 'string' ? [] : [`${this.#where}.icon must be a Lucide class or false`]
  }

  get #nonStrings() {
    return ['caption', 'lang'].filter((key) => this.#tab[key] !== undefined && typeof this.#tab[key] !== 'string').map((key) => `${this.#where}.${key} must be a string`)
  }
}

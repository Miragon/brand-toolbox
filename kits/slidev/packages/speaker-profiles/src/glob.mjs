const WILDCARDS = /\*\*\/|\*\*|\*|[^*]+/g
const LITERAL_IN_REGEXP = /[.+^${}()|[\]\\]/g

/** `chapter/*` and `chapter/**\/*.md` style patterns. Only `*` and `**` are special. */
export class Glob {
  constructor(pattern) {
    this.regExp = new RegExp(`^${pattern.replace(WILDCARDS, part => this.#toRegExp(part))}$`)
  }

  matches(relativePath) {
    return this.regExp.test(relativePath)
  }

  #toRegExp(part) {
    if (part === '**/')
      return '(?:.*/)?'
    if (part === '**')
      return '.*'
    if (part === '*')
      return '[^/]*'
    return part.replace(LITERAL_IN_REGEXP, '\\$&')
  }
}

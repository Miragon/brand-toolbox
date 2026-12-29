import { ruleCatalog } from '../index.mjs'

const COLUMNS = [
  ['ID', 'id'],
  ['TYPE', 'type'],
  ['CATEGORY', 'category'],
  ['DEFAULT', 'default'],
]

/** `rules`: list the rule catalog so authors can discover the ids they configure. */
export class RulesCommand {
  run({ format }) {
    const catalog = ruleCatalog()
    console.log(format === 'json' ? JSON.stringify(catalog, null, 2) : this.#table(catalog))
    return 0
  }

  #table(catalog) {
    const columns = COLUMNS.map(([heading, key]) => ({ heading, key, width: Math.max(heading.length, ...catalog.map((rule) => rule[key].length)) }))
    const row = (textOf, title) => `  ${columns.map((column) => textOf(column).padEnd(column.width)).join('  ')}  ${title}`
    return [
      `${catalog.length} rules — configure any by id in slidev-validator.config.mjs (off | warn | error):\n`,
      row(({ heading }) => heading, 'DESCRIPTION'),
      ...catalog.map((rule) => row(({ key }) => rule[key], rule.title)),
      '\n[required] rules cannot be lowered below error in `rules`; suppress them deliberately via an `exceptions` entry.',
    ].join('\n')
  }
}

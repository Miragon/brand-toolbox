// A new rule keeps the structure of the others: one class per file, registered, of one of the two kinds.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { allRules, renderedRules, sourceRules } from '../src/rules/index.mjs'
import { RenderedRule } from '../src/rules/rendered-rule.mjs'
import { SourceRule } from '../src/rules/source-rule.mjs'

const KINDS = [
  { dir: 'source', Kind: SourceRule, registered: sourceRules },
  { dir: 'rendered', Kind: RenderedRule, registered: renderedRules },
]

const urlOf = (dir) => new URL(`../src/rules/${dir}/`, import.meta.url)
const ruleFilesIn = (dir) => readdirSync(urlOf(dir)).filter((name) => name.endsWith('.mjs'))
const classesDefinedIn = (url) => readFileSync(url, 'utf8').match(/^\s*(?:export )?(?:default )?class \w+/gm) ?? []

test('every registered rule is a SourceRule or a RenderedRule', () => {
  for (const rule of allRules) assert.ok(rule instanceof SourceRule || rule instanceof RenderedRule, rule.id)
})

for (const { dir, Kind, registered } of KINDS) {
  test(`every file in rules/${dir} defines exactly one class, a registered ${Kind.name}`, async () => {
    const registeredClasses = new Set(registered.map((rule) => rule.constructor))
    for (const name of ruleFilesIn(dir)) {
      const url = new URL(name, urlOf(dir))
      const exported = Object.values(await import(url))
      assert.equal(classesDefinedIn(url).length, 1, `${name} defines one class`)
      assert.equal(exported.length, 1, `${name} exports only its rule`)
      assert.ok(exported[0].prototype instanceof Kind, `${name} extends ${Kind.name}`)
      assert.ok(registeredClasses.delete(exported[0]), `${name} is registered`)
    }
    assert.deepEqual([...registeredClasses], [], `every registered ${Kind.name} has its file in rules/${dir}`)
  })
}

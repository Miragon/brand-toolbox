// A new rule keeps the structure of the others: one class per file, registered, of one of
// the two kinds, with one test file of the same name.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { allRules, knownRuleIds, renderedRules, ruleCatalog, sourceRules } from '../src/rules/index.mjs'
import { RenderedRule } from '../src/rules/rendered-rule.mjs'
import { SourceRule } from '../src/rules/source-rule.mjs'

const KINDS = [
  { dir: 'source', Kind: SourceRule, registered: sourceRules },
  { dir: 'rendered', Kind: RenderedRule, registered: renderedRules },
]

const urlOf = (dir) => new URL(`../src/rules/${dir}/`, import.meta.url)
const ruleFilesIn = (dir) => readdirSync(urlOf(dir)).filter((name) => name.endsWith('.mjs'))
const testDirOf = (dir) => new URL(`./rules/${dir}/`, import.meta.url)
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

  test(`every rule in rules/${dir} has a test file of the same name, and every test file there a rule`, () => {
    const expected = ruleFilesIn(dir).map((name) => name.replace(/\.mjs$/, '.test.mjs'))
    assert.deepEqual(readdirSync(testDirOf(dir)).sort(), expected.sort())
  })
}

test('test/rules holds nothing but the tests of rules', () => {
  assert.deepEqual(readdirSync(new URL('./rules/', import.meta.url)).sort(), KINDS.map(({ dir }) => dir).sort())
})

test('rule catalog lists every rule with a stable, complete shape', async () => {
  const catalog = ruleCatalog()
  assert.equal(catalog.length, knownRuleIds().size)
  assert.deepEqual(
    catalog.map((r) => r.id).sort(),
    [...knownRuleIds()].sort(),
  )
  for (const r of catalog) {
    assert.ok(r.id && r.title, `${r.id} has id + title`)
    assert.ok(['source', 'rendered'].includes(r.type), `${r.id} type`)
    assert.ok(['required', 'recommended'].includes(r.category), `${r.id} category`)
    assert.ok(['off', 'warn', 'error'].includes(r.default), `${r.id} default severity`)
  }
})

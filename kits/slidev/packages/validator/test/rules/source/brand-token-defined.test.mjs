// The regression this rule exists for: a palette cleanup deleted
// `--miragon-blue-dark` while code.css still read it. CSS drops an undefined
// custom property without a word, the element inherits, and inline code on the
// closing slide rendered white on near-white. Build green, deck broken.

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { BrandTokens } from '../../../src/brand/brand-tokens.mjs'
import { ruleById } from '../../../src/rules/index.mjs'
import { SourceText } from '../../../src/source-text.mjs'
import { KIT_ROOT as REPO_ROOT, fixture, withDeck, withRoot } from '../../support/deck-root.mjs'

const definedTokens = (css) => new BrandTokens([css])
const undefinedUsages = (source, tokens) => tokens.undefinedUsagesIn(new SourceText(source))

test('token: a reference to a defined token is clean', () => {
  const defined = definedTokens(':root {\n  --miragon-blue: #335DE5;\n  --miragon-white: #FFFFFF;\n}')
  assert.deepEqual(undefinedUsages('a { color: var(--miragon-blue); }', defined), [])
})

test('token: the exact regression is caught, with its line', () => {
  const defined = definedTokens(':root { --miragon-blue: #335DE5; }')
  const css = '/* chip */\n:not(pre) > code {\n  color: var(--miragon-blue-dark);\n}'
  assert.deepEqual(undefinedUsages(css, defined), [{ token: '--miragon-blue-dark', line: 3 }])
})

test('token: a fallback hides the breakage at render time but is still reported', () => {
  const defined = definedTokens(':root { --miragon-blue: #335DE5; }')
  const out = undefinedUsages('a { color: var(--miragon-gone, #335DE5); }', defined)
  assert.deepEqual(out.map((u) => u.token), ['--miragon-gone'])
})

test('token: a computed name is skipped, not guessed at', () => {
  const defined = definedTokens(':root { --miragon-gradient-blue: red; }')
  // `var(--miragon-gradient-${props.accent})` in a Vue binding: unresolvable statically.
  assert.deepEqual(undefinedUsages('const g = `var(--miragon-gradient-${props.accent})`', defined), [])
})

test('token: non-miragon variables are none of this rule\'s business', () => {
  const defined = definedTokens(':root { --miragon-blue: #335DE5; }')
  assert.deepEqual(undefinedUsages('a { color: var(--slidev-theme-primary); }', defined), [])
})

test('token: definitions are read from :root, not from usages', () => {
  const defined = definedTokens(':root {\n  --miragon-text-muted: color-mix(in srgb, var(--miragon-black) 72%, white);\n}')
  assert.ok(defined.has('--miragon-text-muted'))
  assert.ok(!defined.has('--miragon-black'), 'a var() inside a value is a usage, not a definition')
})

test('token: every reference in the repo resolves', async () => {
  await withRoot(REPO_ROOT, () => {
    const out = ruleById('brand-token-defined').check()
    assert.ok(Array.isArray(out), `rule was skipped: ${out.skipped}`)
    assert.deepEqual(out.map((o) => `${o.file}:${o.line} ${o.token ?? o.message.split(' ')[0]}`), [])
  })
})

test('token: a repo that vendors no theme.css is reported as not-applicable, never as a pass', async () => {
  await withRoot(fixture('nested-deck'), () => {
    assert.match(ruleById('brand-token-defined').check().skipped, /no bundled theme\.css/)
  })
})

test('the rule reports a slide that uses a token theme.css does not define', () =>
  withDeck({ 'packages/toolkit/styles/theme.css': ':root {\n  --miragon-blue: #335DE5;\n}\n', 'deck/slides.md': '# Deck\n\n<Card style="color: var(--miragon-gone)">x</Card>\n' }, () => {
    const found = ruleById('brand-token-defined').check()
    assert.deepEqual(found.map(({ file, line }) => [file, line]), [['deck/slides.md', 3]])
    assert.match(found[0].message, /^--miragon-gone is never defined/)
  }))

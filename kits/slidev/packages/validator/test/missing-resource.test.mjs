// `missing-resource`: which paths on a slide count (pure), and which of them a deck
// serves, run through `validate()` with the reference deck's own Vite config.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'

import { validate } from '../src/index.mjs'
import { findResourcePaths } from '../src/rules/source/missing-resource.mjs'

const VITE_CONFIG = readFileSync(new URL('../../../deck/vite.config.ts', import.meta.url), 'utf8')
const IMAGE = 'deck/chapter/01-intro/resources/idea.png'

const pathsIn = (source) => findResourcePaths(source).map(({ path }) => path)

/** Validate a deck made of `files` (path → content) and return the rule's result. */
async function check(files, rules = {}) {
  const root = mkdtempSync(join(tmpdir(), 'validator-resources-'))
  const previousRoot = process.env.SLIDEV_VALIDATOR_ROOT
  process.env.SLIDEV_VALIDATOR_ROOT = root
  try {
    const config = `export default ${JSON.stringify({ extends: ['@miragon/slidev-validator/recommended'], rules })}`
    for (const [path, content] of Object.entries({ 'slidev-validator.config.mjs': config, ...files })) {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), content)
    }
    const { results } = await validate()
    return results.find((result) => result.rule.id === 'missing-resource')
  } finally {
    if (previousRoot === undefined) delete process.env.SLIDEV_VALIDATOR_ROOT
    else process.env.SLIDEV_VALIDATOR_ROOT = previousRoot
    rmSync(root, { recursive: true, force: true })
  }
}

// --- Which paths count ------------------------------------------------------

test('frontmatter, component props, markdown images and css urls are found with their line', () => {
  const source = [
    '---',
    'image: /resources/01-intro/a.png',
    '---',
    '<Figure src="/resources/01-intro/b.svg" />',
    '![c](/resources/01-intro/c.png), ![d](/resources/01-intro/d.png)',
    `<Gallery :images="['/resources/01-intro/e.png']" style="background: url(/resources/01-intro/f.png)" />`,
  ].join('\n')
  assert.deepEqual(findResourcePaths(source).map(({ path, line }) => `${line} ${path.slice(-5)}`), ['2 a.png', '4 b.svg', '5 c.png', '5 d.png', '6 e.png', '6 f.png'])
})

test('a query, a hash, a full stop and an encoded space are not part of the file name', () => {
  assert.deepEqual(pathsIn('"/resources/x/a.svg?raw" /resources/x/b.svg#part See /resources/x/c.svg.'), ['/resources/x/a.svg', '/resources/x/b.svg', '/resources/x/c.svg'])
  assert.deepEqual(pathsIn('image: "/resources/x/two words.png"\n![](/resources/x/two%20words.png)'), ['/resources/x/two words.png', '/resources/x/two words.png'])
  assert.deepEqual(pathsIn('![](/resources/x/100%.png)'), ['/resources/x/100%.png'])
})

test('globs, placeholders, folders and unfinished paths are ignored', () => {
  for (const path of ['*/a.png', ':chapter/a.png', '<chapter>/a.png', '${name}/a.png', '[chapter]/a.png', '…/a.png', '.../a.png', '01-intro/', '01-intro/img-']) {
    assert.deepEqual(pathsIn(`See "/resources/${path}" and /resources/${path}`), [], path)
  }
})

test('external URLs and other folders called resources are ignored', () => {
  assert.deepEqual(pathsIn('https://miragon.io/resources/a.png src/main/resources/b.xml ./resources/c.png @/resources/d.png'), [])
})

test('code samples, speaker notes and commented-out frontmatter are ignored, what follows them is not', () => {
  const hidden = '/resources/x/hidden.png'
  const samples = [
    `\`\`\`md\n![](${hidden})\n\`\`\``,
    `~~~md\n![](${hidden})\n~~~`,
    `\`\`\`\`md magic-move\n\`\`\`md\n![](${hidden})\n\`\`\`\n\`\`\`md\n![](${hidden})\n\`\`\`\n\`\`\`\``,
    `Use \`${hidden}\` or \`\`${hidden}\`\`.`,
    `<!--\n\`\`\`\n${hidden}\n-->`,
    `---\n# image: ${hidden}\n---`,
  ]
  for (const sample of samples) assert.deepEqual(pathsIn(`${sample}\n![](/resources/x/shown.png)`), ['/resources/x/shown.png'], sample)
})

// --- What the deck serves ---------------------------------------------------

const deck = (slide, more = {}) => ({ 'deck/vite.config.ts': VITE_CONFIG, 'deck/slides.md': slide, ...more })

test('a file of a chapter and one in public/resources are served', async () => {
  const slide = '![](/resources/01-intro/idea.png)\n![](/resources/shared/logo.svg)\n'
  const result = await check(deck(slide, { [IMAGE]: 'png', 'deck/public/resources/shared/logo.svg': '<svg/>' }))
  assert.equal(result.status, 'pass')
})

test('a missing file is a warning with file, line and path; as an error it fails the deck', async () => {
  const files = deck('# Idea\n\n![](/resources/01-intro/idea.png)\n', { 'deck/chapter/01-intro/resources/renamed.png': 'png' })
  const result = await check(files)
  assert.equal(result.status, 'warn')
  assert.deepEqual(result.warns.map(({ file, line }) => [file, line]), [['deck/slides.md', 3]])
  assert.match(result.warns[0].message, /^\/resources\/01-intro\/idea\.png does not exist/)
  assert.equal((await check(files, { 'missing-resource': 'error' })).status, 'error')
})

test('a wrong upper or lower case is missing, on macOS too', async () => {
  assert.equal((await check(deck('![](/resources/01-intro/Idea.png)\n', { [IMAGE]: 'png' }))).warns.length, 1)
})

test('a deck that does not tell which resources it serves is reported as not applicable, never as a pass or a failure', async () => {
  const slide = { 'deck/slides.md': '![](/resources/01-intro/idea.png)\n' }
  const reasonWith = async (viteConfig) => {
    const result = await check({ ...slide, ...viteConfig })
    assert.equal(result.status, 'skipped')
    return result.reason
  }
  assert.match(await reasonWith({}), /has no Vite config/)
  assert.match(await reasonWith({ 'deck/vite.config.ts': 'export default { plugins: [{ name: "other" }] }' }), /deck\/vite\.config\.ts has no plugin miragon-chapter-resources/)
  assert.match(await reasonWith({ 'deck/vite.config.mjs': 'export default ({ mode }) => ({ mode })' }), /has no plugin/)
})

const pluginThat = (writeBundle) => `export default { plugins: [{ name: 'miragon-chapter-resources', configResolved() {}, ${writeBundle} }] }`

/** The one finding of a deck with this Vite config, after checking that it follows the configured severity. */
async function failureWith(viteConfig) {
  const files = { 'deck/slides.md': '# Deck\n', 'deck/vite.config.ts': viteConfig }
  const asWarning = await check(files)
  assert.equal(asWarning.status, 'warn')
  const asError = await check(files, { 'missing-resource': 'error' })
  assert.equal(asError.status, 'error')
  for (const findings of [asWarning.warns, asError.errors]) assert.deepEqual(findings.map(({ file }) => file), ['deck/vite.config.ts'])
  return asError.errors[0].message
}

test('a Vite config that cannot be loaded is a finding with the reason, never skipped', async () => {
  assert.match(await failureWith('import "not-installed"\nexport default {}'), /^cannot load the Vite config: .*not-installed.* No \/resources\/ path of the deck was checked\.$/)
  assert.match(await failureWith('enum Mode { Dev }\nexport default {}'), /^cannot load the Vite config: /)
  assert.match(await failureWith('export default () => { throw "no mode" }'), /^cannot load the Vite config: no mode\./)
})

test('a plugin that throws or rejects is a finding with the reason, never skipped', async () => {
  assert.match(await failureWith(pluginThat('writeBundle() { throw new Error("disk full") }')), /^cannot run the plugin miragon-chapter-resources: disk full\./)
  assert.match(await failureWith(pluginThat('async writeBundle() { throw new Error("disk full") }')), /^cannot run the plugin miragon-chapter-resources: disk full\./)
})

test('a Vite config that is a function is resolved like in the build', async () => {
  const asFunction = VITE_CONFIG.replace('export default {', 'export default () => ({').replace(/\}\s*$/, '})\n')
  const result = await check({ 'deck/vite.config.ts': asFunction, 'deck/slides.md': '![](/resources/01-intro/idea.png)\n' })
  assert.equal(result.warns.length, 1)
  assert.match(result.warns[0].message, /idea\.png does not exist/)
})

test('a deck that switches the rule off does not run its Vite config', async () => {
  const files = { 'deck/vite.config.mjs': 'globalThis.viteConfigRan = true\nexport default {}', 'deck/slides.md': '# Deck\n' }
  assert.equal((await check(files, { 'missing-resource': 'off' })).status, 'off')
  assert.equal(globalThis.viteConfigRan, undefined)
})

import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { Cli } from '../../src/cli/cli.mjs'
import { createDeck } from '../support/deck.mjs'

const runCli = argv => new Cli(argv).run()

async function run(t, ...argv) {
  const said = { log: [], error: [] }
  t.mock.method(console, 'log', text => said.log.push(text))
  t.mock.method(console, 'error', text => said.error.push(text))
  return { code: await runCli(argv), out: said.log.join('\n'), err: said.error.join('\n') }
}

test('--check names every missing, malformed and duplicated id', async (t) => {
  const root = createDeck(t, {
    'slides.md': '---\nid: s-aaaaaaaa\n---\n\n# A\n\n---\nid: s-aaaaaaaa\n---\n\n# B\n\n---\nid: wrong\n---\n\n# C\n\n---\nlayout: end\n---\n\n# D\n',
  })
  const { code, err } = await run(t, '--check', '--entry', path.join(root, 'slides.md'))
  assert.equal(code, 1)
  assert.match(err, /no id on "D"/)
  assert.match(err, /id "wrong" is not of the form/)
  assert.match(err, /id "s-aaaaaaaa" used by 2 slides/)
})

test('--stamp repairs what --check complains about', async (t) => {
  const entry = path.join(createDeck(t, { 'slides.md': '---\nlayout: cover\n---\n\n# A\n' }), 'slides.md')
  assert.equal((await run(t, '--check', '--entry', entry)).code, 1)
  assert.equal((await run(t, '--stamp', '--entry', entry)).code, 0)
  assert.equal((await run(t, '--check', '--entry', entry)).code, 0)
})

test('an unknown argument explains the usage', async (t) => {
  const { code, err } = await run(t, '--wat')
  assert.equal(code, 2)
  assert.match(err, /unknown argument "--wat"[^]*--stamp/)
})

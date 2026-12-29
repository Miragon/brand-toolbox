import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { readProfile } from '../profiles.mjs'
import { ProfileEndpoints } from '../src/profile-endpoints.mjs'
import { createDeck } from './support/deck.mjs'

async function save(root, { editable = true, method = 'POST', body }) {
  const req = Object.assign(Readable.from([JSON.stringify(body)]), { method })
  const res = { setHeader() {}, end: text => Object.assign(res, { body: JSON.parse(text) }) }
  await new ProfileEndpoints({ profilesRoot: root, editable }).save(req, res)
  return res
}

test('a saved profile lands in the file of its speaker', async (t) => {
  t.mock.method(console, 'log', () => {})
  const root = createDeck(t, {})
  const { statusCode } = await save(root, { body: { speaker: 'ada', hidden: ['b', 'a', 'a'] } })
  assert.equal(statusCode, 200)
  assert.deepEqual(readProfile(root, 'ada').hidden, ['a', 'b'])
})

test('nothing is written while editing is locked, without POST or under an unsafe name', async (t) => {
  const root = createDeck(t, {})
  const speaker = 'ada'
  assert.equal((await save(root, { body: { speaker }, editable: false })).statusCode, 403)
  assert.equal((await save(root, { body: { speaker }, method: 'PUT' })).statusCode, 405)
  assert.equal((await save(root, { body: { speaker: '../ada' } })).statusCode, 400)
  assert.equal(existsSync(path.join(root, '.slidev-profiles')), false)
})

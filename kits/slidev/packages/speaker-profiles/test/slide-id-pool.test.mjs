import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { syncBuiltinESMExports } from 'node:module'
import test from 'node:test'
import { SlideIdPool } from '../src/slide-id-pool.mjs'

function drawInOrder(t, ...draws) {
  const bytes = draws.map(hex => Buffer.from(hex, 'hex'))
  const mocked = t.mock.method(crypto, 'randomBytes', () => bytes.length > 1 ? bytes.shift() : bytes[0])
  syncBuiltinESMExports()
  t.after(() => {
    mocked.mock.restore()
    syncBuiltinESMExports()
  })
}

test('an id that is taken or was minted before is not handed out', (t) => {
  drawInOrder(t, 'aaaaaaaa', 'bbbbbbbb', 'bbbbbbbb', 'cccccccc')
  const pool = new SlideIdPool(['s-aaaaaaaa'])
  assert.equal(pool.mint(), 's-bbbbbbbb')
  assert.equal(pool.mint(), 's-cccccccc')
})

test('it gives up instead of handing out a taken id', (t) => {
  drawInOrder(t, 'aaaaaaaa')
  assert.throws(() => new SlideIdPool(['s-aaaaaaaa']).mint(), /could not mint a free slide id/)
})

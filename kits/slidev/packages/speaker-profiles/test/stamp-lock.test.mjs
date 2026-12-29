import assert from 'node:assert/strict'
import { existsSync, utimesSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { StampLock } from '../src/stamp-lock.mjs'
import { createDeck } from './support/deck.mjs'

const lockFile = root => path.join(root, '.slidev-profiles/.stamp.lock')

test('only one run holds the lock, and releasing it lets the next one in', (t) => {
  const root = createDeck(t, {})
  const first = new StampLock(root)
  assert.equal(first.take(), undefined)
  assert.equal(new StampLock(root).take(), 'busy')
  first.release()
  assert.equal(existsSync(lockFile(root)), false)
  assert.equal(new StampLock(root).take(), undefined)
})

test('a lock left behind by a killed run is taken over', (t) => {
  const root = createDeck(t, { '.slidev-profiles/.stamp.lock': '' })
  const twoMinutesAgo = Date.now() / 1000 - 120
  utimesSync(lockFile(root), twoMinutesAgo, twoMinutesAgo)
  assert.equal(new StampLock(root).take(), undefined)
})

test('a lock that cannot be created says why', (t) => {
  const root = createDeck(t, { '.slidev-profiles': 'a file in the way' })
  assert.equal(new StampLock(root).take(), 'ENOTDIR')
})

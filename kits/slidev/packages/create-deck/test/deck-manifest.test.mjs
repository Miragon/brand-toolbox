import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DeckManifest } from '../src/deck-manifest.mjs'

const deckManifest = (parts) => new DeckManifest(parts).toJSON()

const versions = { toolkit: '1.0.0', validator: '2.0.0', speakerProfiles: '3.0.0' }
const reference = { dependencies: { vue: '3.5.0' }, devDependencies: { portless: '0.1.0' } }

test('overrides appear only when the reference deck has some', () => {
  assert.ok(!('overrides' in deckManifest({ name: 'deck', versions, reference })))
  assert.ok(!('overrides' in deckManifest({ name: 'deck', versions, reference: { ...reference, overrides: {} } })))
  assert.deepEqual(deckManifest({ name: 'deck', versions, reference: { ...reference, overrides: { x: '1.0.0' } } }).overrides, { x: '1.0.0' })
})

test('a reference deck without portless is refused', () => {
  assert.throws(() => deckManifest({ name: 'deck', versions, reference: { ...reference, devDependencies: {} } }), /missing devDependency portless/)
})

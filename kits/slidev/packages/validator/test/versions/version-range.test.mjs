import { test } from 'node:test'
import assert from 'node:assert/strict'
import { VersionRange } from '../../src/versions/version-range.mjs'

const satisfies = (version, range) => new VersionRange(range).includes(version)

test('semver satisfies handles the shipped peer range', () => {
  assert.ok(satisfies('1.15.1', '>=1.15.0 <2'))
  assert.ok(!satisfies('2.0.0', '>=1.15.0 <2'))
  assert.ok(!satisfies('1.14.9', '>=1.15.0 <2'))
})

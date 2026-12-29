import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FileSelector } from '../src/file-selector.mjs'
import { Glob } from '../src/glob.mjs'

const matchesAny = (path, globs) => new FileSelector(globs).matches(path)
const globToRegExp = (glob) => new Glob(glob)

test('glob matches directory trees and single segments', () => {
  assert.ok(matchesAny('deck/chapter/99-legacy/x.md', ['deck/chapter/99-legacy/**']))
  assert.ok(matchesAny('deck/chapter/07-x/a/b.md', ['deck/chapter/07-*/**']))
  assert.ok(!matchesAny('deck/chapter/01-intro/a.md', ['deck/chapter/99-legacy/**']))
  assert.ok(matchesAny('deck/chapter/99-legacy/a.md', ['deck/chapter/99-legacy/']))
  assert.throws(() => globToRegExp(''), /Invalid file glob/)
})

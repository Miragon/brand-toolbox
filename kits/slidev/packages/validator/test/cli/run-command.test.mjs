import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const TEST_DIR = dirname(fileURLToPath(import.meta.url))
const CLI = join(TEST_DIR, '..', '..', 'bin', 'index.mjs')

test('--entry with a missing file stops with exit code 2', () => {
  assert.throws(
    () => execFileSync('node', [CLI, '--entry', 'no-such-deck.md'], { cwd: TEST_DIR, stdio: 'pipe' }),
    (err) => err.status === 2 && /Deck entry not found: no-such-deck\.md/.test(err.stderr.toString()),
  )
})

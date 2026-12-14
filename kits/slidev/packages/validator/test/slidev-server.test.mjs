import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { startSlidevServer } from '../src/slidev-server.mjs'

const fixtureRoot = new URL('./fixtures/nested-deck/', import.meta.url).pathname
const PORT = 3397

async function answers(port) {
  try {
    await fetch(`http://localhost:${port}`)
    return true
  } catch {
    return false
  }
}

async function waitUntil(condition, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await condition()) return true
    await sleep(250)
  }
  return false
}

// Issue #375: stopping the server it started must free the port for the next deck.
test('stop() frees the port the Slidev server listened on', { timeout: 120_000 }, async () => {
  assert.equal(await answers(PORT), false, `port ${PORT} is taken before the test`)
  const server = startSlidevServer({ root: fixtureRoot, entry: join(fixtureRoot, 'deck', 'slides.md'), port: PORT })
  assert.ok(await waitUntil(() => answers(PORT), 90_000), 'Slidev did not come up')

  await server.stop()

  assert.equal(await answers(PORT), false)
})

test('a root without @slidev/cli installed is refused with a hint', () => {
  const root = mkdtempSync(join(tmpdir(), 'no-slidev-'))
  try {
    assert.throws(() => startSlidevServer({ root, entry: join(root, 'slides.md'), port: PORT }), /@slidev\/cli/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

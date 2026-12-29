// What a scaffold run may write into, and what a failed one leaves behind.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { TargetDirectory } from '../src/target-directory.mjs'

async function inTempFolder(run) {
  const folder = mkdtempSync(join(tmpdir(), 'target-directory-'))
  try {
    await run(folder)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

test('a directory with content and a file are refused', () =>
  inTempFolder(async (folder) => {
    writeFileSync(join(folder, 'keep'), 'x')
    await assert.rejects(TargetDirectory.claim(folder), /^Error: Refusing to scaffold: .* exists and is not empty\.$/)
    await assert.rejects(TargetDirectory.claim(join(folder, 'keep')), /exists and is not a directory\.$/)
    assert.equal(readFileSync(join(folder, 'keep'), 'utf8'), 'x')
  }))

test('a rollback removes a directory it created, with everything in it', () =>
  inTempFolder(async (folder) => {
    const target = await TargetDirectory.claim(join(folder, 'deck'))
    await target.write('.claude/settings.json', '{}')
    assert.equal(readFileSync(join(folder, 'deck/.claude/settings.json'), 'utf8'), '{}')
    await target.rollback()
    assert.ok(!existsSync(join(folder, 'deck')))
  }))

test('a rollback keeps an empty directory that was there before', () =>
  inTempFolder(async (folder) => {
    mkdirSync(join(folder, 'deck'))
    const target = await TargetDirectory.claim(join(folder, 'deck'))
    await target.write('deck/slides.md', '# Deck')
    await target.rollback()
    assert.deepEqual(readdirSync(join(folder, 'deck')), [])
  }))

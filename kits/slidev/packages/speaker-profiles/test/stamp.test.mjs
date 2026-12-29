import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { RE_ID, stampSlides } from '../stamp.mjs'
import { createDeck } from './support/deck.mjs'

const entryOf = root => path.join(root, 'slides.md')

test('every slide without an id gets one, also a hidden one, and never the src: wrapper', async (t) => {
  const root = createDeck(t, {
    'slides.md': '---\nlayout: cover\n---\n\n# Cover\n\n---\nsrc: ./chapter/a.md\n---\n',
    'chapter/a.md': '---\nlayout: section\n---\n\n# A\n\n---\nid: s-aaaaaaaa\n---\n\n# B\n\n---\nhide: true\n---\n\n# C\n',
  })
  const { stamped, total, files } = await stampSlides({ entry: entryOf(root) })
  assert.deepEqual([stamped.length, total, files], [3, 4, 2])
  assert.ok(stamped.every(row => RE_ID.test(row.id)))
  const chapter = readFileSync(path.join(root, 'chapter/a.md'), 'utf-8')
  assert.match(chapter, /^---\nid: s-[0-9a-f]{8}\nlayout: section\n---\n\n# A\n\n---\nid: s-aaaaaaaa\n---\n\n# B\n\n---\nid: s-[0-9a-f]{8}\nhide: true\n---\n\n# C\n$/)
  assert.match(readFileSync(entryOf(root), 'utf-8'), /---\nsrc: \.\/chapter\/a\.md\n---/)
})

test('Windows line endings survive', async (t) => {
  const root = createDeck(t, { 'slides.md': '---\r\nlayout: cover\r\n---\r\n\r\n# Cover\r\n' })
  await stampSlides({ entry: entryOf(root) })
  assert.match(readFileSync(entryOf(root), 'utf-8'), /^---\r\nid: s-[0-9a-f]{8}\r\nlayout: cover\r\n---\r\n\r\n# Cover\r\n$/)
})

test('a slide without a frontmatter block stops the run before anything is written', async (t) => {
  const deck = '---\nlayout: cover\n---\n\n# One\n\n---\n\n# Two\n'
  const root = createDeck(t, { 'slides.md': deck })
  const { stamped, unwritable } = await stampSlides({ entry: entryOf(root) })
  assert.deepEqual([stamped.length, unwritable.length], [0, 1])
  assert.equal(readFileSync(entryOf(root), 'utf-8'), deck)
})

test('nothing is written while another run holds the lock', async (t) => {
  const deck = '---\nlayout: cover\n---\n\n# One\n'
  const root = createDeck(t, { 'slides.md': deck, '.slidev-profiles/.stamp.lock': '' })
  const { skipped, reason } = await stampSlides({ entry: entryOf(root) })
  assert.deepEqual([skipped, reason], [true, 'busy'])
  assert.equal(readFileSync(entryOf(root), 'utf-8'), deck)
  assert.ok(existsSync(path.join(root, '.slidev-profiles/.stamp.lock')))
})

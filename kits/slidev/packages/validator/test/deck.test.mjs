import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { Deck } from '../src/deck.mjs'
import { KIT_ROOT as REPO_ROOT, fixture, withRoot } from './support/deck-root.mjs'

const NESTED_DECK = fixture('nested-deck')

/** Files of the current deck, repo-relative and sorted. */
async function relativePaths(filesOf) {
  const deck = Deck.current()
  return (await filesOf(deck)).map((file) => deck.relative(file)).sort()
}

test('the deck entry defaults to deck/slides.md and follows SLIDEV_VALIDATOR_ENTRY', () => {
  const previous = { root: process.env.SLIDEV_VALIDATOR_ROOT, entry: process.env.SLIDEV_VALIDATOR_ENTRY }
  process.env.SLIDEV_VALIDATOR_ROOT = '/decks/talk'
  try {
    delete process.env.SLIDEV_VALIDATOR_ENTRY
    assert.equal(Deck.current().entry, '/decks/talk/deck/slides.md')
    assert.equal(Deck.current().dir, '/decks/talk/deck')
    assert.equal(Deck.current().glob('deck/**/*.vue'), 'deck/**/*.vue')

    process.env.SLIDEV_VALIDATOR_ENTRY = 'example.md'
    assert.equal(Deck.current().entry, '/decks/talk/example.md')
    assert.equal(Deck.current().dir, '/decks/talk')
    assert.equal(Deck.current().glob('deck/**/*.vue'), '**/*.vue')
    assert.equal(Deck.current().glob('packages/toolkit/**/*.vue'), 'packages/toolkit/**/*.vue')

    process.env.SLIDEV_VALIDATOR_ENTRY = 'slides/talk.md'
    assert.equal(Deck.current().glob('deck/**/*.excalidraw.svg'), 'slides/**/*.excalidraw.svg')
  } finally {
    for (const [key, value] of [['SLIDEV_VALIDATOR_ROOT', previous.root], ['SLIDEV_VALIDATOR_ENTRY', previous.entry]]) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

// Slidev runs in the root, so a relative root resolved again from there pointed outside the deck.
test('a relative SLIDEV_VALIDATOR_ROOT resolves against the working directory', () => {
  const previous = { root: process.env.SLIDEV_VALIDATOR_ROOT, entry: process.env.SLIDEV_VALIDATOR_ENTRY }
  process.env.SLIDEV_VALIDATOR_ROOT = '..'
  delete process.env.SLIDEV_VALIDATOR_ENTRY
  try {
    assert.equal(Deck.current().root, resolve('..'))
    assert.equal(Deck.current().entry, resolve('..', 'deck', 'slides.md'))
  } finally {
    for (const [key, value] of [['SLIDEV_VALIDATOR_ROOT', previous.root], ['SLIDEV_VALIDATOR_ENTRY', previous.entry]]) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

test('flat reference deck resolves to the entry + one file per chapter (unchanged)', async () => {
  await withRoot(REPO_ROOT, async () => {
    const rel = await relativePaths((deck) => deck.slideFiles())
    assert.deepEqual(rel, [
      'deck/chapter/01-intro/01-intro.md',
      'deck/chapter/02-slidev/02-slidev.md',
      'deck/chapter/03-theme/03-theme.md',
      'deck/chapter/04-diagrams/04-diagrams.md',
      'deck/chapter/05-authoring/05-authoring.md',
      'deck/slides.md',
    ])
  })
})

test('nested deck (content/<topic>/<chapter>, no deck/chapter/) scans EVERY source file, following src: to any depth', async () => {
  await withRoot(NESTED_DECK, async () => {
    const rel = await relativePaths((deck) => deck.slideFiles())
    // The old flat discovery returned only ['deck/slides.md'] here — a false green.
    assert.deepEqual(rel, [
      'deck/content/topic-a/01-intro/parts/extra.md', // proves arbitrary-depth src: nesting
      'deck/content/topic-a/01-intro/slides.md',
      'deck/content/topic-a/02-detail/slides.md',
      'deck/content/topic-b/01-overview/slides.md',
      'deck/slides.md',
    ])
    assert.equal(rel.length, 5, 'expected every source file scanned, not 1')
  })
})

test('excalidraw discovery finds diagrams under nested resources/ folders', async () => {
  await withRoot(NESTED_DECK, async () => {
    const rel = await relativePaths((deck) => deck.excalidrawFiles())
    assert.deepEqual(rel, [
      'deck/content/topic-a/01-intro/resources/diagram-a.excalidraw.svg',
      'deck/content/topic-b/01-overview/resources/diagram-b.excalidraw.svg',
    ])
  })
})

test('excalidrawSvgFiles ignores build output under deck/dist', () => {
  const root = mkdtempSync(join(tmpdir(), 'validator-dist-'))
  const previousRoot = process.env.SLIDEV_VALIDATOR_ROOT
  process.env.SLIDEV_VALIDATOR_ROOT = root
  try {
    const committed = join(root, 'deck', 'chapter', '01-intro', 'resources')
    const built = join(root, 'deck', 'dist', 'assets')
    mkdirSync(committed, { recursive: true })
    mkdirSync(built, { recursive: true })
    writeFileSync(join(committed, 'flow.excalidraw.svg'), '<svg></svg>')
    writeFileSync(join(built, 'flow.excalidraw.svg'), '<svg></svg>')

    assert.deepEqual(Deck.current().excalidrawFiles().map((file) => Deck.current().relative(file)), ['deck/chapter/01-intro/resources/flow.excalidraw.svg'])
  } finally {
    if (previousRoot === undefined) delete process.env.SLIDEV_VALIDATOR_ROOT
    else process.env.SLIDEV_VALIDATOR_ROOT = previousRoot
    rmSync(root, { recursive: true, force: true })
  }
})

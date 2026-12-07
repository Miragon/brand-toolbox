// Slidev draws a slide on a fixed canvas (980×552) and scales it to the window.
// A size in viewport units (vw, vh, vmin, …), a viewport media query or a read of
// the window size follows the browser window instead, so the slide looks
// different, and can overflow, at every window size. This test keeps the
// toolkit free of all three. The one exception is UI teleported to <body>,
// which sits over the window and not on the slide.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const TOOLKIT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SCANNED_EXTENSIONS = new Set(['.vue', '.css', '.ts'])
const SKIPPED_DIRECTORIES = new Set(['node_modules', 'test', 'assets'])

/** Selectors of elements teleported to <body>: they are sized to the window on purpose. */
const WINDOW_SIZED_SELECTORS = ['.mg-code--expanded']

const VIEWPORT_UNIT = /(?<![\w-])-?(?:\d*\.)?\d+[sld]?v(?:w|h|i|b|min|max)\b/gi
const VIEWPORT_MEDIA_QUERY = /@media[^{]*\b(?:(?:min|max)-)?(?:width|height|aspect-ratio|orientation)\b/g
const WINDOW_SIZE_READ = /\b(?:inner|outer)(?:Width|Height)\b|\buse(?:WindowSize|Breakpoints)\b|\bmatchMedia\([^)]*\b(?:width|height|aspect-ratio|orientation)\b/g

function scannedFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return SKIPPED_DIRECTORIES.has(entry.name) ? [] : scannedFiles(path)
    return SCANNED_EXTENSIONS.has(extname(entry.name)) ? [path] : []
  })
}

/** Comments blanked out, so prose about `vw` is not flagged and offsets stay true. */
function withoutComments(source, extension) {
  const comments = extension === '.css' ? /\/\*[\s\S]*?\*\// : /\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(?<![:(])\/\/[^\n]*/
  return source.replace(new RegExp(comments, 'g'), (comment) => comment.replace(/[^\n]/g, ' '))
}

/** The selector list of the CSS rule a position sits in, one entry per selector ([] outside any rule). */
function enclosingSelectors(source, index) {
  const open = source.lastIndexOf('{', index)
  if (open < source.lastIndexOf('}', index)) return []
  const before = source.slice(0, open)
  const styleTagEnd = [...before.matchAll(/<style[^>]*>/g)].map((m) => m.index + m[0].length).pop() ?? 0
  const start = Math.max(before.lastIndexOf('}') + 1, before.lastIndexOf(';') + 1, styleTagEnd)
  return before.slice(start).split(',').map((selector) => selector.trim())
}

const isWindowSized = (selectors) =>
  selectors.length > 0 && selectors.every((selector) => WINDOW_SIZED_SELECTORS.some((allowed) => selector === allowed || selector.startsWith(`${allowed} `)))

function windowDependentSizes(file) {
  const source = withoutComments(readFileSync(file, 'utf8'), extname(file))
  const at = (index, text) => `${relative(TOOLKIT, file)}:${source.slice(0, index).split('\n').length} ${text}`
  const found = []
  for (const match of source.matchAll(VIEWPORT_UNIT)) {
    if (!isWindowSized(enclosingSelectors(source, match.index))) found.push(at(match.index, match[0]))
  }
  for (const match of source.matchAll(VIEWPORT_MEDIA_QUERY)) found.push(at(match.index, match[0]))
  for (const match of source.matchAll(WINDOW_SIZE_READ)) found.push(at(match.index, match[0]))
  return found
}

test('slide sizes do not depend on the window size', () => {
  const found = scannedFiles(TOOLKIT).flatMap(windowDependentSizes)
  assert.deepEqual(found, [], `Size slide content in rem or px, not relative to the window:\n${found.join('\n')}`)
})

test('the check finds viewport units, viewport media queries and window size reads', () => {
  const sample = withoutComments(
    '/* 3vw in a comment */\n.a,\n.title { font-size: clamp(2rem, 3.4vw, 2.9rem); }\n@media (max-width: 800px) { .a { b: c } }\nconst w = window.innerWidth // 5vw',
    '.vue',
  )
  assert.deepEqual([...sample.matchAll(VIEWPORT_UNIT)].map((m) => m[0]), ['3.4vw'])
  assert.equal([...sample.matchAll(VIEWPORT_MEDIA_QUERY)].length, 1)
  assert.equal([...sample.matchAll(WINDOW_SIZE_READ)].length, 1)
  assert.deepEqual(enclosingSelectors(sample, sample.indexOf('3.4vw')), ['.a', '.title'])
})

test('only rules on the teleported overlay may follow the window', () => {
  assert.equal(isWindowSized(['.mg-code--expanded']), true)
  assert.equal(isWindowSized(['.mg-code--expanded .mg-code__window']), true)
  assert.equal(isWindowSized(['.mg-code--expanded', '.content-title']), false)
  assert.equal(isWindowSized(['.mg-code--expanded-title']), false)
  assert.equal(isWindowSized([]), false)
})

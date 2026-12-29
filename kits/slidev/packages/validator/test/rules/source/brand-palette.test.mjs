// Every colour literal is a sanctioned palette value. The case that matters most is the
// comment case: the repo documents the palette INSIDE the files the rule governs (theme.css
// names #000000 to say the brand excludes it), so a scanner that reads comments reports its
// own documentation.

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { CommentSyntax } from '../../../src/brand/comment-syntax.mjs'
import { Palette } from '../../../src/brand/palette.mjs'
import { StyledSource } from '../../../src/brand/styled-source.mjs'
import { ruleById } from '../../../src/rules/index.mjs'
import { SourceText } from '../../../src/source-text.mjs'
import { KIT_ROOT as REPO_ROOT, withDeck, withRoot } from '../../support/deck-root.mjs'

const blankComments = (source, extension) => CommentSyntax.of(extension).blankIn(new SourceText(source)).content
const findOffPaletteColors = (source, relPath) => new StyledSource(new SourceText(source), relPath).offPaletteColors

const allowedFor = (relPath) => Palette.forFile(relPath)

// An ordinary in-scope stylesheet (no restricted-set allowlist) and an ordinary
// layout. `theme.css` is deliberately NOT the default here: it is one of the two
// files allowlisted for the mesh-hero stops, which would widen every assertion.
const CSS = 'packages/toolkit/styles/prose.css'
const THEME = 'packages/toolkit/styles/theme.css'
const VUE = 'packages/toolkit/layouts/hero.vue'

test('palette: the sanctioned values pass, in every notation', () => {
  const src = [
    '.a { color: #335DE5; }',
    '.b { color: #00e676; }',
    '.c { background: #F9F7F7; border-color: #1D1D1D; }',
    '.d { color: #fff; }',
    '.e { color: #FFFFFFCC; }',
    '.f { color: rgb(51, 93, 229); }',
    '.g { color: rgba(29, 29, 29, 0.06); }',
    '.h { color: #2B50D4; }',
    '.i { color: #6B8AFF; }',
    '.j { color: #CD1839; border: 1px solid #FFB000; outline-color: #FB6D73; }',
  ].join('\n')
  assert.deepEqual(findOffPaletteColors(src, CSS), [])
})

test('palette: a derived shade built with color-mix() has no literal to flag', () => {
  const src = '--x: color-mix(in srgb, var(--miragon-black) 12%, var(--miragon-white));'
  assert.deepEqual(findOffPaletteColors(src, CSS), [])
})

test('palette: a foreign hex is flagged with its line and the nearest allowed value', () => {
  const src = '.a { color: #335DE5; }\n.b { color: #64748B; }'
  const hits = findOffPaletteColors(src, CSS)
  assert.equal(hits.length, 1)
  assert.equal(hits[0].line, 2)
  assert.equal(hits[0].value, '#64748B')
  assert.equal(hits[0].nearest.hex, '#2b50d4')
})

test('palette: pure black is a violation, and points at the CI black', () => {
  const hits = findOffPaletteColors('.a { color: #000; }', CSS)
  assert.equal(hits.length, 1)
  assert.equal(hits[0].hex, '#000000')
  assert.equal(hits[0].nearest.hex, '#1d1d1d')
})

test('palette: an off-palette rgb()/rgba() is flagged like a hex', () => {
  const hits = findOffPaletteColors('.a { color: rgb(100 116 139); background: rgba(0, 0, 0, 0.35); }', CSS)
  assert.deepEqual(hits.map((h) => h.hex), ['#64748b', '#000000'])
})

test('palette: a fully transparent value paints nothing and is not a colour', () => {
  assert.deepEqual(findOffPaletteColors('.a { background: rgba(0, 0, 0, 0); border-color: #12345600; }', CSS), [])
})

test('palette: an rgb() built from variables has no literal to compare', () => {
  assert.deepEqual(findOffPaletteColors('.a { color: rgb(var(--brand-rgb) / 0.5); }', CSS), [])
})

test('palette: a CSS colour keyword is a colour literal, and `black` is the excluded one', () => {
  const hits = findOffPaletteColors('.a { color: black; }', CSS)
  assert.equal(hits.length, 1)
  assert.equal(hits[0].value, 'black')
  assert.equal(hits[0].nearest.hex, '#1d1d1d')
})

test('palette: keywords are caught in a shorthand, an SVG attribute and a JS theme key', () => {
  assert.deepEqual(findOffPaletteColors('.a { border: 1px solid slategray; }', CSS).map((h) => h.value), ['slategray'])
  assert.deepEqual(findOffPaletteColors('<rect fill="tomato"></rect>', 'deck/x/resources/d.excalidraw.svg').map((h) => h.value), ['tomato'])
  assert.deepEqual(findOffPaletteColors("primaryTextColor: 'black',", 'packages/toolkit/setup/mermaid.ts').map((h) => h.value), ['black'])
})

test('palette: `white` IS weiss, and transparent/currentColor are not colours', () => {
  assert.deepEqual(findOffPaletteColors('.a { color: white; background: transparent; border-color: currentColor; }', CSS), [])
})

test('palette: a keyword only counts in value position, never in prose or an identifier', () => {
  const src = [
    '<div class="text-black bg-gray-100">the black box</div>', // class name + prose
    '.a { color: var(--gray); filter: grayscale(1); }', // token reference + filter
    '.b { background: url(tomato.png) no-repeat center; }', // a file name, not a colour
    '.c { white-space: nowrap; transition: color 150ms; }', // property names, not values
    "--miragon-font: Geist, 'Inter', Helvetica Neue, Arial, sans-serif;", // a font stack
  ].join('\n')
  assert.deepEqual(findOffPaletteColors(src, VUE), [])
})

test('palette: documentation of a forbidden colour inside a comment is not a violation', () => {
  // Exactly the shape theme.css uses: the file names #000000 to say the brand
  // excludes it, and lists the mesh stops to explain why they are off-palette.
  const src = [
    '/**',
    ' * schwarz #1D1D1D  text on light. NOT pure #000000 - the brand excludes it.',
    ' * mesh    #1A1A4E / #0D0D2B / #00C853, shader only.',
    ' */',
    '--miragon-black: #1D1D1D;   /* CI black, not #000000 */',
  ].join('\n')
  assert.deepEqual(findOffPaletteColors(src, CSS), [])
  assert.deepEqual(findOffPaletteColors(src, THEME), [])
})

test('palette: a // comment in a .vue script is exempt, but // in CSS is not a comment', () => {
  assert.deepEqual(findOffPaletteColors('// green is #00C853 in the mesh, off-palette here\nconst a = 1', VUE), [])
  // In CSS `//` starts nothing; a hex after it is a real declaration and must fail.
  const hits = findOffPaletteColors('.a { color: #64748B; } // not a comment', CSS)
  assert.equal(hits.length, 1)
})

test('palette: an <!-- --> comment is exempt in .vue and .svg', () => {
  assert.deepEqual(findOffPaletteColors('<!-- never use #64748B -->', VUE), [])
  assert.deepEqual(findOffPaletteColors('<!-- payload #F8FAFC -->', 'deck/x/resources/d.excalidraw.svg'), [])
})

test('palette: a URL is not a line comment (the rest of the line still gets scanned)', () => {
  const hits = findOffPaletteColors('const u = "https://x.dev/a" // ref\nconst c = "#64748B"', VUE)
  assert.deepEqual(hits.map((h) => h.hex), ['#64748b'])
})

test('palette: blanking keeps line and column positions intact', () => {
  const src = '/* #000000 */ #64748B'
  assert.equal(blankComments(src, '.css'), '              #64748B')
  assert.equal(findOffPaletteColors(src, CSS)[0].column, 14)
})

test('palette: the mesh-hero stops are palette values, the retired ones fail even in the shader', () => {
  const shader = 'packages/toolkit/components/backgrounds/BrandMeshBackground.vue'
  const mesh = "const COLORS = ['#335DE5', '#1D1D1D', '#00E676', '#335DE5', '#1D1D1D', '#00E676']"
  assert.deepEqual(findOffPaletteColors(mesh, shader), [])
  const retired = "const COLORS = ['#335DE5', '#1a1a4e', '#00E676', '#335DE5', '#0d0d2b', '#00C853']"
  assert.deepEqual(findOffPaletteColors(retired, shader).map((h) => h.hex), ['#1a1a4e', '#0d0d2b', '#00c853'])
  assert.ok(!allowedFor(shader).has('#00c853'))
})

test('palette: the repo itself is clean', async () => {
  await withRoot(REPO_ROOT, () => {
    const out = ruleById('brand-palette').check()
    assert.ok(Array.isArray(out), `rule was skipped: ${out.skipped}`)
    assert.deepEqual(out.map((o) => `${o.file}:${o.line} ${o.message}`), [])
  })
})

test('the rule reports a foreign colour in a toolkit stylesheet with its file and line', () =>
  withDeck({ [CSS]: '.a { color: #335DE5; }\n.b { color: #64748B; }\n' }, () => {
    const [violation, ...others] = ruleById('brand-palette').check()
    assert.deepEqual(others, [])
    assert.deepEqual([violation.file, violation.line], [CSS, 2])
    assert.match(violation.message, /^#64748B is not a Miragon palette colour \(nearest allowed: #2b50d4 /)
  }))

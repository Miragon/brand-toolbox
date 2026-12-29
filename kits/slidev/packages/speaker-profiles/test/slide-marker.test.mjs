import assert from 'node:assert/strict'
import test from 'node:test'
import { SlideIdAssigner } from '../src/slide-id-assigner.mjs'
import { SlideMarker } from '../src/slide-marker.mjs'

const createIdAssigner = chaptersByHash => new SlideIdAssigner(chaptersByHash)

function mark(frontmatter, { removeHidden = false } = {}) {
  const marker = new SlideMarker({ assigner: createIdAssigner(new Map()), hiddenIds: ['s-aaaaaaaa'], removeHidden })
  marker.mark('# Title', frontmatter)
  return frontmatter
}

test('a slide carries its id and chapter as data attributes only', () => {
  assert.deepEqual(mark({ id: 's-bbbbbbbb' }), { 'data-profile-id': 's-bbbbbbbb', 'data-profile-chapter': 'unknown' })
})

test('a slide the speaker hides is marked in dev and removed from a build', () => {
  assert.equal(mark({ id: 's-aaaaaaaa' })['data-profile-off'], true)
  const inBuild = mark({ id: 's-aaaaaaaa' }, { removeHidden: true })
  assert.equal(inBuild.hide, true)
  assert.equal('data-profile-off' in inBuild, false)
})

test('slides the author hides and src: wrappers stay as written', () => {
  for (const frontmatter of [{ hide: true, id: 's-aaaaaaaa' }, { disabled: true }, { src: './a.md' }])
    assert.deepEqual(mark({ ...frontmatter }), frontmatter)
})

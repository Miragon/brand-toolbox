import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { chapterLabel, hashContent } from '../identity.mjs'
import { SlideIdAssigner } from '../src/slide-id-assigner.mjs'

const createIdAssigner = chaptersByHash => new SlideIdAssigner(chaptersByHash)

const assignerFor = (content, chapter) => createIdAssigner(new Map([[hashContent(content), chapter]]))

test('the id in the frontmatter wins over the derived one', () => {
  assert.equal(assignerFor('a', '01-a').next('# Title', { id: ' s-12345678 ' }), 's-12345678')
})

test('slides sharing a title are counted per file', () => {
  const assigner = assignerFor('a', '01-a')
  assigner.startFile(['a'])
  assert.deepEqual([assigner.next('# Same', {}), assigner.next('# Same', {})], ['01-a/same', '01-a/same~2'])
  assigner.startFile(['another file'])
  assert.equal(assigner.next('# Same', {}), 'unknown/same')
})

test('a chapter is named after its folder, without the container folder', () => {
  const label = file => chapterLabel('/deck', path.join('/deck', file))
  assert.equal(label('chapter/03-bpmn/03-bpmn.md'), '03-bpmn')
  assert.equal(label('content/1-basics/02-models/slides.md'), '1-basics/02-models')
  assert.equal(label('slides.md'), 'slides')
})

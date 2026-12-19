// A <FlowMap> places its boxes and routes its arrows from the map file alone.
// These tests pin that layout: where a node lands, how an arrow between two
// boxes runs, and what a focus lights up and zooms to.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { edgePath, focusNames, layoutFlowMap } from '../utils/flowMap.ts'

const hiring = JSON.parse(
  readFileSync(new URL('../../../deck/chapter/04-diagrams/resources/hiring.flowmap.json', import.meta.url), 'utf8'),
)

test('columns share the width by weight, with a gap for the arrows between them, and label where their boxes start', () => {
  const map = layoutFlowMap({ columns: ['A', { label: 'B', width: 3 }], nodes: [{ id: 'a', label: 'A', col: 0, row: 0 }] })
  assert.deepEqual(
    map.headers.map((h) => [h.x, h.w]),
    [
      [20, 195],
      [315, 665],
    ],
  )
})

test('a node fills its cell, less the inset, and a rowSpan makes it taller', () => {
  const map = layoutFlowMap({
    columns: ['A'],
    nodes: [
      { id: 'a', label: 'A', col: 0, row: 0, rowSpan: 2 },
      { id: 'b', label: 'B', col: 0, row: 2 },
    ],
  })
  const [a, b] = map.nodes
  assert.equal(a.x, b.x)
  assert.equal(a.h, 2 * 140 - 50)
  assert.equal(b.h, 140 - 50)
  assert.equal(map.height, 36 + 3 * 140)
})

test('a half row sits a node between two rows and the map keeps whole rows', () => {
  const map = layoutFlowMap(hiring)
  const hire = map.nodes.find((n) => n.id === 'hire')
  assert.equal(hire.y, 36 + 0.5 * 140 + 25)
  assert.equal(map.height, 36 + 3 * 140)
})

test('an arrow between boxes that overlap vertically runs straight through the overlap', () => {
  assert.equal(edgePath({ x: 0, y: 0, w: 100, h: 100 }, { x: 200, y: 50, w: 100, h: 100 }), 'M100 75 L196 75')
})

test('an arrow between boxes at different heights curves from one to the other', () => {
  assert.match(edgePath({ x: 0, y: 0, w: 100, h: 100 }, { x: 200, y: 300, w: 100, h: 100 }), /^M100 75 C148 75 148 325 196 325$/)
})

test('an arrow in one column runs up or down through the middle', () => {
  assert.equal(edgePath({ x: 0, y: 200, w: 100, h: 50 }, { x: 0, y: 0, w: 100, h: 50 }), 'M50 200 L50 54')
  assert.equal(edgePath({ x: 0, y: 0, w: 100, h: 50 }, { x: 0, y: 200, w: 100, h: 50 }), 'M50 50 L50 196')
})

test('an edge can start or end at a group', () => {
  const map = layoutFlowMap(hiring)
  assert.ok(map.edges.some((e) => e.from === 'contact' && e.to === 'application'))
  assert.ok(map.edges.some((e) => e.from === 'process' && e.to === 'hire'))
  assert.equal(map.edges.length, hiring.edges.length)
})

test('without a focus everything is lit and the region is the whole map', () => {
  const map = layoutFlowMap(hiring)
  assert.ok([...map.nodes, ...map.groups, ...map.edges].every((x) => x.active))
  assert.deepEqual(map.region, { x: 0, y: 0, w: map.width, h: map.height })
})

test('a focus on an area lights its nodes, their group and the arrows touching them', () => {
  const map = layoutFlowMap(hiring, 'outcome')
  const lit = (list) => list.filter((x) => x.active).map((x) => x.id ?? `${x.from}>${x.to}`)
  assert.deepEqual(lit(map.nodes), ['hire', 'rejection'])
  assert.deepEqual(lit(map.groups), [])
  assert.deepEqual(lit(map.edges), ['process>hire', 'process>rejection'])
})

test('a focus on a group lights its members', () => {
  const map = layoutFlowMap(hiring, 'process')
  assert.deepEqual(
    map.nodes.filter((n) => n.active).map((n) => n.id),
    ['application', 'interview', 'offer'],
  )
})

test('the zoom keeps the full height and the column labels, and shows the focus whole', () => {
  for (const focus of ['talks', 'email', 'contact', 'hire']) {
    const map = layoutFlowMap(hiring, focus)
    assert.equal(map.region.y, 0)
    assert.equal(map.region.h, map.height)
    assert.ok(map.region.w < map.width)
    for (const n of map.nodes.filter((n) => n.active)) {
      assert.ok(n.x >= map.region.x && n.x + n.w <= map.region.x + map.region.w, `${focus}: ${n.id} in view`)
    }
  }
})

test('every focus zooms by the same scale, so moving between boxes never zooms in or out', () => {
  const sizes = new Set(hiring.nodes.map((n) => layoutFlowMap(hiring, n.id).region.w))
  for (const g of hiring.groups) sizes.add(layoutFlowMap(hiring, g.id).region.w)
  assert.equal(sizes.size, 1)
})

test('an unknown edge end is left out instead of breaking the map', () => {
  const map = layoutFlowMap({ columns: ['A'], nodes: [{ id: 'a', label: 'A', col: 0, row: 0 }], edges: [{ from: 'a', to: 'nope' }] })
  assert.deepEqual(map.edges, [])
})

test('a group whose nodes are all unknown is left out instead of breaking the map', () => {
  const map = layoutFlowMap({ columns: ['A'], nodes: [{ id: 'a', label: 'A', col: 0, row: 0 }], groups: [{ id: 'g', nodes: ['typo'] }] })
  assert.deepEqual(map.groups, [])
})

test('a focus can name a node, a group or an area, and nothing else', () => {
  const names = focusNames(hiring)
  for (const name of ['hire', 'contact', 'outcome']) assert.ok(names.has(name), name)
  assert.ok(!names.has('nope'))
})

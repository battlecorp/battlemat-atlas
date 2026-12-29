import assert from 'node:assert/strict'
import test from 'node:test'
import { district, raise, lotAt, temple, tavern, fountain, wall, street, market, canal, bridge, townMap, COVERS, COUNTRY, tree } from '@battlecorp/battlemat-atlas/town'
import { box, extent, inside, mix, nearest, overlap } from '@battlecorp/battlemat-atlas/core'
import { clashes, chart, crossing, label } from '@battlecorp/battlemat-atlas/atlas'
import * as towns from '../examples/towns.mjs'

const pieces = (one) => one.wings ?? [one.outline]
const outside = (area, one) => pieces(one).reduce((sum, p) => sum + extent(p) - overlap(area, p), 0)

test('the same town comes out twice, and another seed makes another', () => {
  const boundary = [[1, 1], [13, 1], [13, 10], [1, 10]], make = (seed) => String(district(boundary, { seed }))
  assert.equal(make(3), make(3))
  assert.notEqual(make(3), make(4))
  for (const [name, map] of Object.entries(towns)) assert.equal(townMap(map()), townMap(map()), name)
})

test('buildings fill their lot, and say where their door is', () => {
  for (const kind of ['house', 'shop', 'tavern', 'warehouse', 'guildhall', 'temple', 'townHall', 'barn', 'shed']) for (const turn of [0, 35, 180]) {
    const lot = lotAt(5, 5, 2, 2.4, turn), one = raise(kind, lot, { seed: 3 })
    assert.ok(outside(lot, one) < 0.01, kind)
    one.door.forEach((n, k) => assert.ok(Math.abs(n - mix(lot[0], lot[1], 0.5)[k]) < 1e-9))
    assert.ok(COVERS[one.cover], kind)
    if (!turn) assert.ok(one.door[1] > 5, 'the front is to the south')
  }
  assert.throws(() => raise('castle', lotAt(0, 0, 1, 1)), /no such building as castle/)
  assert.throws(() => raise('house', lotAt(0, 0, 1, 1), { roof: 'turf' }), /no such roof as turf/)
})

test('a wall has a gate wherever a street goes through it', () => {
  const ring = box(6, 6, 10, 8), road = street([[-1, 6], [6, 5.6], [13, 6.4]]), one = wall(ring, { closed: true, gates: [road, { at: [6, 2], name: 'Postern' }] })
  assert.equal(one.gates.length, 3)
  for (const { x, y } of one.gates) assert.ok(nearest([...ring, ring[0]], [x, y])[2] < 1e-6)
  for (const tower of one.towers) for (const { x, y } of one.gates) assert.ok(Math.hypot(tower.x - x, tower.y - y) > 0.5, 'no tower stands in a gate')
  assert.throws(() => wall(ring, { closed: true, gates: [street([[20, 20], [24, 20]])] }), /where a street crosses the wall/)
})

test('a market keeps its walks and what stands on it clear', () => {
  const square = box(5, 5, 7, 5, 12), one = market(square, { full: 1, clear: [{ x: 5, y: 5, r: 0.8 }], seed: 3 })
  assert.ok(one.stalls.length > 12)
  for (const { clear: [{ x, y }] } of one.stalls) { assert.ok(inside(square, x, y)); assert.ok(Math.hypot(x - 5, y - 5) > 1.1) }
})

test('a town is drawn on its own sheet or on a chart, with names from Atlas', () => {
  const quarter = district([[2, 2], [10, 2], [10, 8], [2, 8]]), name = label('Old Town', [6, 5]), sheet = townMap({ cols: 12, rows: 10, parts: [quarter, name] })
  assert.match(sheet, /^<svg [^>]*width="600" height="500"/)
  assert.match(sheet, /font-family:'Fondamento'/)
  assert.match(chart({ cols: 12, rows: 10, parts: [quarter, name] }), /^<svg /)
  for (const ground of Object.keys(COUNTRY)) assert.match(townMap({ cols: 4, rows: 4, ground, aged: false }), new RegExp(COUNTRY[ground].fill))
  assert.throws(() => townMap({ cols: 4, rows: 4, ground: 'lava' }), /no such ground as lava/)
  // Shade goes with the tree that throws it.
  const shaded = (parts) => (townMap({ cols: 6, rows: 6, parts, aged: false }).match(/<g fill="#231a12" opacity=".3">/g) ?? []).length
  assert.deepEqual([shaded([tree(3, 3)]), shaded([])], [1, 0])
})

test('clashes tells of buildings set down in one place, and not of names on a roof', () => {
  const hall = temple(5, 5, { name: 'The Minster' })
  assert.deepEqual(clashes([hall, label('The Minster', [5, 5])]), [])
  assert.deepEqual(clashes([hall, tavern(5.6, 5.8, { turn: 20, name: 'The Bell' })]), ['"The Minster" and "The Bell" are in each other\'s way at 5, 5.1'])
  assert.deepEqual(clashes([hall, tavern(8, 5)]), [])
  assert.match(clashes([hall, fountain(5, 4)])[0], /"The Minster" and a fountain/)
  // Houses that built themselves are not in the list.
  assert.deepEqual(clashes([district([[1, 1], [11, 1], [11, 9], [1, 9]], { keep: [hall] })]), [])
})

test('canals that meet run into each other', () => {
  const svg = townMap({ cols: 9, rows: 6, parts: [canal([[0, 3], [9, 3]], { width: 1 }), canal([[4, 0], [4, 3]], { width: 1 })] })
  // The strokes of both by how broad they are, in the order in which they are drawn: banks, water and where it is deep.
  const drawn = [...svg.matchAll(/fill="none" stroke="#[^"]*" stroke-width="([\d.]+)" stroke-linejoin="round"\/>/g)].map(([, w]) => +w).filter(w => w > 20), of = (from, to) => drawn.flatMap((w, i) => (w >= from && w < to ? [i] : []))
  const [deep, water, banks] = [of(20, 40), of(40, 51), of(51, 70)]
  assert.deepEqual([deep, water, banks].map(all => all.length), [2, 2, 6])
  assert.ok(Math.max(...banks) < Math.min(...water) && Math.max(...water) < Math.min(...deep))
})

test('the example towns are arranged without a clash', () => {
  for (const [name, map] of Object.entries(towns)) {
    const { cols, rows, parts } = map()
    assert.deepEqual(clashes(parts, [1, 1, cols - 1, rows - 1]), [], name)
  }
  const way = street([[0, 2], [6, 2]]), water = canal([[3, 0], [3, 5]])
  assert.match(String(bridge(...crossing(way.course, water.course))), /<path/)
})

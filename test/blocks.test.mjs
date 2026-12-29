import assert from 'node:assert/strict'
import test from 'node:test'
import { block, district, streetsOf, temple, canal, patterns } from '@battlecorp/battlemat-atlas/town'
import { box, extent, holds, inside, meets, mix, nearest, offEdge, overlap, round, within } from '@battlecorp/battlemat-atlas/core'

// Shapes that are hard to build on: thin, sharp, bent, round, and wound the other way.
const SHAPES = {
  square: [[1, 1], [7, 0.7], [7.4, 5], [1.2, 5.4]],
  strip: [[0, 0], [7, -0.3], [7, 1.5], [0, 1.9]],
  wedge: [[0, 0], [6, 0], [3, 5.4]],
  bent: [[0, 0], [3, 0.4], [6, -0.2], [6.2, 2.2], [3.6, 2.6], [3.4, 5.6], [0, 5.4]],
  round: round(3, 3, 3.2, 3.6, 18),
  widdershins: [[0, 0], [0, 5], [6, 5], [6, 0]],
}
const WAYS = [{}, { density: 1, wealth: 'poor' }, { density: 0.3, trade: 'farms' }, { trade: 'port', wealth: 'rich' }, { trade: { shop: 2, tavern: 1 }, alleys: false }]
const pieces = (one) => one.wings ?? [one.outline]
const shared = (a, b) => pieces(a).reduce((sum, p) => sum + pieces(b).reduce((more, q) => more + overlap(p, q), 0), 0)
const outside = (area, one) => pieces(one).reduce((sum, p) => sum + extent(p) - overlap(area, p), 0)

// What has to be so of any block, however it came about.
function sound(one, words) {
  const { outline, buildings, lots, alleys, faces } = one
  for (const building of buildings) assert.ok(outside(outline, building) < 0.01, `${words}: a ${building.kind} stands outside its block`)
  buildings.forEach((a, i) => { for (const b of buildings.slice(i + 1)) assert.ok(shared(a, b) < 0.005, `${words}: a ${a.kind} and a ${b.kind} stand in one place`) })
  for (const alley of alleys) for (const building of buildings) assert.ok(pieces(building).every((p) => overlap(p, alley.outline) < 0.005), `${words}: a ${building.kind} blocks an alley`)
  for (const { building, outline: lot } of lots) {
    if (!building) continue
    // Its door looks on a side of the block that is a street, with nothing in between.
    const n = outline.length, [a, b] = building.front, door = building.door, side = outline.map((p, i) => [offEdge([p, outline[(i + 1) % n]], door), i]).filter(([, i]) => faces[i]).sort((p, q) => p[0] - q[0])[0]
    assert.ok(side && side[0] < 0.62, `${words}: a ${building.kind} is ${side?.[0]} from the street`)
    const [x, y] = nearest([outline[side[1]], outline[(side[1] + 1) % n]], door), steps = Array.from({ length: 12 }, (_, k) => mix([x, y], door, k / 12))
    for (const other of buildings) if (other !== building) assert.ok(!pieces(other).some((p) => steps.some((step) => inside(p, ...step))), `${words}: a ${other.kind} stands before the door of a ${building.kind}`)
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.25, `${words}: a ${building.kind} has hardly a front`)
    assert.ok(outside(lot, building) < 0.01, `${words}: a ${building.kind} stands outside its lot`)
  }
}

test('a block of any shape is built up inside its outline, with a way to every door', () => {
  for (const [shape, outline] of Object.entries(SHAPES)) for (const [k, way] of WAYS.entries()) for (const seed of [1, 7]) {
    const one = block(outline, { ...way, seed })
    assert.ok(one.buildings.length > 2, `${shape} has buildings`)
    sound(one, `${shape}, ${k}, seed ${seed}`)
  }
})

test('a short bevel leaves the other fronts available for lots', () => {
  const shape = [[0, 0], [6, 0], [6, 4], [0.025, 4], [0, 3.975]]
  const one = block(shape)
  assert.ok(one.buildings.length > 0)
  sound(one, 'bevel')
  assert.equal(block(shape, { fronts: [false, false, false, true, false] }).lots.length, 0)
})

test('nothing is built on a clearing, however small, wherever it is', () => {
  for (let k = 0; k < 40; k++) {
    const outline = SHAPES[k % 2 ? 'square' : 'bent'], [x, y] = [0.6 + (k * 0.37) % 5.6, 0.7 + (k * 0.71) % 4], well = round(x, y, 0.1)
    for (const b of block(outline, { density: 1, clear: [well], seed: k }).buildings) assert.ok(pieces(b).every((p) => overlap(p, well) < 1e-9), `a ${b.kind} stands on the well at ${x}, ${y}`)
  }
})

test('only the sides of a block that are on a street have doors on them', () => {
  const outline = SHAPES.square, one = block(outline, { fronts: [true, false, false, false], seed: 3 })
  sound(one, 'one front')
  for (const { front: [a, b] } of one.lots.map((lot) => lot.building).filter(Boolean)) assert.ok(offEdge(outline.slice(0, 2), mix(a, b, 0.5)) < 0.5)
  // The same is so of an outline given the other way round.
  const turned = block([...outline].reverse(), { fronts: [false, false, true, false], seed: 3 })
  assert.equal(String(turned), String(one))
  assert.equal(block(outline, { fronts: [false, false, false, false] }).lots.length, 0)
})

test('a district is streets and sound blocks, whatever its pattern', () => {
  const boundary = [[1, 1], [21, 1], [20, 14], [2, 13]]
  for (const streets of [...patterns, [[[0, 7], [10, 6], [22, 7.4]]]]) {
    const one = district(boundary, { streets, density: 0.85, seed: 5 })
    assert.ok(one.blocks.length > 4 && one.streets.length > 2, String(streets))
    one.blocks.forEach((part, i) => sound(part, `${streets}, block ${i}`))
    // No house stands in a street.
    for (const { line, width } of one.streets) for (const building of one.buildings) for (const piece of pieces(building)) for (const p of piece) assert.ok(nearest(line, p)[2] > width / 2 - 0.05, `${streets}: a ${building.kind} stands in the street`)
  }
})

test('landmarks and clearings are built round, and nothing else in the town moves', () => {
  const boundary = [[1, 1], [21, 1], [21, 14], [1, 14]], options = { density: 0.8, seed: 42 }, plain = district(boundary, options)
  const place = plain.blocks[3].outline.reduce(([x, y], [u, v], _, all) => [x + u / all.length, y + v / all.length], [0, 0]), minster = temple(...place, { w: 1.2, d: 1.6 })
  const built = district(boundary, { ...options, streets: plain.streets, lanes: false, keep: [minster] })
  assert.ok(built.buildings.includes(minster) && built.at(...place) === minster)
  built.blocks.forEach((one) => sound({ ...one, lots: one.lots.filter((lot) => lot.building !== minster) }, 'with a minster'))
  const prints = (one) => new Set(one.buildings.map((b) => `${b.kind} ${JSON.stringify(b.outline)}`)), before = prints(plain), after = prints(built), gone = [...before].filter((b) => !after.has(b))
  assert.ok(gone.length < 14, `${gone.length} of ${before.size} buildings changed`)
  const clearing = { x: place[0], y: place[1], r: 1.4 }, cleared = district(boundary, { ...options, streets: plain.streets, lanes: false, clear: [clearing] })
  for (const b of cleared.buildings) assert.ok(!meets(b.outline, round(...place, 1.4)), `a ${b.kind} stands in the clearing`)
  // A river through the middle keeps its banks clear.
  const river = canal([[0, 4], [12, 8], [22, 7]], { width: 0.8 })
  for (const b of district(boundary, { ...options, clear: [river] }).buildings) for (const p of b.outline) assert.ok(nearest(river.line, p)[2] > 0.4)
})

test('one building can be changed, cleared or kept without disturbing its neighbours', () => {
  const boundary = [[1, 1], [15, 1], [15, 11], [1, 11]], options = { seed: 6, density: 0.9 }, first = district(boundary, options), house = first.lots.find((lot) => lot.building?.kind === 'house' && !lot.corner).building, at = house.door.map((n, k) => n + (house.lot[2][k] - n) * 0.3)
  assert.equal(first.at(...at), house)
  const others = (one, but) => one.buildings.filter((b) => b.on !== but.on && !inside(but.on.outline, ...mix(...b.front, 0.5)) && !holds(but.on.outline, b.outline)).map((b) => JSON.stringify([b.kind, b.outline, b.cover, b.seed]))
  const inn = district(boundary, { ...options, change: [{ at, kind: 'tavern', roof: 'thatched', name: 'The Bell' }] })
  assert.deepEqual([inn.at(...at).kind, inn.at(...at).cover, inn.at(...at).name], ['tavern', 'thatch', 'The Bell'])
  assert.deepEqual(others(inn, house), others(first, house))
  const bare = district(boundary, { ...options, change: [{ at, empty: true }] })
  assert.equal(bare.at(...at), null)
  assert.deepEqual(others(bare, house), others(first, house))
  // It can be carried over into another town that is laid out afresh.
  const again = district(boundary, { ...options, seed: 7, streets: first.streets, lanes: false, keep: [house] })
  assert.equal(again.at(...at), house)
  again.blocks.forEach((one) => sound({ ...one, lots: one.lots.filter((lot) => lot.building && lot.building !== house) }, 'kept'))
  assert.throws(() => district(boundary, { ...options, change: [{ at: [40, 40], kind: 'shop' }] }), /no lot to change at 40,40/)
})

test('the district in the README and the reference is as they say', () => {
  const minster = temple(12, 7, { name: 'The Minster' }), one = district([[2, 2], [22, 2], [22, 15], [2, 15]], { density: 0.8, wealth: 'modest', roofs: 'terracotta', streets: 'medieval', seed: 42, keep: [minster], change: [{ at: [5, 5], kind: 'tavern', name: 'The Bell' }] })
  assert.equal(one.at(12, 7), minster)
  assert.equal(one.at(5, 5).name, 'The Bell')
  assert.ok(one.buildings.filter((b) => ['house', 'shop'].includes(b.kind)).every((b) => b.cover === 'terracotta'))
})

test('streets lead to a square, which has fronts all round it', () => {
  const boundary = [[0, 0], [14, 0], [14, 12], [0, 12]], square = box(7, 6, 3, 2.4, 10)
  for (const streets of patterns) {
    const one = district(boundary, { streets, squares: [square], seed: 4 })
    assert.ok(one.streets.some(({ line, width }) => square.some((p) => nearest(line, p)[2] < 1.6 + width) || line.some((p) => inside(square, ...p))), streets)
    for (const b of one.buildings) assert.ok(pieces(b).every((p) => overlap(p, square) < 0.005), `${streets}: a ${b.kind} stands in the square`)
    assert.ok(one.blocks.flatMap((part) => part.faces).some((face) => face?.kind === 'square'), streets)
  }
  // Even where the ground is too small to be cut up.
  const small = district([[0, 0], [6, 0], [6, 5], [0, 5]], { squares: [box(3, 2.5, 1.4, 1)], size: 40 })
  assert.equal(small.streets.length, 1)
  for (const b of small.buildings) assert.ok(pieces(b).every((p) => overlap(p, box(3, 2.5, 1.4, 1)) < 0.005))
})

test('density, wealth and roofs do what they say', () => {
  const boundary = [[0, 0], [16, 0], [16, 12], [0, 12]], count = (o) => district(boundary, { seed: 2, ...o }).buildings
  const [sparse, middling, dense] = [0.2, 0.6, 1].map((density) => count({ density }).length)
  assert.ok(sparse < middling && middling < dense, `${sparse}, ${middling}, ${dense}`)
  assert.ok(count({ roofs: 'slate', trade: { house: 1 } }).every((b) => b.cover === 'slate'))
  assert.ok(count({ wealth: 'rich' }).length < count({ wealth: 'poor' }).length)
  assert.ok(count({ trade: 'port' }).some((b) => b.kind === 'warehouse'))
})

test('street patterns require a positive finite block size', () => {
  const area = box(5, 5, 10, 10)
  for (const pattern of patterns) for (const size of [0, -1, NaN, Infinity]) {
    assert.throws(() => streetsOf(area, { pattern, size }), RangeError)
  }
  assert.throws(() => district(area, { streets: 'radial', size: 0 }), RangeError)
})

test('streets keep off what they are told to', () => {
  const area = [[0, 0], [20, 0], [20, 14], [0, 14]], keep = box(10, 7, 3, 3)
  for (const pattern of patterns) for (const { line } of streetsOf(area, { pattern, spare: [keep], seed: 2 })) {
    for (const p of line) assert.ok(!inside(keep, ...p), pattern)
    assert.deepEqual(within(keep, line), [], pattern)
  }
  assert.throws(() => streetsOf(area, { pattern: 'star' }), /no such pattern as star/)
})

test('a lane to a square never cuts through reserved ground', () => {
  const boundary = box(5, 5, 10, 10), square = box(5, 5, 2, 2)
  const clear = [box(5, 2, 4, 1), box(5, 8, 4, 1), box(2, 5, 1, 4), box(8, 5, 1, 4)]
  const one = district(boundary, { streets: [], lanes: false, squares: [square], clear })
  for (const { line } of one.streets) for (const area of clear) assert.deepEqual(within(area, line), [])
  assert.ok(one.buildings.every(b => !meets(b.outline, square)))
})

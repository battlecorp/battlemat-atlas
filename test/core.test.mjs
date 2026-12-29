import assert from 'node:assert/strict'
import test from 'node:test'
import * as core from '@battlecorp/battlemat-atlas/core'
import * as atlas from '@battlecorp/battlemat-atlas/atlas'
import * as ink from '@battlecorp/battlemat-atlas/ink'

const { box, round, extent, clockwise, turning, centre, convex, pieces, common, overlap, meets, holds, between, parted, inset, around, severed, within, strokes, lie, hull, plain, reach, inside, beside, meetings, nearest, hash, rng } = core
const near = (a, b, by = 1e-6, words) => assert.ok(Math.abs(a - b) <= by, words ?? `${a} is not within ${by} of ${b}`)
const L = [[0, 0], [4, 0], [4, 1], [1, 1], [1, 4], [0, 4]]
// An independent measure: the share of many points of a box that a test holds for.
const sampled = (holding, [l, t, r, b], n = 240) => { let sum = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (holding(l + ((i + 0.5) / n) * (r - l), t + ((j + 0.5) / n) * (b - t))) sum++; return (sum / n / n) * (r - l) * (b - t) }

test('areas are measured, and overlaps agree with counting points', () => {
  assert.equal(extent(L), 7)
  assert.ok(turning(L) > 0 && turning(clockwise([...L].reverse())) > 0)
  centre(box(3, 2, 4, 1, 30)).forEach((n, k) => near(n, [3, 2][k]))
  assert.equal(convex(L), false)
  near(pieces(L).reduce((sum, piece) => sum + extent(piece), 0), 7)
  near(extent(common(box(0, 0, 2, 2), box(1, 1, 2, 2))), 1)
  const r = rng(9)
  for (let k = 0; k < 12; k++) {
    const a = L.map(([x, y]) => [x + r() * 0.4, y + r() * 0.4]), b = box(1 + r() * 2, 1 + r() * 2, 1 + r() * 3, 0.5 + r() * 2, r() * 180)
    near(overlap(a, b), sampled((x, y) => inside(a, x, y) && inside(b, x, y), [-1, -1, 6, 6]), 0.03)
  }
})

test('areas know what they hold, meet and lie apart from', () => {
  assert.ok(holds(box(0, 0, 4, 4), box(0.5, 0.5, 1, 1, 20)))
  assert.ok(!holds(L, box(2, 2, 1, 1)) && !holds(L, box(1, 1, 1.4, 1.4)))
  assert.ok(meets(L, box(1, 1, 1, 1)) && !meets(L, box(3, 3, 1, 1)))
  near(between(box(0, 0, 2, 2), box(4, 0, 2, 2)), 2)
  near(reach(box(0, 0, 2, 2), [0, 0], 0)[0], 1)
  assert.equal(hull([...L, [0.5, 0.5]]).length, 5)
  assert.equal(plain([[0, 0], [1, 0.001], [2, 0], [2, 2]], 0.01).length, 3)
  const [head, long, wide] = lie(box(0, 0, 5, 2, 25))
  near(long, 5); near(wide, 2); near(Math.abs(Math.cos(head - (25 * Math.PI) / 180)), 1)
})

test('ways part an area into what is left between them', () => {
  const area = box(5, 5, 10, 10), cross = [{ line: [[5, -1], [5, 11]], width: 1 }, { line: [[-1, 5], [11, 5]], width: 1 }], left = parted(area, cross)
  assert.equal(left.length, 4)
  for (const one of left) { near(extent(one), 4.5 * 4.5, 0.2); assert.ok(turning(one) > 0); assert.ok(one.length < 8, 'the corners are clean') }
  const round_ = parted(area, [], [round(5, 0, 3)])
  near(extent(round_[0]), 100 - (Math.PI * 9) / 2, 0.6)
  near(extent(inset(area, 1)[0]), 64, 0.4)
  const ring = around(box(5, 5, 4, 4), 1)
  near(extent(ring), 16 + 16 + Math.PI, 0.4)
  assert.ok(holds(ring, box(5, 5, 4, 4)))
  const halves = severed(area, [[3, 0], [4, 5], [3, 10]])
  near(halves.reduce((sum, half) => sum + extent(half), 0), 100)
  assert.deepEqual(within(L, [[-1, 0.5], [6, 0.5]]).map((run) => run.map(([x]) => Math.round(x * 100) / 100)), [[0, 4]])
  assert.equal(within(L, [[0.5, 5], [0.5, 3], [3, 0.5], [3, 3]]).length, 2)
  // Hatching finds both arms of an area that turns a corner, and nothing between them.
  const arms = strokes([[0, 0], [3, 0], [3, 3], [2, 3], [2, 1], [1, 1], [1, 3], [0, 3]], 0, 0.7).filter(([p]) => p[1] > 1)
  assert.ok(arms.length >= 4 && arms.length % 2 === 0)
  for (const [p, q] of arms) near(Math.abs(q[0] - p[0]), 1, 1e-6)
})

test('enclosed cutouts stay out of every piece of ground', () => {
  const area = box(5, 5, 10, 10)
  for (const holes of [[box(5, 5, 2, 2)], [box(2, 2, 1, 1), box(3, 6, 2, 3), box(8, 6, 1, 1)]]) {
    const left = parted(area, [], holes)
    near(left.reduce((sum, ring) => sum + extent(ring), 0), 100 - holes.reduce((sum, hole) => sum + extent(hole), 0), 0.01)
    for (const [i, ring] of left.entries()) {
      assert.ok(turning(ring) > 0)
      for (const other of [...holes, ...left.slice(i + 1)]) near(overlap(ring, other), 0, 0.001)
    }
  }
  // Opening the hole on one side of a street leaves the opposite block intact.
  const street = { line: [[5, 0], [5, 10]], width: 1 }
  const parts = parted(area, [street], [{ area: box(2, 5, 1, 1), margin: 0.5 }])
  assert.deepEqual(parts.filter(ring => inside(ring, 7, 5)), parted(area, [street]).filter(ring => inside(ring, 7, 5)))
  assert.ok(!parts.some(ring => inside(ring, 2.75, 5.25)))
})

test('lines run beside each other and find every crossing', () => {
  const line = [[0, 0], [4, 0], [4, 4]]
  for (const off of [0.5, -0.5]) for (const p of beside(line, off)) assert.ok(nearest(line, p)[2] > 0.39 && nearest(line, p)[2] < 0.51)
  assert.deepEqual(beside([[0, 0], [2, 0]], 1).at(0), [0, 1])
  assert.equal(meetings([[0, 0], [10, 0]], [[1, -1], [2, 1], [3, -1], [4, 1]]).length, 3)
})

test('anything that takes up ground says which, and lines keep clear of it', () => {
  const { groundOf, misses } = core
  near(extent(groundOf({ x: 1, y: 1, w: 2, h: 3 })[0]), 6)
  near(extent(groundOf({ x: 0, y: 0, r: 1 })[0]), Math.PI, 0.1)
  const way = groundOf({ line: [[0, 0], [4, 0], [4, 3]], width: 1 })
  assert.equal(way.length, 2)
  assert.ok(way.every((one) => turning(one) > 0)); near(way.reduce((sum, one) => sum + extent(one), 0), 7)
  assert.equal(groundOf({ outline: L })[0], L)
  assert.ok(misses([[0, 0], [10, 0]], 0.9, [box(5, 2, 2, 2)]) && !misses([[0, 0], [10, 0]], 1.1, [box(5, 2, 2, 2)]))
  assert.ok(!misses([[0, 5], [10, 5]], 0.2, [box(5, 5, 2, 2)]))
  assert.ok(misses([[0, 5], [0, 0], [10, 0], [10, 5]], 0.2, [box(5, 5, 2, 2)]))
})

test('the styles share what core has, under the names they had', () => {
  for (const name of ['mix', 'smooth', 'course', 'inside', 'field', 'isolines', 'scatter', 'seedAt', 'soundings']) assert.equal(atlas[name], core[name], name)
  for (const name of ['hash', 'noise']) assert.equal(ink[name], core[name], name)
  assert.equal(hash(3, 4, 5), hash(3, 4, 5))
})

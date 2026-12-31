import assert from 'node:assert/strict'
import test from 'node:test'
import { floorPlan, standing, outlines, sheet, line, path, chest, table, wallPieces } from '@battlecorp/battlemat-atlas/ink'
import { draw, plan as hall, walls } from '../examples/hall.mjs'

test('a chasm allows sight but requires a bridge for walking', () => {
  for (const bridge of [false, true]) {
    const d = floorPlan(10, 6)
    d.room('west', 1, 'West', 'A', [[1, 1, 3, 3]])
    d.room('east', 2, 'East', 'A', [[6, 1, 3, 3]])
    if (bridge) {
      d.bridge('bridge', 3, 'Bridge', 'A', [4, 2, 2, 1])
      d.arch('v', 4, 2)
      d.door('v', 6, 2)
    }
    d.chasm('gap', 'Gap', 'A', { 1: [4, 5], 2: [4, 5], 3: [4, 5] })
    const plan = d.finish()
    assert.ok(plan.isOpen(4, 1))
    assert.deepEqual(plan.unreachable([1, 1]), bridge ? [] : ['east'])
    assert.throws(() => plan.unreachable([4, 1]), /entry/)
  }
})

test('links cannot occupy the same edge, even in part', () => {
  for (const y of [1, 2, 3]) {
    const d = floorPlan(8, 6)
    d.room('west', 1, 'West', 'A', [[1, 1, 3, 4]])
    d.room('east', 2, 'East', 'A', [[4, 1, 3, 4]])
    d.door('v', 4, 1, 2)
    if (y === 1) d.door('v', 4, 1, 2)
    else d.arch('v', 4, y, 2)
    if (y === 3) assert.equal(d.finish().doors.length, 1)
    else assert.throws(() => d.finish(), /overlaps/)
  }
})

test('ink rendering is repeatable across other drawings and nested sheets', () => {
  const first = draw()
  const d = floorPlan(8, 6)
  d.room('room', 1, 'Room', 'A', [[1, 1, 4, 4]])
  const plan = d.finish()
  const options = { plan, shapes: outlines(plan) }
  const small = sheet(options)
  const nested = sheet({ ...options, margins: () => { sheet(options); return '' } })
  assert.ok(small === nested)
  line([[0, 0], [1, 2]])
  assert.ok(first === draw())
})

test('sheet decorations are independent and preserve the floor, walls and door', () => {
  const shapes = outlines(hall), options = { plan: hall, shapes }
  const original = sheet(options)
  const floor = svg => svg.match(/<clipPath id="sheet-floor">.*?<\/clipPath>/)[0]
  for (const grid of [false, true]) for (const numbers of [false, true]) for (const border of [false, true]) {
    const svg = sheet({ ...options, grid, numbers, border })
    assert.equal(svg.split('\n')[0], original.split('\n')[0])
    assert.equal(floor(svg), floor(original))
    assert.equal(svg.includes('stroke="#4d3d2a"'), grid)
    assert.equal(svg.includes('<text '), numbers)
    assert.equal(svg.includes('@font-face'), numbers)
    assert.equal(svg.includes('stroke-width="4.5"'), border)
    assert.deepEqual(wallPieces(hall, shapes), walls)
    if (grid && numbers && border) assert.ok(svg === original)
  }
})

test('one thing more on an ink sheet leaves every other line as it was', () => {
  const d = floorPlan(10, 8)
  d.room('hall', 1, 'Hall', 'A', [[1, 1, 4, 6]])
  d.room('cell', 2, 'Cell', 'A', [[5, 1, 4, 6]])
  d.door('v', 5, 3)
  const plan = d.finish(), shapes = outlines(plan), extra = () => chest(1.5, 1.5)
  const drawn = more => sheet({ plan, shapes, furniture: () => ({ under: more() + table(2, 4, 2, 1), over: table(6, 2, 1, 2) }) })
  assert.ok(drawn(extra).includes(extra()), 'a chest looks the same on a sheet as by itself')
  assert.ok(drawn(extra).replace(extra(), '') === drawn(() => ''), 'the rest of the sheet has changed')
  // Nor does a line waver anew for being carried further.
  assert.ok(path([[1, 1], [6, 1], [6, 4]]).startsWith(path([[1, 1], [6, 1]])))
})

test('the hall has a removable door and a clear route to the well', () => {
  const doors = walls.filter(piece => piece.kind === 'door')
  assert.equal(doors.length, 1)
  assert.deepEqual(doors[0].start, { x: 14, y: 5 })
  assert.deepEqual(doors[0].end, { x: 14, y: 7 })
  assert.equal(new Set(walls.map(piece => piece.id)).size, walls.length)
  assert.deepEqual(hall.unreachable([4, 4]), [])
})

test('placement checks accept named and numeric footprints without game documents', () => {
  const { place, problems } = standing(hall)
  place('statue', 'hall', [4, 4], 'large')
  place('chest', 'hall', [6, 4], 2)
  assert.deepEqual(problems, [])
  place('pot', 'hall', [5, 5])
  assert.match(problems.pop(), /shares cell 5,5 with statue/)
  place('bench', 'hall', [6, 5])
  assert.match(problems.pop(), /shares cell 6,5 with chest/)
  const custom = standing(hall, { cart: 2 })
  custom.place('wagon', 'hall', [3, 3], 'cart')
  assert.deepEqual(custom.problems, [])
  custom.place('hay', 'hall', [4, 4])
  assert.match(custom.problems.pop(), /shares cell 4,4 with wagon/)
  custom.place('bad', 'hall', [7, 6], 'other')
  assert.match(custom.problems.pop(), /no such size/)
})

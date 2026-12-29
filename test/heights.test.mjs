import assert from 'node:assert/strict'
import test from 'node:test'
import * as atlas from '@battlecorp/battlemat-atlas/atlas'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { above, blob, box, centre, course, craggy, extent, flowing, groundOf, inside, levels, meetings, misses, nearest, overlap, passOf, raised, reading, reliefOf, rng, round, slopeAt, terrain } from '@battlecorp/battlemat-atlas/core'

const DEG = Math.PI / 180, sheet = [0, 0, 16, 12], of = (things, kind) => things.filter(one => one.kind === kind)
const apart = (a, b) => Math.abs(((a - b + 540) % 360) - 180)
// Heights along a line, from the least to the most.
const spread = (land, points) => { const all = points.map(([x, y]) => reading(land, x, y)); return Math.max(...all) - Math.min(...all) }

test('the land has the heights that its forms give it', () => {
  const smooth = { rough: 0 }, hill = terrain(sheet, [{ hill: [8, 6], r: 4, height: 3 }], smooth)
  assert.ok(Math.abs(reading(hill, 8, 6) - 3) < 0.05)
  assert.ok(reading(hill, 13, 6) === 0 && reading(hill, 10, 6) > reading(hill, 11, 6))
  const table = terrain(sheet, [{ plateau: box(8, 6, 6, 4), height: 2, edge: 1 }, { hollow: box(8, 6, 3, 2), depth: 1, edge: 0.5 }], smooth)
  assert.ok(Math.abs(reading(table, 5.6, 6) - 2) < 1e-6 && Math.abs(reading(table, 8, 6) - 1) < 1e-6 && reading(table, 1, 1) === 0)
  const slope = terrain(sheet, [{ tilt: 0, rise: 0.2 }], smooth)
  assert.ok(Math.abs(reading(slope, 12, 3) - reading(slope, 2, 9) - 2) < 1e-6)
  assert.throws(() => terrain(sheet, [{ crater: [3, 3] }]), /there is no such form of the land as crater: choose from hill/)
})

test('a road and a camp lie level on rough ground', () => {
  for (const seed of [1, 2, 3]) {
    const line = [[0, 9], [8, 7], [16, 8]], camp = round(8, 3.4, 2.4, 1.6), land = terrain(sheet, [{ hill: [6, 4], r: 5, height: 3 }, { hill: [12, 5], r: 4, height: 2 }, { valley: line, width: 1.6, edge: 1.5 }, { level: camp, edge: 1 }], { rough: 0.8, seed })
    assert.ok(spread(land, course(line).every(0.25)) < 0.02, 'the road')
    assert.ok(spread(land, camp) < 0.02 && spread(land, [[8, 3.4], [7, 3.4], [9.4, 3.8]]) < 0.02, 'the camp')
  }
})

test('water runs down a slope, and higher ground is to the right of a level', () => {
  const land = terrain(sheet, [{ hill: [8, 6], r: 5, height: 3 }], { rough: 0 })
  for (const turn of [0, 70, 160, 250, 300]) {
    const { steep, heading } = slopeAt(land, 8 + 2.5 * Math.cos(turn * DEG), 6 + 2.5 * Math.sin(turn * DEG))
    assert.ok(apart(heading, turn) < 3 && steep > 0.5, `${heading} at ${turn}`)
  }
  const ways = levels(land, 1)
  assert.equal(ways.length, 1)
  for (const [x, y, a] of ways[0].every(0.6)) assert.ok(reading(land, x - Math.sin(a) * 0.3, y + Math.cos(a) * 0.3) > reading(land, x + Math.sin(a) * 0.3, y - Math.cos(a) * 0.3))
  // What is above a level is the ground inside of that line.
  const [top] = above(land, 1)
  assert.ok(Math.abs(extent(top) - Math.PI * (Math.hypot(ways[0].at(0)[0] - 8, ways[0].at(0)[1] - 6)) ** 2) < 1)
  assert.ok(inside(top, 8, 6) && !inside(top, 12.5, 6))
})

test('the ground breaks into ledges where it is steep, each facing down', () => {
  const land = terrain(sheet, [{ plateau: box(4, 6, 6, 9), height: 3, edge: 1 }, { hill: [12, 6], r: 3.8, height: 1.4 }], { rough: 0.3, seed: 2 }), { things } = reliefOf(land, { steep: 0.9 }), ledges = of(things, 'ledge')
  assert.ok(ledges.length > 2)
  for (const { line, side, drop } of ledges) {
    assert.ok(line.every(([x]) => x < 8.6), 'a gentle hill has no ledges')
    for (const [x, y, a] of course(line).every(0.8)) { const off = side * (drop / 2 + 0.1); assert.ok(reading(land, x - Math.sin(a) * off, y + Math.cos(a) * off) < reading(land, x + Math.sin(a) * off, y - Math.cos(a) * off), 'it falls to its own side') }
  }
  assert.ok(reliefOf(land, { every: 0.5 }).things.length > things.length)
  for (const wrong of [{ every: 0 }, { low: 0 }]) assert.throws(() => reliefOf(land, wrong), RangeError)
})

test('high ground throws its shadow away from the light, and further when that is low', () => {
  const land = terrain([-4, -4, 20, 16], [{ plateau: round(8, 6, 1.6), height: 3, edge: 0.3 }], { rough: 0 }), shadow = options => of(reliefOf(land, options).things, 'shading').find(one => one.cast).areas.flat()
  for (const light of [0, 90, 225, 300]) {
    const [x, y] = centre(shadow({ light }))
    assert.ok(apart(Math.atan2(y - 6, x - 8) / DEG, light + 180) < 12, `lit from ${light}`)
  }
  const far = low => Math.max(...shadow({ light: 180, low }).map(([x]) => x))
  assert.ok(far(0.6) > far(1.2) + 1.5)
})

// An outline of rock used to be dropped whole, for its ends crossed.
test('rock that goes all the way round a hill is drawn', () => {
  const ring = [...round(4, 4, 2.4), round(4, 4, 2.4)[0]], open = [[0, 0], [3, 0.4], [6, 0]], faces = svg => (svg.match(/Z/g) ?? []).length
  for (const seed of [1, 2, 3, 4]) {
    const broken = craggy(ring, { seed })
    assert.ok(broken.length > 30 && Math.hypot(broken[0][0] - broken.at(-1)[0], broken[0][1] - broken.at(-1)[1]) < 1e-9)
    assert.ok(Math.abs(extent(broken) - extent(ring)) < 2)
    assert.ok(faces(paint.ledge(ring, rng(seed))) > faces(paint.ledge(open, rng(seed))))
  }
  assert.ok(ink.ledge(ring).length > ink.ledge(open).length)
})

test('a ring has no corner where it begins', () => {
  const turn = ([ax, ay], [bx, by], [cx, cy]) => apart(Math.atan2(cy - by, cx - bx) / DEG, Math.atan2(by - ay, bx - ax) / DEG), ring = [...round(4, 4, 2.4, 2.4, 8), round(4, 4, 2.4, 2.4, 8)[0]], way = flowing(ring)
  assert.deepEqual(way[0], way.at(-1))
  assert.ok(turn(way.at(-2), way[0], way[1]) < 8, `it turns by ${turn(way.at(-2), way[0], way[1])} degrees`)
  assert.deepEqual(flowing([[0, 0], [2, 1], [4, 0]]), atlas.smooth([[0, 0], [2, 1], [4, 0]]))
})

// The notches of the edge, moved out by half its drop, used to run through each other.
test('a high ledge comes down in two steps that cross neither themselves nor each other', () => {
  const steps = svg => [...svg.matchAll(/<path d="M([^"]*)" fill="none"/g)].map(([, d]) => d.split('L').map(p => p.split(' ').map(Number)))
  const knots = line => { let sum = 0; for (let i = 2; i < line.length - 1; i++) sum += meetings(line.slice(0, i), line.slice(i, i + 2)).length; return sum }
  for (let seed = 1; seed <= 40; seed++) {
    const r = rng(seed), ring = seed % 4 === 0, line = [[10, 10]], side = seed % 2 ? 1 : -1, drop = 0.8 + r() * 0.6
    for (let k = 0, h = r() * 6; k < 5; k++) { h += (r() - 0.5) * 2.2; const [x, y] = line.at(-1), long = 1.4 + r() * 2.2; line.push([x + Math.cos(h) * long, y + Math.sin(h) * long]) }
    const round = blob(10, 10, 2.6, 2.2, { seed }), [lower, edge, ...rest] = steps(ink.ledge(ring ? [...round, round[0]] : line, { side, drop, seed }))
    assert.ok(edge && !rest.length)
    assert.equal(knots(lower), knots(edge), `ledge ${seed} crosses itself`)
    assert.equal(meetings(lower, edge).length, 0, `the steps of ledge ${seed} cross`)
    if (ring) assert.ok(Math.hypot(lower[0][0] - lower.at(-1)[0], lower[0][1] - lower.at(-1)[1]) < 1, `ledge ${seed} has a gap in it`)
  }
})

test('Atlas draws the same ground from its spines or from a field', () => {
  const spines = [[[2, 6], [7, 4], [13, 6]]]
  assert.ok(String(atlas.contours(spines, { height: 5, breadth: 4, step: 1 })) === String(atlas.contours(raised(spines, { height: 5, breadth: 4 }), { step: 1 })))
  for (const draw of ['contours', 'hachures']) assert.ok(/<path/.test(String(atlas[draw](terrain(sheet, [{ hill: [8, 6], r: 5, height: 4 }])))), draw)
})

const field = box(12, 8, 26, 18), high = (pass, x, y) => reading(pass.land, x, y)
test('a pass has a level road, with a bridge over the gorge, and room for what is there', () => {
  const tower = { kind: 'column', x: 5, y: 2.4, r: 1 }, camp = round(18, 13.6, 2.6, 2), road = { line: [[-1, 8], [8, 7], [16, 8.4], [25, 7.6]], width: 1.4 }
  for (const [seed, more] of [[1, { road }], [2, { road, biome: 'tundra', snow: 0.8 }], [5, { road: { line: [[-1, 6], [10, 9], [25, 8]], width: 1.8 } }]]) {
    const pass = passOf(field, { gorge: true, cave: true, keep: [tower], clear: [camp], seed, ...more }), { road: way, gorge, bridges, things } = pass
    assert.ok(spread(pass.land, course(way.line).every(0.3).filter(([x]) => x > -0.9 && x < 24.9)) < 0.05, 'the road is level')
    assert.ok(high(pass, 8, 0) > 1 && high(pass, 8, 16) > 1, 'it lies between heights')
    assert.ok(bridges.length > 0 && bridges.every(({ line: [a, b] }) => nearest(gorge.line, a)[2] > gorge.width / 2 && nearest(gorge.line, b)[2] > gorge.width / 2), 'a bridge spans the gorge')
    assert.equal(pass.entrances.length, 2)
    assert.ok(spread(pass.land, camp) < 0.05 && spread(pass.land, groundOf(tower)[0]) < 0.05, 'what is placed stands level')
    for (const one of things) {
      if (['shading', 'snowfield', 'road', 'ravine', 'bridge'].includes(one.kind)) continue
      // Leaves may hang over the edge of a road, but nothing has its foot there.
      const areas = ['tree', 'bush', 'fern', 'tussock', 'flowers'].includes(one.kind) ? [round(one.x, one.y, one.r * 0.25)] : groundOf(one)
      assert.ok(misses(way.line, way.width / 2 - 0.05, areas), `${one.kind} on the road`)
      if (one.kind !== 'ledge' && one.kind !== 'tree') assert.ok(areas.every(area => overlap(area, camp) < 0.05 && overlap(area, groundOf(tower)[0]) < 0.05), `${one.kind} on what is there`)
    }
    if (pass.cave) { const [x, y, a] = pass.cave; assert.ok(high(pass, x + Math.cos(a * DEG), y + Math.sin(a * DEG)) < high(pass, x - Math.cos(a * DEG), y - Math.sin(a * DEG)), 'the cave opens downhill') }
  }
  assert.throws(() => passOf(field, { biome: 'moon' }), /there is no such country as moon: choose from/)
})

test('snow comes down from above, and never on to the road', () => {
  const lies = snow => of(passOf(field, { snow, seed: 3 }).things, 'snowfield').flatMap(one => one.areas), [none, some, most] = [0, 0.3, 0.8].map(lies), { road } = passOf(field, { seed: 3 }), white = areas => areas.reduce((sum, area) => sum + extent(area), 0)
  assert.equal(none.length, 0)
  assert.ok(white(most) > white(some) * 1.3 && white(some) > 10)
  for (const [x, y] of course(road.line).every(0.5)) assert.equal(most.filter(area => inside(area, x, y)).length % 2, 0)
})

test('the road is level even where cleared ground comes up to it', () => {
  const road = { line: [[-1, 8], [25, 8]], width: 1.4 }, pass = passOf(field, { road, clear: [round(8, 11, 4, 3)], seed: 2 })
  assert.ok(spread(pass.land, course(road.line).every(0.3).filter(([x]) => x > -0.9 && x < 24.9)) < 0.05)
  for (const { line } of of(pass.things, 'ledge')) assert.ok(line.every(point => nearest(road.line, point)[2] > 0.7))
})

test('a pass is the same each time, and what is placed changes it only nearby', () => {
  const options = { gorge: true, seed: 4 }, one = passOf(field, options), camp = round(4.5, 13.4, 2.2, 1.8), two = passOf(field, { ...options, clear: [camp] })
  assert.deepEqual(passOf(field, options).things, one.things)
  assert.ok(!('land' in JSON.parse(JSON.stringify(one.things))))
  const far = things => things.filter(({ kind, x }) => ['tree', 'boulder', 'bush', 'fern'].includes(kind) && x > 14).map(({ kind, x, y, r }) => [kind, x, y, r].join()).sort()
  assert.ok(far(one.things).length > 5)
  assert.deepEqual(far(two.things), far(one.things))
})

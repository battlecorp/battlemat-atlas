import assert from 'node:assert/strict'
import test from 'node:test'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { CAMPS, TRADES, box, campOf, clearingOf, extent, groundOf, inside, laid, marketOf, meets, misses, moved, overlap, templeOf, woodsOf } from '@battlecorp/battlemat-atlas/core'
import { castle, street, village } from '@battlecorp/battlemat-atlas/town'

const field = box(13, 9, 24, 16), trail = { line: [[-1, 13], [7, 11], [13, 9]], width: 1.2 }, SEEDS = [1, 2, 3, 4, 5, 6]
// What lies flat, and can be walked on.
const FLAT = ['trodden', 'paving', 'podium', 'dais', 'moss', 'leaves', 'flowers', 'fern', 'tussock']
const solid = things => things.filter(({ kind }) => !FLAT.includes(kind)), of = (things, ...kinds) => things.filter(({ kind }) => kinds.includes(kind))
const spot = ({ kind, x, y, turn, seed }) => [kind, x, y, turn, seed].join(), spots = things => new Set(things.map(spot))
const camps = options => Object.keys(CAMPS).flatMap(style => SEEDS.map(seed => campOf(field, { style, seed, ...options })))
const hits = (one, area) => groundOf(one).some(ground => (ground.length > 2 ? overlap(ground, area) > 1e-3 : meets(ground, area)))

test('a camp stands clear of what is placed, and its ways in are open', () => {
  const cart = { x: 18, y: 6, outline: box(18, 6, 2.4, 1.4, 30) }, pit = { x: 6, y: 5, r: 1.4 }
  for (const camp of camps({ paths: [trail], keep: [cart], clear: [pit] })) {
    const [[x, y]] = camp.entrances, stands = solid(camp.things)
    assert.equal(camp.entrances.length, 1)
    assert.ok(of(stands, 'tent').length > 3)
    for (const one of stands) {
      assert.ok(!hits(one, cart.outline), `${one.kind} in the cart`)
      assert.ok(!hits(one, groundOf(pit)[0]), `${one.kind} in the pit`)
      if (one.kind !== 'fire') assert.ok(misses([[x, y], [7, 11]], 0.55, groundOf(one)), `${one.kind} on the trail`)
    }
    // No tent, crate or cart stands in another, or in the fence.
    for (const { line } of of(stands, 'palisade')) for (const one of of(stands, 'tent', 'crate', 'barrel', 'chest', 'sack')) assert.ok(misses(line, 0.05, groundOf(one)), `${one.kind} in the fence`)
    const taken = of(stands, 'tent', 'crate', 'barrel', 'chest', 'sack', 'fire', 'lookout')
    for (const [i, a] of taken.entries()) for (const b of taken.slice(i + 1)) assert.ok(!groundOf(a).some(area => hits(b, area)), `${a.kind} in a ${b.kind}`)
  }
})

test('more density adds tents and stalls, and moves none', () => {
  for (const seed of SEEDS) {
    for (const style of Object.keys(CAMPS)) {
      const tents = density => spots(of(campOf(field, { style, seed, density, paths: [trail] }).things, 'tent').map(({ x, y, turn }) => ({ x, y, turn }))), few = tents(0.35), many = tents(0.95)
      assert.ok(few.size && many.size > few.size, style)
      for (const one of few) assert.ok(many.has(one), `${style} ${one}`)
    }
    const stalls = density => spots(of(marketOf(field, { seed, density }).things, 'stall', 'blanket')), few = stalls(0.3), many = stalls(1)
    assert.ok(many.size > few.size)
    for (const one of few) assert.ok(many.has(one), one)
  }
})

test('a worse condition breaks more, and mends and moves nothing', () => {
  for (const seed of SEEDS) {
    const tents = condition => new Map(of(campOf(field, { seed, condition }).things, 'tent').map(({ x, y, down }) => [`${x},${y}`, down])), fine = tents(0.9), worse = tents(0.3)
    assert.deepEqual([...fine.keys()].sort(), [...worse.keys()].sort())
    for (const [at, down] of fine) if (down) assert.ok(worse.get(at), at)
    assert.ok([...worse.values()].filter(Boolean).length > [...fine.values()].filter(Boolean).length)
    for (const style of ['columned', 'round', 'hall']) {
      const ranks = { standing: 0, broken: 1, fallen: 2 }, columns = condition => of(templeOf(9, 9, { style, seed, condition }).things, 'column'), before = columns(0.85), after = columns(0.2)
      assert.equal(after.length, before.length)
      for (const [i, one] of after.entries()) { assert.deepEqual([one.x, one.y], [before[i].x, before[i].y]); assert.ok(ranks[one.state] >= ranks[before[i].state], `${style} ${one.state} after ${before[i].state}`) }
      assert.ok(columns(1).every(({ state }) => state === 'standing'))
    }
  }
})

test('one thing more in a corner leaves the far ones as they were', () => {
  const shed = { x: 21, y: 4, outline: box(21, 4, 3, 3) }, far = ({ x, y }) => x !== undefined && Math.hypot(x - 21, y - 4) > 7
  for (const seed of SEEDS) for (const lay of [options => campOf(field, { seed, hearth: [13, 9], ...options }), options => marketOf(field, { seed, ...options })]) {
    const before = lay({}).things.filter(far), after = spots(lay({ keep: [shed] }).things.filter(far))
    assert.ok(before.length > 12)
    const moved = before.filter(one => !after.has(spot(one)))
    assert.deepEqual(moved.map(spot), [])
  }
})

test('the clear strip in front of each counter moves with the stall', () => {
  const market = marketOf(field), stalls = of(market.things, 'stall')
  const shifted = of(moved(market, 30, 40, 90).things, 'stall')
  assert.ok(stalls.length > 0)
  for (const [i, stall] of stalls.entries()) assert.deepEqual(shifted[i].front, laid(stall.front, 30, 40, 90))
})

test('a market leaves its counters and its middle open, whatever is sold', () => {
  const well = { x: 7, y: 6, r: 1.2 }
  for (const style of ['rows', 'ring']) for (const wealth of Object.keys(TRADES)) for (const seed of SEEDS) {
    const { things, middle } = marketOf(field, { style, wealth, seed, density: 1, paths: [{ line: [[13, 0], [13, 18]], width: 2 }], keep: [well] }), stalls = of(things, 'stall')
    assert.ok(stalls.length > 6, `${style} ${wealth}`)
    for (const stall of stalls) {
      assert.ok(stall.outline.every(p => inside(field, ...p)))
      assert.ok(misses([[13, 0], [13, 18]], 1, [stall.outline]), 'a stall in the street')
      assert.ok(!hits(well, stall.outline))
      for (const other of solid(things)) if (other !== stall) assert.ok(!hits(other, stall.front), `${other.kind} before a counter`)
    }
    if (middle) assert.ok(inside(field, ...middle))
  }
})

test('there is a way up to every altar', () => {
  for (const style of ['columned', 'round', 'hall']) for (const turn of [0, 90, 205]) for (const condition of [1, 0.5, 0.05]) for (const seed of SEEDS) {
    const { things, way, outline, entrance, altar } = templeOf(12, 12, { style, turn, condition, seed })
    for (const one of solid(things)) if (one.kind !== 'altar') assert.ok(misses(way.line, way.width / 2 - 0.05, groundOf(one)), `${style} ${seed}: ${one.kind} on the way in`)
    assert.ok(inside(outline, altar.x ?? altar[0], altar.y ?? altar[1]))
    // Its steps are where it faces.
    const [x, y, heading] = entrance, a = (heading * Math.PI) / 180
    assert.ok(Math.abs(((heading - turn) % 360) - 90) < 1e-6)
    assert.ok((x - 12) * Math.cos(a) + (y - 12) * Math.sin(a) > 3)
  }
})

test('a layout can be saved, and both styles draw every kind in it', () => {
  const layouts = [...camps({ condition: 0.4 }).filter((_, i) => i % 6 < 2), ...['rows', 'ring'].flatMap(style => Object.keys(TRADES).map(wealth => marketOf(field, { style, wealth }))), ...['well', 'fountain', 'statue'].map(middle => marketOf(field, { middle })), ...['columned', 'round', 'hall'].map(style => templeOf(9, 9, { style, age: 1, condition: 0.3 })),
    ...['woodland', 'pinewood', 'tundra', 'jungle', 'swamp', 'savanna', 'volcanic'].map(biome => woodsOf(field, { biome, age: 1 })), clearingOf(field, { cover: ['leaves', 'moss', 'roots', 'brambles', 'mud', 'tracks'] })]
  for (const layout of layouts) for (const { scene, THINGS } of [ink, paint]) {
    const drawn = String(scene(layout))
    assert.ok(String(scene(JSON.parse(JSON.stringify(layout)))) === drawn)
    assert.doesNotMatch(drawn, /NaN|undefined|Infinity/)
    for (const { kind } of layout.things) assert.ok(THINGS.includes(kind), kind)
  }
  assert.throws(() => paint.scene([{ kind: 'dragon', x: 1, y: 1 }]), /no such .* as dragon/)
  assert.throws(() => ink.scene([{ kind: 'dragon', x: 1, y: 1 }]), /no such .* as dragon/)
})

test('two layouts make room for each other', () => {
  const temple = templeOf(9, 9, { seed: 3 }), camp = campOf(field, { keep: [temple.outline], hearth: [19, 9], seed: 2 }), wood = woodsOf(field, { keep: [...camp.things, temple.outline] })
  for (const one of solid(camp.things)) assert.ok(!hits(one, temple.outline), one.kind)
  for (const tree of of(wood.things, 'tree')) for (const tent of of(camp.things, 'tent')) assert.ok(!inside(tent.outline, tree.x, tree.y))
})

test('a village stands along its lanes, and a castle inside its walls', () => {
  const lane = street([[0, 9], [9, 8], [17, 10], [26, 9]], { width: 0.6 }), mill = { x: 20, y: 5, r: 1.6, outline: box(20, 5, 2, 2) }
  for (const seed of SEEDS) {
    const built = density => village(field, { lanes: [lane], density, seed, keep: [mill] }), few = built(0.3), many = built(0.95)
    assert.ok(many.buildings.length > few.buildings.length + 4)
    for (const [i, one] of many.buildings.entries()) {
      assert.ok(one.outline.every(p => inside(field, ...p)), `${one.kind} outside`)
      assert.ok(misses(lane.line, 0.3, one.wings), `${one.kind} on the lane`)
      assert.ok(!hits(mill, one.outline))
      for (const other of many.buildings.slice(i + 1)) assert.ok(overlap(one.outline, other.outline) < 1e-3, `${one.kind} in a ${other.kind}`)
      const [x, y] = one.wings[0].reduce(([u, v], [a, b]) => [u + a / 4, v + b / 4], [0, 0])
      assert.equal(many.at(x, y), one)
    }
    for (const style of ['square', 'round']) {
      const { keep, gates, buildings, ward, walls } = castle(box(12, 9, 11, 10), { ways: [{ line: [[12, 18], [12, 9]], width: 0.6 }, [[0, 9], [12, 9]]], style, seed })
      assert.equal(gates.length, 2)
      assert.ok(walls.towers.length > 6 && buildings.length > 4)
      for (const one of [keep, ...buildings]) {
        assert.ok(one.outline.every(p => inside(ward, ...p)), `${one.kind} in the wall`)
        for (const gate of gates) assert.ok(misses([[gate.x, gate.y], [12, 9]], 0.35, [one.outline]), `${one.kind} in the way in`)
      }
      assert.ok(gates.every(gate => Math.hypot(gate.x - keep.x, gate.y - keep.y) > 6), 'the keep is by a gate')
      assert.ok(extent(ward) > 70)
    }
  }
})

test('what there is no such thing as is refused by name', () => {
  assert.throws(() => campOf(field, { style: 'pirates' }), /pirates: choose from bandits/)
  assert.throws(() => marketOf(field, { wealth: 'royal' }), /royal: choose from poor/)
  assert.throws(() => marketOf(field, { style: 'heap' }), /heap: choose from rows/)
  assert.throws(() => templeOf(5, 5, { style: 'cube' }), /cube: choose from/)
  assert.throws(() => village(field, { wealth: 'royal' }), /royal: choose from poor/)
  assert.throws(() => village(field, { green: 'lava' }), /lava: choose from pond/)
  assert.throws(() => castle(field, { style: 'glass' }), /glass: choose from square/)
  assert.throws(() => castle(box(5, 5, 3, 3), {}), /no room for a keep/)
  assert.throws(() => ink.crown(1, 1, 1, { kind: 'cactus' }), /cactus: choose from/)
  assert.throws(() => paint.tent(1, 1, 0, () => 0.5, { kind: 'dome' }), /dome: choose from/)
})

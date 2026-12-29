import assert from 'node:assert/strict'
import test from 'node:test'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { BIOMES, blob, box, centre, clearingOf, groundOf, holds, inside, meets, nearest, rng, site, woodsOf } from '@battlecorp/battlemat-atlas/core'

const ground = box(10, 7, 22, 16), trail = { line: [[-1, 9], [6, 7], [12, 8], [21, 4]], width: 1.4 }
const middle = line => [0, 1].map(k => line.reduce((sum, p) => sum + p[k], 0) / line.length)
const place = thing => (thing.area ? centre(thing.area) : thing.line ? middle(thing.line) : [thing.x, thing.y])
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

test('growth keeps off what is placed, off ways and out of clearings, in every kind of country', () => {
  const glade = blob(15, 11, 2.6, 1.8), hut = { x: 3, y: 2, w: 3, h: 2 }, hutGround = box(4.5, 3, 3, 2), cairn = { x: 17, y: 3, r: 1 }
  const shut = [glade, hutGround, ...groundOf(trail), ...groundOf(cairn)]
  for (const biome of Object.keys(BIOMES)) for (const seed of [1, 2, 3]) {
    const { things } = woodsOf(ground, { biome, density: 1, age: 1, seed, keep: [hut, cairn], paths: [trail], clear: [glade] })
    assert.ok(things.length > 40, `${biome} has only ${things.length} things`)
    for (const thing of things) {
      // A tree's own leaves and roots lie wherever they reach. All else that spreads fits.
      if (['leaves', 'needles', 'roots'].includes(thing.kind)) continue
      if (thing.area) assert.ok(holds(ground, thing.area) && !shut.some(area => meets(area, thing.area)), `${biome} ${seed}: ${thing.kind} spreads where it may not`)
      const [x, y] = place(thing), what = `${biome} ${seed}: a ${thing.kind} at ${x.toFixed(1)}, ${y.toFixed(1)}`
      assert.ok(inside(ground, x, y), `${what} is off the ground`)
      assert.ok(nearest(trail.line, [x, y])[2] >= trail.width / 2, `${what} is on the trail`)
      assert.ok(!inside(glade, x, y), `${what} is in the clearing`)
      assert.ok(!inside(hutGround, x, y) && Math.hypot(x - cairn.x, y - cairn.y) >= cairn.r, `${what} is on something placed`)
    }
  }
})

test('a change in one corner leaves the rest of a wood as it was', () => {
  for (const biome of Object.keys(BIOMES)) {
    const before = woodsOf(ground, { biome, seed: 4 }).things, after = woodsOf(ground, { biome, seed: 4, clear: [box(2, 2, 4, 4)] }).things
    const far = things => things.filter(thing => Math.hypot(place(thing)[0] - 2, place(thing)[1] - 2) > 9).map(thing => JSON.stringify(thing)).sort()
    assert.ok(far(before).length > 15)
    assert.deepEqual(far(after), far(before), biome)
    assert.notDeepEqual(after, before, biome)
  }
})

test('more density adds trees and takes none away', () => {
  const trees = density => woodsOf(ground, { density, seed: 6 }).things.filter(thing => thing.kind === 'tree').map(({ x, y, tree, r }) => JSON.stringify([x, y, tree, r]))
  let before = trees(0.2)
  for (const density of [0.4, 0.6, 0.8, 1]) {
    const now = trees(density)
    assert.ok(before.every(tree => now.includes(tree)), `a tree is gone at ${density}`)
    assert.ok(now.length > before.length)
    before = now
  }
})

test('age makes trees larger and leaves them where they are', () => {
  const trees = age => woodsOf(ground, { biome: 'savanna', density: 0.5, age, seed: 6 }).things.filter(thing => thing.kind === 'tree')
  const young = trees(0.1), old = trees(1), size = list => list.reduce((sum, { r }) => sum + r, 0) / list.length
  assert.ok(size(old) > size(young) * 1.2)
  // Old crowns are wider, so a few of the trees give way to their neighbours.
  assert.ok(old.every(({ x, y }) => young.some(tree => tree.x === x && tree.y === y)))
})

test('one clearing under six covers is the same clearing', () => {
  const bare = clearingOf(ground, { seed: 3 }), seen = new Set()
  for (const cover of ['leaves', 'moss', 'roots', 'brambles', 'mud', 'tracks']) {
    const covered = clearingOf(ground, { seed: 3, cover: [cover] }), extra = covered.things.filter(thing => !bare.things.some(one => same(one, thing)))
    assert.ok(bare.things.every(thing => covered.things.some(one => same(one, thing))), `${cover} moved something`)
    assert.ok(extra.length && extra.every(thing => thing.kind === cover), cover)
    seen.add(String(paint.scene(covered)))
  }
  assert.equal(seen.size, 6)
  assert.throws(() => clearingOf(ground, { cover: ['snowdrift'] }), /no such cover as snowdrift: choose from leaves/)
})

test('a layout is plain data that draws the same after it has been saved', () => {
  for (const biome of Object.keys(BIOMES)) {
    const wood = woodsOf(ground, { biome, seed: 9 }), kept = JSON.parse(JSON.stringify(wood)), svg = String(paint.scene(wood))
    assert.equal(String(paint.scene(kept)), svg)
    assert.equal(String(paint.scene(woodsOf(ground, { biome, seed: 9 }))), svg)
    assert.notEqual(String(paint.scene(woodsOf(ground, { biome, seed: 10 }))), svg)
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/)
  }
  const art = paint.scene(woodsOf(ground, { seed: 9 }), [{ svg: '<path id="mine"/>', layer: 'high' }])
  assert.equal(String(art), art.ground + art.low + art.high)
  assert.ok(art.high.includes('<path id="mine"/>') && !art.low.includes('mine'))
})

test('a site knows what is free, however things are given to it', () => {
  const on = site(box(5, 5, 10, 10), { keep: [{ x: 1, y: 1, w: 2, h: 1 }], paths: [{ line: [[0, 5], [10, 5]], width: 1 }], clear: [[[7, 7], [9, 7], [9, 9], [7, 9]]] })
  assert.ok(on.free([5, 3]) && on.free([5, 3], 1.4) && !on.free([5, 3], 1.6), 'the path is 1.5 away')
  assert.ok(!on.free([2, 1.5]) && !on.free([8, 8]) && !on.free([5, 5.2]) && !on.free([12, 3]))
  assert.ok(on.free(box(5, 3, 2, 1)) && !on.free(box(5, 4.5, 2, 1)) && !on.free(box(9.8, 3, 2, 1)), 'an outline is free as a whole')
  on.take({ x: 5, y: 3, r: 0.5 })
  assert.ok(!on.free([5, 3.4]) && !on.free(box(5, 3, 3, 0.2)))
  const found = on.strew(1, () => ({ r: 0.4 }))
  for (const [i, a] of found.entries()) {
    assert.ok(on.free([a.x, a.y], 0.4))
    for (const b of found.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 0.8)
  }
  assert.ok(found.length > 12)
})

test('a covering stays where it lies when its outline is redrawn', () => {
  const wide = box(4, 4, 6, 6), cut = [[1, 1], [7, 1], [7, 5], [1, 5]], spots = svg => new Set([...svg.matchAll(/M(-?[\d.]+ -?[\d.]+)Q/g)].map(([, spot]) => spot))
  const all = spots(paint.leaves(wide, rng(3))), left = spots(paint.leaves(cut, rng(3)))
  // Near the new edge there are fewer, and none is anywhere new.
  assert.ok(left.size > 100 && left.size < all.size)
  assert.ok([...left].every(spot => all.has(spot)))
})

test('a ravine closes where its width is nothing, and rock breaks the same each time', () => {
  const line = [[0, 3], [4, 3], [8, 3, 0]], once = paint.ravine(line, 2, rng(1)), rims = once.match(/<path d="(M[^"]+)" fill="none" stroke="#1b1714" stroke-width="3.6"/)[1].split('M').slice(1).map(run => run.split('L').map(point => point.split(' ').map(Number)))
  assert.equal(rims.length, 2)
  const [left, right] = rims, gap = i => Math.hypot(left.at(i)[0] - right.at(i)[0], left.at(i)[1] - right.at(i)[1]) / paint.CELL
  assert.ok(gap(0) > 1.5 && gap(-1) < 0.05, `${gap(0)} to ${gap(-1)}`)
  assert.equal(paint.ravine(line, 2, rng(1)), once)
  assert.notEqual(paint.ledge(line, rng(1), { side: -1 }), paint.ledge(line, rng(1)))
})

test('what cannot be drawn is refused by name', () => {
  assert.throws(() => paint.tree(0, 0, 1, rng(1), { kind: 'baobab' }), /no such tree as baobab: choose from broadleaf, fir, oak/)
  assert.throws(() => paint.tracks([[0, 0], [1, 1]], rng(1), { kind: 'wings' }), /no such tracks as wings: choose from boots/)
  assert.throws(() => paint.fieldMap({ cols: 2, rows: 2, ground: 'moon' }), /no such ground as moon: choose from grass/)
  assert.throws(() => paint.scene([{ kind: 'gazebo', x: 1, y: 1 }]), /no such thing here as gazebo: choose from pool/)
  assert.throws(() => woodsOf(ground, { biome: 'seabed' }), /no such country as seabed: choose from woodland/)
  const own = { base: '#123456', noise: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1', tuft: [0, 10, 20, 30], litter: () => ['', '<circle class="mine"/>'] }
  assert.match(paint.fieldMap({ cols: 2, rows: 2, ground: own }), /#123456.*<circle class="mine"\/>/s)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { THINGS } from '@battlecorp/battlemat-atlas/paint'
import { floorPlan } from '@battlecorp/battlemat-atlas/ink'
import { bases, maps, defaults, sizes } from '../playground/catalog.mjs'
import { drawMap } from '../playground/draw.mjs'
import { openings, planOf, regionsOf, shift, tidy } from '../playground/dungeon.mjs'
import { add, carried, create, cut, drawn, footprint, freed, move, moved, objectsOf, pick, pin, pinned, relet, remove, replace, scaled, sizeOf, split, strew, turned, untouched, wipe } from '../playground/edit.mjs'
import { kits, mediumOf, toolOf } from '../playground/kits.mjs'
import { started, starts } from '../playground/starters.mjs'
import { kinds, opened, read, written } from '../playground/store.mjs'
import { wholes } from '../examples/wholes.mjs'

test('the playground covers every whole map through a preset, style or lighting setting', () => {
  const ids = new Set(maps.map(m => m.id))
  assert.equal(ids.size, maps.length)
  for (const map of maps) {
    if (map.dual) ids.add('plan-' + map.recipe)
    if (map.recipe === 'camp') {
      ids.add('scene-dusk')
      ids.add('scene-night')
    }
  }
  for (const name of Object.keys(wholes)) assert.ok(ids.has(name), name)
})

test('a mountain pass with tiny closed contours also renders in Ink', async () => {
  const item = maps.find(map => map.id === 'scene-pass')
  const { svg } = await drawMap(item, { ...defaults(item), seed: 117, style: 'ink', grid: true })
  assert.match(svg, /viewBox="0 0 1200 800"/)
  assert.ok(!/NaN|Infinity/.test(svg.replace(/<style>[\s\S]*?<\/style>/g, '')))
})

test('a new seed changes the camp and returning to its seed restores it', async () => {
  const item = maps.find(map => map.id === 'scene-camp')
  const options = defaults(item)
  const { svg } = await drawMap(item, options)
  assert.ok((await drawMap(item, { ...options, seed: 24 })).svg !== svg)
  assert.ok((await drawMap(item, options)).svg === svg)
})

const editable = maps.filter(map => map.whole), blank = medium => bases.find(({ id }) => id === 'blank-' + medium)
const bare = svg => svg.replace(/<style>[\s\S]*?<\/style>/g, '')
const all = things => things.reduce((edits, thing) => add(edits, thing), untouched())
const piece = (plan, cells, more) => ({ tool: plan, plan, cells, ...more })

// What one would put down with a tool, with whatever it needs round it.
function sample(medium, name) {
  const tool = toolOf(medium, name), { shape } = tool
  if (shape === 'brush') return strew(medium, name, [8, 8], 3, 0.7, [])
  if (shape === 'cells') return [...['stairs', 'span', 'chasm'].includes(name) ? [piece('room', [3, 3, 12, 12])] : [], ...name === 'span' ? [piece('chasm', [5, 2, 6, 14])] : [], { tool: name, ...tool.thing, cells: [5, 5, 6, 6] }]
  if (shape === 'link') return [piece('room', [3, 3, 5, 5]), piece('room', [8, 3, 5, 5]), { tool: name, ...tool.thing, link: { o: 'v', x: 8, y: 5, len: 1 } }]
  if (shape) return [drawn(medium, name, shape === 'area' ? [[5, 5], [14, 4.5], [15, 12], [6, 13]] : tool.ends ? [[5, 5], [9, 6]] : [[4, 5], [9, 7], [15, 6], [18, 12]], 3)]
  return [create(medium, name, 8, 8, 3)]
}

for (const [medium, { groups, style }] of Object.entries(kits)) {
  test(`everything that can be added to a ${medium} map is drawn, can be picked up, and is saved`, async () => {
    const item = blank(medium), options = defaults(item), empty = {}
    for (const look of item.dual ? ['paint', 'ink'] : [style]) empty[look] = (await drawMap(item, { ...options, style: look })).svg
    for (const name of Object.values(groups).flatMap(Object.keys)) {
      const tool = toolOf(medium, name), things = sample(medium, name).map(one => one.tool === name && tool.fields.some(({ key }) => key === 'name') ? { ...one, name: 'Salt & <b>' } : one), edits = all(things)
      for (const [look, plain] of Object.entries(empty)) {
        const { svg, failed } = await drawMap(item, { ...options, style: look, edits })
        assert.ok(!failed, name)
        assert.equal(svg === plain, !!tool.bare && look === 'ink', `${name} in ${look}`)
        assert.ok(!/NaN|undefined|<b>/.test(bare(svg)), `${name} in ${look}`)
      }
      if (tool.shape !== 'brush') {
        const one = things.find(one => one.tool === name), [ring] = footprint(one), at = one.points?.[1] ?? [0, 1].map(i => (Math.min(...ring.map(p => p[i])) + Math.max(...ring.map(p => p[i]))) / 2)
        assert.equal(pick(objectsOf([], edits, medium), at, 0.5)?.thing, one, name)
      }
      assert.deepEqual(read({ base: item.id, options: { ...options, edits: JSON.parse(JSON.stringify(edits)) } }).options.edits.placed, JSON.parse(JSON.stringify(edits.placed)), name)
    }
  })
}

test('objects can be moved and deleted, and taking the edits away restores the map', async () => {
  for (const item of editable) {
    const options = defaults(item), { svg, things } = await drawMap(item, options)
    const [one] = objectsOf(things, options.edits, 'field')
    const there = move(options.edits, one, 1, 0.5), after = there.placed[0]
    assert.equal(there.placed.length, 1)
    assert.ok(!objectsOf(things, there, 'field').some(({ thing }) => thing === one.thing))
    if (after.x !== undefined) assert.ok(Math.abs(after.x - one.thing.x - 1) < 1e-9)
    assert.notEqual((await drawMap(item, { ...options, edits: there })).svg, svg, item.id)
    assert.deepEqual(remove(there, { own: true, index: 0 }).placed, [])
    assert.notEqual((await drawMap(item, { ...options, edits: remove(options.edits, one) })).svg, svg, item.id)
    assert.equal((await drawMap(item, options)).svg, svg, item.id)
  }
})

test('a new seed keeps what is pinned and lays the map out round it', async () => {
  const item = editable[0], tent = create('field', 'tent', 8, 11.6, 3), loose = { own: true, index: 1, thing: create('field', 'crate', 3, 3, 4) }
  let edits = add(untouched(), tent, loose.thing)
  assert.ok(pinned(loose, 'field'))
  edits = carried(pin(edits, loose, false, 'field', 6), 'field')
  assert.deepEqual(edits.placed, [tent])
  const { things } = await drawMap(item, { ...defaults(item), seed: 24, edits })
  for (const { thing } of objectsOf(things, edits, 'field').filter(one => !one.own && one.thing.kind !== 'palisade')) {
    assert.ok(!footprint(thing).some(outline => pick([{ thing: { kind: 'x', x: tent.x, y: tent.y, outline } }], [tent.x, tent.y])), thing.kind)
  }
})

test('a pinned forest looks the same whatever the seed', async () => {
  const item = blank('chart'), options = defaults(item), forest = drawn('chart', 'forest', [[6, 6], [14, 5], [15, 12], [7, 12]], 9), edits = all([forest])
  const draw = async (edits, seed) => (await drawMap(item, { ...options, edits, seed })).svg
  assert.notEqual(await draw(edits, 1), await draw(edits, 2))
  const held = pin(edits, { own: true, index: 0, thing: forest }, true, 'chart', 1)
  assert.equal(await draw(held, 1), await draw(edits, 1))
  assert.equal(await draw(held, 2), await draw(edits, 1))
})

test('objects turn, grow and change shape about their own places', () => {
  const tent = create('field', 'tent', 6, 5, 1), size = sizeOf(turned(tent, 75))
  assert.ok(Math.abs(size[0] - 1.9) < 1e-6 && Math.abs(size[1] - 2.5) < 1e-6)
  const large = sizeOf(scaled(turned(tent, 75), 1.5, [1.4, 5]))
  assert.ok(Math.abs(large[0] - 2.85) < 0.02 && Math.abs(large[1] - 3.75) < 0.02)
  assert.equal(Math.max(...sizeOf(scaled(tent, 50, [1.4, 5]))), 5)
  const road = drawn('field', 'road', [[1, 1], [5, 5]], 1)
  assert.deepEqual(split(road, 0, [3, 2]).points, [[1, 1], [3, 2], [5, 5]])
  assert.deepEqual(cut(road, 0).points, road.points, 'a line keeps two ends')
  assert.equal(drawn('field', 'pool', [[1, 1], [2, 2]], 1), undefined)
})

test('a road clears what grew in its way, and the rubber takes away what it passes', async () => {
  const item = blank('field'), options = { ...defaults(item), growth: 'woods' }, { things } = await drawMap(item, options)
  const road = drawn('field', 'road', [[-1, 7], [23, 7]], 1), crossed = objectsOf(things, all([road]), 'field')
  assert.ok(crossed.length < objectsOf(things, untouched(), 'field').length)
  assert.ok(!crossed.some(({ own, thing }) => !own && Math.abs(thing.y - 7) < 0.6))
  const found = crossed.filter(({ thing }) => thing.x < 6), rest = objectsOf(things, wipe(all([road]), found), 'field')
  assert.equal(rest.length, crossed.length - found.length)
})

// ---- Dungeons ----------------------------------------------------------------
test('a corridor opens the rooms that it runs between, and doors go where there is a wall', () => {
  const rooms = [piece('room', [3, 3, 6, 5]), piece('room', [14, 2, 7, 7]), piece('corridor', [9, 5, 5, 1])], doors = openings(rooms, 2, 28, 20)
  assert.deepEqual(doors.map(({ link }) => link), [{ o: 'v', x: 9, y: 5, len: 1 }, { o: 'v', x: 14, y: 5, len: 1 }])
  const plan = [...rooms, ...doors], along = shift(plan, 0, 0, 6, moved)
  assert.deepEqual(along[0].cells, [3, 9, 6, 5])
  assert.deepEqual(along[3].link, { o: 'v', x: 9, y: 11, len: 1 })
  assert.equal(tidy(along, 28, 20).length, plan.length - 1, 'a door to nowhere is taken out')
})

test('rooms drawn anyhow over each other always make a plan', () => {
  let luck = 7
  const next = n => { luck = (luck * 48271) % 2147483647; return luck % n }, plans = ['room', 'round', 'cave', 'corridor', 'chasm', 'bridge', 'stairs']
  for (let round = 0; round < 60; round++) {
    const placed = Array.from({ length: 3 + next(14) }, () => { const plan = plans[next(plans.length)], w = 1 + next(9), h = plan === 'round' ? w : 1 + next(8); return piece(plan, [next(30) - 3, next(22) - 3, w, h], { way: 'NESW'[next(4)], name: 'A' }) })
    for (let i = 0; i < 6; i++) placed.push({ plan: 'link', door: ['door', 'arch', 'gate', 'secret', 'vault'][next(5)], link: { o: 'vh'[next(2)], x: next(28), y: next(20), len: 1 + next(4) } })
    for (const [i, one] of [...placed.entries()]) if (one.plan === 'corridor') placed.push(...openings(placed, i, 28, 20))
    const { plan } = planOf(floorPlan, tidy(placed, 28, 20), 28, 20)
    assert.equal(plan.rooms.length, regionsOf(placed, 28, 20).regions.filter(({ kind }) => ['room', 'round', 'cave'].includes(kind)).length)
  }
})

// ---- Towns -------------------------------------------------------------------
test('a building on a lot can be changed, moved out and taken away', async () => {
  const town = { ...defaults(blank('town')), edits: started('town', 'walled', ...sizes.town) }
  for (const [item, options] of [[maps.find(({ id }) => id === 'town-market'), undefined], [blank('town'), town]]) {
    const set = options ?? defaults(item), { svg, things } = await drawMap(item, set), one = objectsOf(things, set.edits, 'town').find(({ lot, thing }) => lot && thing.kind === 'house')
    const look = async edits => { const made = await drawMap(item, { ...set, edits }); return { ...made, objects: objectsOf(made.things, edits, 'town') } }
    const changed = await look(relet(set.edits, one.lot, { kind: 'tavern', name: 'The <i>Bell' }))
    assert.ok(changed.objects.some(({ lot, thing }) => lot && thing.kind === 'tavern' && thing.at.join() === one.lot.at.join()))
    assert.ok(!changed.svg.includes('<i>'))
    const gone = await look(remove(set.edits, one)), out = await look(replace(set.edits, one, moved(freed(one.thing), 2, 1)))
    assert.ok(!gone.objects.some(({ lot }) => lot?.at.join() === one.lot.at.join()))
    assert.equal(out.objects.filter(({ own, thing }) => own && thing.kind === 'house').length, 1)
    assert.notEqual(gone.svg, svg)
  }
})

test('every map takes another seed, if it has one', async () => {
  for (const item of maps.filter(({ seed, kind }) => seed !== null && ['town', 'chart'].includes(kind))) {
    const options = defaults(item)
    assert.notEqual((await drawMap(item, { ...options, seed: options.seed + 5 })).svg, (await drawMap(item, options)).svg, item.id)
  }
})

test('a new map of any size can begin with any of its starters', async () => {
  for (const medium of ['plan', 'town', 'chart']) for (const start of Object.keys(starts[medium])) for (const [cols, rows] of [[10, 10], sizes[medium], [48, 30]]) {
    const item = blank(medium), edits = started(medium, start, cols, rows), { failed, svg } = await drawMap(item, { ...defaults(item), cols, rows, edits })
    assert.ok(!failed && !/NaN|undefined/.test(bare(svg)), [medium, start, cols].join(' '))
  }
})

// ---- Files -------------------------------------------------------------------
test('a wide corridor keeps its entire opening when the dungeon is reopened', () => {
  const placed = [piece('room', [2, 2, 8, 21]), piece('corridor', [10, 2, 25, 21])]
  placed.push(...openings(placed, 1, 48, 28))
  assert.equal(placed[2].link.len, 21)
  const file = written({ base: 'blank-plan', options: { cols: 48, rows: 28, edits: { placed } } })
  assert.deepEqual(opened(file).options.edits.placed, placed)
})

test('imported props have usable geometry and accept only their own choices', () => {
  const tree = create('field', 'tree', 4, 4, 1)
  const placed = [
    { ...tree, cells: 4 }, { ...tree, link: true }, { ...tree, points: 'bad' },
    { ...create('field', 'label', 1, 2, 3), text: 42 }, { ...tree, tree: 'constructor' },
  ]
  const { options } = read({ base: 'blank-field', options: { biome: 'sand', growth: 'woods', edits: { placed } } })
  assert.deepEqual(options.edits.placed, [tree])
  assert.equal(options.growth, 'none')
})

test('a map comes back from its file as it was', async () => {
  assert.deepEqual(kinds, THINGS)
  for (const item of [...editable, maps.find(({ id }) => id === 'town-port')]) {
    const medium = mediumOf(item), options = defaults(item), { things } = await drawMap(item, options)
    let { edits } = options
    for (const one of objectsOf(things, edits, medium).slice(0, 400)) if (!one.lot) edits = move(edits, one, 0.5, 0.25)
    const clean = JSON.parse(JSON.stringify({ ...options, edits })), back = opened(written({ name: 'Mine', base: item.id, options: clean }))
    assert.deepEqual(back, { name: 'Mine', base: item.id, options: clean }, item.id)
  }
})

test('a file brings in nothing but known things', async () => {
  const evil = '"/><script>alert(1)</script>', tree = { tool: 'tree', kind: 'tree', tree: 'oak', x: 4, y: 4, r: 1 }
  const placed = [
    { ...tree, svg: evil }, { ...tree, tree: evil }, { ...tree, r: 1e9 }, { ...tree, x: 'NaN' }, { ...tree, tool: 'constructor' }, { ...tree, tool: '__proto__' }, { kind: evil, x: 1, y: 1 }, { svg: evil, layer: 'high' }, null, 7, [],
    { tool: 'tent', kind: 'tent', tent: 'ridge', color: evil, x: 5, y: 5, outline: [[4, 4], [6, 4], [6, 6]] }, { tool: 'road', kind: 'road', points: [[0, 0], [1, null]] }, { tool: 'label', kind: 'label', text: evil, x: 3, y: 3, size: 1 },
  ]
  const { options } = opened(JSON.stringify({ app: 'atlas-playground', version: 1, name: evil, base: 'blank-field', options: { cols: 1e6, rows: -4, style: evil, light: evil, biome: 'nowhere', seed: 'x', title: true, constructor: 1, edits: { placed, removed: [-1, 'a', 2], keep: [evil, [[1, 1]]], lots: [{ at: [1, 'x'] }] } } }))
  assert.deepEqual([options.cols, options.rows, options.style, options.biome, options.seed, options.light], [48, 10, 'paint', 'woodland', 1, 'day'])
  assert.deepEqual([options.edits.removed, options.edits.keep, options.edits.lots], [[2], [], []])
  assert.deepEqual(options.edits.placed.map(({ tool }) => tool), ['tree', 'tree', 'tree', 'tent', 'label'])
  for (const style of ['paint', 'ink']) assert.ok(!(await drawMap({ ...blank('field'), name: evil }, { ...options, style })).svg.includes('<script'))
  for (const text of ['', '[]', '{"app":"other"}', '{"app":"atlas-playground","version":9}', '{"app":"atlas-playground","version":1,"base":"nothing"}']) assert.throws(() => opened(text), /map|playground/i)
})

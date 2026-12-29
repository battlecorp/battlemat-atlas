import assert from 'node:assert/strict'
import test from 'node:test'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { label } from '@battlecorp/battlemat-atlas/atlas'
import * as town from '@battlecorp/battlemat-atlas/town'
import { AMBIENT, bounds, box, campOf, centre, daylight, extent, inside, lightOver, lightsOf, passOf, round, seenFrom, shadowsOf, woodsOf } from '@battlecorp/battlemat-atlas/core'

const DEG = Math.PI / 180, camp = campOf(box(8, 6, 14, 10), { density: 0.8, seed: 6 })
// The areas that some light falls on, as they are drawn, in cells.
const falls = (svg, cell) => [...svg.matchAll(/<path d="M([^"]*)Z" fill="url\(#lit-[^"]*-hole\d+\)"/g)].map(([, d]) => d.split('L').map(pair => pair.split(' ').map(n => n / cell)))

test('light stops at walls, goes through gaps and round posts', () => {
  const wall = { line: [[5, 0], [5, 10]] }, gap = [{ line: [[5, 0], [5, 4]] }, { line: [[5, 6], [5, 10]] }], post = { x: 5, y: 5, r: 0.4 }, from = [3, 5]
  const open = seenFrom(from, 6), shut = seenFrom(from, 6, [wall]), through = seenFrom(from, 6, gap), past = seenFrom(from, 6, [post])
  assert.ok(inside(open, 8, 5) && !inside(shut, 5.2, 5) && inside(shut, 4.8, 5))
  assert.ok(inside(through, 8, 5) && !inside(through, 7, 1.5))
  assert.ok(!inside(past, 6.5, 5) && inside(past, 6.5, 8), 'a post hides what is behind it')
  // A ray through a corner of it is no different from those to either side.
  for (const y of [4.98, 4.9999, 5, 5.0001, 5.02]) assert.ok(inside(past, 4.75, y), 'the near side of a post is lit')
  assert.ok(extent(shut) < extent(through) && extent(through) < extent(open))
  assert.ok(Math.abs(extent(open) - Math.PI * 36) < 0.6)
})

test('what burns gives light, and what is tall enough stands in its way', () => {
  const things = [{ kind: 'fire', x: 3, y: 3, r: 0.5, lit: true }, { kind: 'fire', x: 9, y: 3, r: 0.5, lit: false }, { kind: 'torch', x: 6, y: 6, r: 0.1, lit: true, reach: 3 }, { kind: 'table', x: 1, y: 1, r: 0.4, light: { radius: 2, color: '#88ccff' } }, { kind: 'wall', line: [[0, 5], [4, 5]], width: 0.5 }, { kind: 'flowers', x: 2, y: 2, r: 0.3 }, { kind: 'tent', x: 8, y: 8, r: 1, down: true }]
  const { lights, stands } = lightsOf({ things })
  assert.deepEqual(lights.map(({ x, y, radius }) => [x, y, radius]), [[3, 3, 6], [6, 6, 3], [1, 1, 2]])
  assert.equal(lights[2].color, '#88ccff')
  assert.ok(stands.some(one => one.line && one.tall > 2) && !stands.some(({ x }) => x === 2), 'flowers are in nobody\'s way')
  assert.ok(lightsOf(camp).lights.length > 0 && lightsOf(camp, { things }).lights.length === lightsOf(camp).lights.length + 3)
})

test('terrain shading and volcanic rocks do not emit light', () => {
  const area = box(7, 5, 14, 10), pass = passOf(area), wood = woodsOf(area, { biome: 'volcanic' })
  const { lights, stands } = lightsOf(pass, wood, shadowsOf(wood))
  assert.deepEqual(lights, [])
  const rock = wood.things.find(t => t.kind === 'boulder' && t.r > 0.2)
  assert.ok(stands.some(t => t.x === rock.x && t.y === rock.y), 'rocks still cast shadows')
  const svg = paint.fieldMap({ cols: 14, rows: 10, body: paint.scene(pass), lighting: { ambient: 'night', ...lightsOf(pass) } })
  assert.doesNotMatch(svg, /NaN|Infinity|undefined/)
})

test('what is lower than a lamp has a short shadow, and what is higher hides all behind it', () => {
  const lit = tall => { const svg = lightOver({ ambient: 'dark', lights: [{ x: 5, y: 5, radius: 4, height: 1.2 }], stands: [{ x: 6.5, y: 5, r: 0.3, tall }] }, { width: 500, height: 500, cell: 50 }); return { area: falls(svg, 50)[0], shades: [...svg.matchAll(/fill="url\(#lit-[^"]*-shade0\)"/g)].length } }
  const low = lit(0.4), high = lit(2)
  assert.ok(inside(low.area, 8, 5) && low.shades === 1)
  assert.ok(!inside(high.area, 8, 5) && high.shades === 0)
})

test('shadows fall away from the sun, and are longer when it is low', () => {
  const post = [{ things: [{ kind: 'column', x: 5, y: 5, r: 0.4, state: 'standing' }] }]
  for (const light of [0, 90, 225, 310]) {
    const [shade] = shadowsOf(post, { light }).things, [x, y] = centre(shade.areas[0])
    assert.ok(Math.cos(Math.atan2(y - 5, x - 5) - (light + 180) * DEG) > 0.99, `lit from ${light}`)
  }
  const long = low => { const [l, , r] = bounds(shadowsOf(post, { light: 180, low }).things[0].areas[0]); return r - l }
  assert.ok(long(0.4) > long(1.2) * 2)
  assert.deepEqual(shadowsOf({ things: [{ kind: 'flowers', x: 1, y: 1, r: 1 }] }).things, [])
  assert.throws(() => shadowsOf(post, { low: 0 }), RangeError)
})

test('lighting lies over a map and changes nothing under it', () => {
  const lighting = { ambient: 'night', ...lightsOf(camp) }, open = { cols: 16, rows: 12, body: String(paint.scene(camp)) }, plan = { cols: 16, rows: 12, body: () => String(ink.scene(camp)) }
  const over = lightOver(lighting, { width: 1120, height: 840, cell: 70 })
  assert.ok(paint.fieldMap({ ...open, lighting }).replace(over, '') === paint.fieldMap(open))
  const sheet = ink.openSheet({ ...plan, lighting }), bare = ink.openSheet(plan), at = [...bare].findIndex((letter, i) => letter !== sheet[i]), more = sheet.length - bare.length
  assert.ok(more > 1000 && sheet.slice(0, at) + sheet.slice(at + more) === bare)
  // The coloured light and the colour of the dark are Paint's. Ink has only a wash.
  assert.ok(/soft-light/.test(over) && !/soft-light/.test(sheet))
})

test('what is in the dark on a sheet of ink can still be made out', () => {
  // A group that is clipped, masked or filtered blends with nothing outside it, so it has to
  // hold the paper too, or be what darkens it.
  const d = ink.floorPlan(9, 7); d.room('a', 1, 'Store', 'A', [[2, 2, 5, 3]]); const plan = d.finish(), lighting = { ambient: 'dark', lights: [{ x: 3, y: 3, radius: 2 }] }
  for (const svg of [ink.sheet({ plan, shapes: ink.outlines(plan), lighting }), ink.openSheet({ cols: 9, rows: 7, body: () => ink.crate(6, 3), lighting })]) {
    const over = svg.indexOf('id="lit', svg.indexOf('<g><defs><filter')), open = []
    for (const [tag] of svg.slice(0, over).matchAll(/<g[ >][^>]*>?|<\/g>/g)) tag === '</g>' ? open.pop() : open.push(tag)
    const cut = open.filter(tag => /clip-path|mask|filter|opacity/.test(tag))
    assert.ok(over > 0 && cut.length === 1 && /mix-blend-mode:multiply/.test(cut[0]), cut.join())
  }
})

test('a cellar is lit as far as its walls, and through a door that is open', () => {
  const reach = open => {
    const d = ink.floorPlan(16, 10)
    d.room('a', null, 'Store', 'A', [[2, 2, 5, 6]]); d.room('b', null, 'Cell', 'A', [[7, 2, 6, 6]]); d.door('v', 7, 4, 2, { open })
    const plan = d.finish(), svg = ink.sheet({ plan, shapes: ink.outlines(plan), lighting: { ambient: 'dark', lights: [{ x: 5, y: 5, radius: 6 }] } })
    return bounds(falls(svg, ink.CELL)[0])
  }
  const [left, top, shut, foot] = reach(false), [, , ajar] = reach(true)
  assert.ok(Math.min(left - 2, top - 2) > -0.2 && foot < 8.2 && shut < 7.1, 'nothing past the walls')
  assert.ok(ajar > 10.5)
  // The fires of a Paint cellar are lights already.
  const cellar = paint.stoneMap({ plan: paint.floorPlan(10, 7, [[1, 1, 4, 5], [6, 1, 3, 5]]), lights: [[3, 3, 3]], lighting: { ambient: 'dark' } }), [area] = falls(cellar, 70)
  assert.ok(inside(area, 1.5, 5.5) && bounds(area)[2] < 5.1)
})

test('there is less daylight the darker it is, and light has to be of some size', () => {
  const [day, dusk, night, dark] = ['day', 'dusk', 'night', 'dark'].map(daylight)
  assert.ok(day === 1 && dusk < day && night < dusk && dark === 0 && Object.keys(AMBIENT).length === 5)
  const map = lighting => paint.fieldMap({ cols: 4, rows: 3, lighting })
  assert.throws(() => map({ ambient: 'gloom' }), /there is no such light as gloom: choose from day, dusk/)
  assert.throws(() => map({ ambient: 'night', lights: [{ x: 1, y: 1, radius: 0 }] }), RangeError)
  assert.match(map({ ambient: { color: '#102030', dark: 0.5 } }), /#8890[89]8/)
  const ids = svg => [...svg.matchAll(/ id="(lit-[^"]+)"/g)].map(([, id]) => id), one = ids(map({ ambient: 'night', lights: [{ x: 1, y: 1 }] })), two = ids(map({ ambient: 'night', lights: [{ x: 2, y: 1 }] }))
  assert.ok(one.length > 3 && !one.some(id => two.includes(id)))
})

test('a town has lamps at its doors, and houses in the way of them', () => {
  const ward = town.district(box(8, 6, 16, 12), { density: 0.9, seed: 3 }), lamps = share => town.lampsOf(ward, { share }).lights, all = lamps(1), { stands } = town.lampsOf(ward)
  assert.equal(stands.length, ward.buildings.length)
  assert.ok(all.length > 5 && all.every(({ x, y }) => !ward.buildings.some(({ outline }) => inside(outline, x, y))), 'they hang outside')
  assert.equal(lamps(0).length, 0)
  const at = ({ x, y }) => `${x},${y}`, few = lamps(0.5).map(at), many = new Set(all.map(at))
  assert.ok(few.length < many.size && few.every(one => many.has(one)), 'more are lit, and none goes out')
  const map = ambient => town.townMap({ cols: 16, rows: 12, parts: [ward, label('Old Ward', [8, 6])], lighting: { ambient } })
  assert.ok(/-pale/.test(map('night')) && !/-pale/.test(map('day')), 'names are pale after dark')
})

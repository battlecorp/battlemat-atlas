import assert from 'node:assert/strict'
import test from 'node:test'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { CORALS, REEFS, SHIPS, bounds, box, campOf, flotsamOf, groundOf, holds, inside, lightsOf, misses, moved, offEdge, overlap, reefOf, shipOf, turning, wakeOf } from '@battlecorp/battlemat-atlas/core'

const SEEDS = [1, 2, 3, 4, 5, 6], styles = Object.keys(SHIPS), of = (things, ...kinds) => things.filter(({ kind }) => kinds.includes(kind))
const spots = things => new Set(things.map(({ kind, x, y, seed }) => [kind, x, y, seed].join()))
// What hangs over a deck, is a part of the ship herself or is not aboard.
const APART = ['hull', 'castle', 'yard', 'rigging', 'spar', 'anchor', 'lantern', 'panes', 'flotsam', 'hole'], WALLS = ['bulkhead', 'door', 'bars'], stands = deck => deck.things.filter(({ kind }) => !APART.includes(kind))
const fleet = options => styles.flatMap(style => SEEDS.map(seed => shipOf({ style, seed, ...options })))
const sized = [0.75, 1, 1.35].flatMap(scale => styles.flatMap(style => SEEDS.slice(0, 3).map(seed => ({ style, seed, length: SHIPS[style].length * scale })))), odd = [{ style: 'sloop', length: 8, beam: 3 }, { style: 'cog', length: 10, beam: 5.5 }, { style: 'brig', length: 26, beam: 5 }, { style: 'galleon', length: 24, beam: 10, guns: 9 }, { style: 'galleon', length: 19.6, beam: 6.8 }]
const name = ({ style, length, beam }) => `${style} ${length} by ${beam}`

test('what stands on a deck is inside the ship, and nothing stands in anything else', () => {
  for (const options of [...sized, ...odd]) {
    const ship = shipOf({ ...options, cargo: 1, crew: 1 })
    for (const deck of ship.decks) {
      assert.ok(holds(ship.outline, deck.outline) || deck.level === 0, `${name(ship)}: the ${deck.name} is wider than she is`)
      assert.ok(holds(deck.outline, deck.floor), deck.name)
      const all = stands(deck)
      for (const one of all) for (const ground of groundOf(one)) {
        // A gun points out through her side.
        const over = ground.length > 2 ? ground : [], out = one.kind === 'cannon' ? 0.45 : WALLS.includes(one.kind) ? 0.05 : 0.02
        for (const p of over) assert.ok(inside(deck.floor, ...p) || offEdge(deck.floor, p) < out, `${name(ship)}, ${deck.name}: ${one.kind} at ${[one.x, one.y]} is out through her side`)
      }
      for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) {
        // Walls join each other, and may meet at a mast.
        if ([a, b].every(({ kind }) => WALLS.includes(kind) || kind === 'post')) continue
        for (const p of groundOf(a)) for (const q of groundOf(b)) assert.ok(overlap(p, q) < 0.01, `${name(ship)}, ${deck.name}: ${a.kind} at ${[a.x, a.y]} is in a ${b.kind} at ${[b.x, b.y]}`)
      }
    }
  }
})

test('masts and ladders line up through every deck', () => {
  for (const ship of [...fleet(), ...odd.map(shipOf)]) {
    const [upper, ...below] = ship.decks, masts = of(upper.things, 'mast')
    assert.equal(masts.length, SHIPS[ship.style].masts.length)
    for (const deck of below) for (const post of of(deck.things, 'post')) assert.ok(masts.some(({ x, y }) => x === post.x && y === post.y), `${name(ship)}: a post on the ${deck.name} is under no mast`)
    assert.equal(ship.links.length, ship.decks.length - 1)
    for (const { from, to, x, y } of ship.links) {
      const down = of(ship.decks[from].things, 'hatch').find(one => one.to === to), up = of(ship.decks[to].things, 'ladder').find(one => one.to === from)
      assert.deepEqual([down.x, down.y, up.x, up.y], [x, y, x, y], `${name(ship)}: from deck ${from} to ${to}`)
      assert.equal(down.state, 'open')
    }
  }
})

// Where someone can walk to from one place on a deck, if nothing is nearer to them than half
// their width on the way. They step over a coil of rope, and duck under a hammock.
const OPEN = ['hull', 'castle', 'yard', 'rigging', 'spar', 'anchor', 'lantern', 'flotsam', 'steps', 'door', 'ladder', 'hatch', 'hammock', 'coil']
function walks(deck, [sx, sy], half = 0.17, step = 0.17) {
  const rails = of(deck.things, 'castle').flatMap(({ rails }) => rails).map(([[ax, ay], [bx, by]]) => box((ax + bx) / 2, (ay + by) / 2, 0.02, Math.abs(by - ay))), shut = new Set(), been = new Set(['0,0']), edge = [[0, 0]], at = (i, j) => [sx + i * step, sy + j * step]
  for (const area of [...deck.things.filter(({ kind }) => !OPEN.includes(kind)).flatMap(groundOf), ...rails]) {
    const [l, t, r, b] = bounds(area), over = (from, to, start) => { const all = []; for (let k = Math.ceil((from - half - start) / step); start + k * step <= to + half; k++) all.push(k); return all }
    for (const i of over(l, r, sx)) for (const j of over(t, b, sy)) if (!shut.has(`${i},${j}`) && (inside(area, ...at(i, j)) || offEdge(area, at(i, j)) < half)) shut.add(`${i},${j}`)
  }
  while (edge.length) { const [i, j] = edge.pop(); for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) { const key = `${u},${v}`; if (been.has(key) || shut.has(key) || !inside(deck.floor, ...at(u, v))) continue; been.add(key); edge.push([u, v]) } }
  const reached = [...been].map(key => at(...key.split(',').map(Number)))
  return area => reached.some(p => inside(area, ...p))
}
test('every room can be walked to from the ladders, whatever is in the way', () => {
  const laden = Array.from({ length: 24 }, (_, i) => shipOf({ style: i % 2 ? 'brig' : 'galleon', seed: i + 7, cargo: 0.9 }))
  for (const ship of [...fleet({ cargo: 1, crew: 1 }), ...fleet({ cargo: 0.5, sails: 'set' }), ...laden]) for (const [level, deck] of ship.decks.entries()) {
    // The full holds of a few more, as it is there that a way is most easily lost.
    if (laden.includes(ship) && deck.name !== 'Hold') continue
    const ways = ship.links.flatMap(({ from, to, x, y }) => (from === level || to === level ? [[x, y]] : []))
    for (const way of ways) {
      const reaches = walks(deck, way)
      // Whoever is in the cell is there behind bars.
      for (const { name: room, area } of deck.rooms) assert.equal(reaches(area), room !== 'Cell', `${name(ship)}: the ${room} from ${way}`)
    }
  }
})

test('guns stand in pairs across the deck, and point out over the side', () => {
  for (const ship of fleet()) for (const deck of ship.decks) {
    const guns = of(deck.things, 'cannon')
    for (const { x, y, turn, d } of guns) {
      assert.ok(guns.some(other => other.x === x && Math.abs(other.y + y) < 1e-9), `${name(ship)}: a gun at ${x} has none across from it`)
      assert.equal(turn, y < 0 ? 180 : 0)
      const muzzle = [x, y + (Math.sign(y) * d) / 2]
      assert.ok(offEdge(deck.outline, muzzle) < 0.45, `${name(ship)}: a gun at ${x} does not reach the side`)
    }
  }
  // As many as there should be, whatever else is on the deck, and none too close to another.
  const aside = (ship, level = 0) => of(ship.decks[level].things, 'cannon').filter(({ y }) => y > 0)
  for (const style of styles) for (const scale of [1, 1.35]) for (const seed of SEEDS) for (const guns of [undefined, 0, 1, SHIPS[style].guns]) {
    const ship = shipOf({ style, seed, length: SHIPS[style].length * scale, guns }), wanted = guns ?? Math.round(SHIPS[style].guns * scale)
    assert.equal(aside(ship).length, wanted, `${name(ship)}: ${guns} guns on a side`)
    if (style === 'galleon') assert.equal(aside(ship, 1).length, wanted, `${name(ship)}: ${guns} guns on a side of the lower deck`)
  }
  for (const style of styles) for (const { things } of shipOf({ style, guns: 40 }).decks) { const row = of(things, 'cannon').filter(({ y }) => y > 0).sort((a, b) => a.x - b.x); row.slice(1).forEach((gun, i) => assert.ok(gun.x - row[i].x > gun.w + 0.29, `${style}: guns side by side`)) }
})

test('more cargo and more crew only add', () => {
  const STORES = ['crate', 'barrel', 'sack', 'chest', 'coil'], total = [0, 0]
  for (const style of styles) for (const seed of SEEDS) {
    const aboard = (options, ...kinds) => { const all = shipOf({ style, seed, ...options }).decks.map(deck => spots(of(deck.things, ...kinds))); return new Set(all.flatMap((deck, i) => [...deck].map(one => `${i} ${one}`))) }
    for (const [i, [few, many]] of [[aboard({ cargo: 0.2 }, ...STORES), aboard({ cargo: 0.9 }, ...STORES)], [aboard({ crew: 0.2 }, 'hammock'), aboard({ crew: 0.95 }, 'hammock')]].entries()) {
      total[i] += many.size - few.size
      for (const one of few) assert.ok(many.has(one), `${style}: ${one} is gone`)
    }
  }
  assert.ok(total[0] > 400 && total[1] > 150, String(total))
})

test('a worse condition breaks more, and mends and moves nothing', () => {
  let more = 0
  for (const style of styles) for (const seed of SEEDS) {
    const at = condition => shipOf({ style, seed, condition }), masts = ship => of(ship.things, 'mast').map(({ state }) => state === 'broken'), holes = ship => ship.decks.flatMap((deck, i) => of(deck.things, 'hole').map(({ x, y }) => `${i} ${x},${y}`)), firm = ship => spots(of(ship.things, 'mast', 'cannon', 'helm', 'capstan', 'hatch', 'crate', 'barrel'))
    const [sound, worn, bad] = [1, 0.6, 0.35].map(at)
    assert.deepEqual([masts(sound).filter(Boolean).length, holes(sound).length, of(sound.things, 'flotsam').length], [0, 0, 0])
    masts(worn).forEach((down, i) => assert.ok(!down || masts(bad)[i], `${style}: a mast stands again`))
    more += holes(bad).length - holes(worn).length
    for (const one of holes(worn)) assert.ok(holes(bad).includes(one), `${style}: a hole at ${one} is mended`)
    assert.deepEqual(firm(bad), firm(sound), style)
  }
  assert.ok(more > 40, String(more))
})

test('a ship in two is all aboard one half or the other, with each mast by its stump', () => {
  for (const style of styles) for (let seed = 7; seed < 40; seed++) assert.ok(overlap(...shipOf({ style, seed, condition: 0.1 }).hulls) < 0.01, `${style} ${seed}: her halves lie on each other`)
  for (const style of styles) for (const seed of SEEDS) {
    const ship = shipOf({ style, seed, condition: 0.15 }), whole = shipOf({ style, seed }), size = area => Math.abs(turning(area)) / 2
    assert.equal(ship.hulls.length, 2)
    assert.ok(ship.hulls.every(half => size(half) > size(whole.outline) * 0.2), style)
    assert.ok(overlap(...ship.hulls) < 0.01, `${style}: her halves lie on each other`)
    assert.ok(ship.hulls.flat().every(p => inside(ship.outline, ...p) || offEdge(ship.outline, p) < 1e-6))
    for (const deck of ship.decks) {
      const halves = of(deck.things, 'hull')
      assert.equal(halves.length, 2)
      for (const { kind, x, y } of deck.things) if (['mast', 'post', 'helm', 'capstan', 'hatch', 'ladder', 'crate', 'barrel', 'bunk', 'stove'].includes(kind)) assert.ok(halves.some(({ outline }) => inside(outline, x, y)), `${style}: a ${kind} fell between her halves`)
    }
    for (const { state, x, y, r } of of(ship.things, 'mast')) if (state === 'broken') assert.ok(of(ship.things, 'spar').some(({ broken, line: [[u, v]] }) => broken && Math.hypot(u - x, v - y) < r + 0.2), `${style}: a mast has left its stump`)
    for (const { x, y } of of(ship.things, 'flotsam')) assert.ok(!ship.hulls.some(half => inside(half, x, y)), `${style}: flotsam on her deck`)
  }
})

test('a layout that is moved is the same one elsewhere', () => {
  const near = (a, b, at = '') => {
    if (typeof a === 'number') return assert.ok(Math.abs(a - b) < 1e-6, `${at}: ${a} and ${b}`)
    if (a === null || typeof a !== 'object') return assert.equal(a, b, at)
    assert.deepEqual(Object.keys(a), Object.keys(b), at)
    for (const key of Object.keys(a)) near(a[key], b[key], `${at}.${key}`)
  }
  for (const options of [{ style: 'brig', seed: 3 }, { style: 'galleon', condition: 0.2, seed: 5 }]) near(moved(shipOf(options), 14, 6, -35), shipOf({ ...options, x: 14, y: 6, turn: -35 }))
  const camp = campOf(box(0, 0, 14, 10), { seed: 4, paths: [{ line: [[-9, 0], [0, 0]], width: 1 }] }), there = moved(camp, 20, 9, 90), [[x, y, heading]] = camp.entrances
  near(there.entrances, [[20 - y, 9 + x, heading + 90]])
  near(moved(moved(camp, 0, 0, 90), 0, 0, -90), camp)
  assert.deepEqual(there.things.map(({ kind, seed }) => [kind, seed]), camp.things.map(({ kind, seed }) => [kind, seed]))
  // A line's points may say how wide it is there, and that goes with them.
  near(moved({ kind: 'ravine', line: [[1, 0, 2], [3, 0]], width: 1 }, 0, 5, 90), { kind: 'ravine', line: [[0, 6, 2], [0, 8]], width: 1 })
})

test('a reef leaves its channels open, and more of it only adds', () => {
  const water = box(12, 8, 24, 16), channel = { line: [[-1, 4], [10, 7], [25, 12]], width: 2.4 }, buoy = { x: 5, y: 12, r: 1.5 }
  for (const style of Object.keys(REEFS)) for (const seed of SEEDS) {
    const reef = density => reefOf(water, { style, seed, density, paths: [channel], keep: [buoy] }).things.filter(({ kind }) => kind !== 'shoal'), few = reef(0.3), many = reef(1)
    assert.ok(many.length > few.length && many.length > 12, style)
    for (const one of spots(few)) assert.ok(spots(many).has(one), one)
    for (const one of many) {
      assert.ok(REEFS[style][one.kind], `${one.kind} on a reef of ${style}`)
      assert.ok(misses(channel.line, 1.15, groundOf(one)), `${one.kind} in the channel`)
      assert.ok(Math.hypot(one.x - 5, one.y - 12) > 1.5 + one.r)
      if (one.kind === 'coral') assert.ok(CORALS.includes(one.form))
    }
  }
  const drift = density => spots(flotsamOf(water, { density, keep: [buoy], seed: 2 }).things), some = drift(0.2), more = drift(0.8)
  assert.ok(some.size && more.size > some.size)
  for (const one of some) assert.ok(more.has(one), one)
  // It may lie thicker in some places than in others.
  assert.ok(flotsamOf(water, { density: x => (x < 12 ? 1 : 0), seed: 2 }).things.every(({ x }) => x < 12))
})

test('a wake follows its ship, and ends where she is', () => {
  const ship = shipOf({ style: 'sloop', x: 9, y: 7, turn: 140 }), [wake] = wakeOf(ship).things, [u, v] = wake.line.at(-1), stern = ship.things.find(({ kind }) => kind === 'lantern')
  assert.ok(Math.hypot(u - stern.x, v - stern.y) < 0.1)
  assert.ok(Math.hypot(u - wake.at[0], v - wake.at[1]) - ship.length < 0.1)
  // She came from behind herself, so the wake is further off all along.
  const far = wake.line.map(([x, y]) => Math.hypot(x - ship.x, y - ship.y))
  assert.deepEqual(far, [...far].sort((a, b) => b - a))
  const bend = [[0, 0], [5, 3], [9, 7]]
  assert.deepEqual(wakeOf(ship, { way: bend }).things[0].line[0], [0, 0])
})

test('lanterns burn aboard a sound ship, and are out on a wreck', () => {
  const lit = condition => shipOf({ style: 'galleon', condition }).decks.map(deck => lightsOf(deck).lights.length)
  assert.ok(lit(1).every(Boolean), String(lit(1)))
  assert.deepEqual(lit(0.2), [0, 0, 0])
  // Bulkheads keep the light in, and the lamp on a mast is not shaded by it.
  const [, lower] = shipOf({ style: 'brig' }).decks, { lights, stands: walls } = lightsOf(lower)
  assert.ok(walls.some(({ line }) => line))
  const byNight = paint.fieldMap({ cols: 24, rows: 8, ground: 'sea', body: String(paint.scene(moved(lower, 12, 4))), lighting: { ambient: 'dark', ...lightsOf(moved(lower, 12, 4)) } })
  assert.ok(lights.length > 1 && !/NaN|undefined/.test(byNight))
})

test('ships and seas are drawn in both styles, the same each time, and from saved data', () => {
  const waves = { kind: 'waves', area: box(12, 7, 24, 14), height: 0.8, seed: 2 }, swirl = { kind: 'whirlpool', x: 5, y: 4, r: 2 }, planks = [{ kind: 'gangplank', line: [[2, 2], [4, 3]] }, { kind: 'grapnel', line: [[6, 6], [8, 5]] }]
  const ships = [...styles.map((style, i) => shipOf({ style, x: 12, y: 7, turn: i * 40, sails: ['set', 'furled', 'none', 'set'][i], seed: i + 1 })), shipOf({ style: 'galleon', condition: 0.2 }), shipOf({ style: 'sloop', condition: 0.5 })]
  const pictures = [[waves, swirl, reefOf(box(12, 7, 24, 14)), ...ships.slice(0, 2).map(ship => wakeOf(ship))], planks, ...ships.flatMap(ship => ship.decks)]
  for (const layout of pictures) for (const style of [paint, ink]) {
    const all = [layout].flat(), first = String(style.scene(...all)), saved = String(style.scene(...JSON.parse(JSON.stringify(all))))
    assert.ok(first && !/NaN|undefined|Infinity/.test(first))
    assert.ok(first === String(style.scene(...all)) && first === saved, 'it is drawn differently from saved data')
  }
  // A plan has its squares over the floors of a scene, and under what stands there.
  const [deck] = shipOf({ style: 'brig', x: 12, y: 6 }).decks, plan = ink.openSheet({ cols: 24, rows: 12, body: () => ink.scene(deck) }), { ground, low } = ink.scene(deck), squares = plan.indexOf('stroke="#4d3d2a"')
  assert.ok(plan.indexOf(ground.slice(0, 200)) < squares && squares < plan.indexOf(low.slice(0, 200)))
})

test('names and sizes that no ship has are refused', () => {
  assert.throws(() => shipOf({ style: 'submarine' }), /there is no such ship as submarine: choose from sloop, cog, brig, galleon/)
  assert.throws(() => shipOf({ sails: 'torn' }), /there are no such sails as torn/)
  assert.throws(() => shipOf({ length: 4 }), new RangeError('a brig has to be at least 14 cells long and 2.6 across'))
  assert.throws(() => shipOf({ beam: 2 }), RangeError)
  assert.throws(() => reefOf(box(5, 5, 9, 9), { style: 'sand' }), /there is no such reef as sand/)
  for (const style of [paint, ink]) {
    const seeded = style === paint ? [() => 0.5] : []
    assert.throws(() => style.hatch(0, 0, 0, { state: 'ajar' }), /there is no such hatch as ajar/)
    assert.throws(() => style.mast(0, 0, 0.3, ...seeded, { state: 'bent' }), /there is no such mast as bent/)
    assert.throws(() => style.yard([[0, 0], [2, 0]], ...seeded, { sail: 'red' }), /there is no such sail as red/)
    assert.throws(() => style.coral(0, 0, 0.3, ...seeded, { form: 'tree' }), /there is no such coral as tree/)
    assert.throws(() => style.flotsam(0, 0, 0, ...seeded, { what: 'whale' }), /there is no such flotsam as whale/)
  }
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { chart } from '@battlecorp/battlemat-atlas/atlas'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { raise, townMap } from '@battlecorp/battlemat-atlas/town'
import { beside, bounds, closeUp, extent, groundOf, holds, houseOf, inside, laid, moved, offEdge, overlap, postsOf, rng, round } from '@battlecorp/battlemat-atlas/core'
import { downstairs, lamp, upstairs } from '../examples/journey.mjs'
import { region } from '../examples/charts.mjs'
import * as towns from '../examples/towns.mjs'

const near = (a, b, off = 1e-6) => a.every((n, i) => Math.abs(n - b[i]) <= off)
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const buildings = Object.values(towns).flatMap(town => town().parts.flat().flatMap(part => part.buildings ?? (part.wings ? [part] : [])))
// More of them, on lots that are nowhere near square.
const crooked = Array.from({ length: 270 }, (_, i) => { const r = rng(i + 1), w = 0.8 + r() * 1.9, d = 0.8 + r() * 1.9, off = () => (r() - 0.5) * 0.8; return raise(['house', 'tavern', 'shop', 'warehouse', 'guildhall', 'townHall', 'temple', 'barn', 'shed'][i % 9], laid([[off(), off()], [w + off(), off()], [w + off(), d + off()], [off(), d + off()]], 5, 5, r() * 360), { seed: i }) })
// Temples with a porch that meets the rest at a corner alone when they are set on the grid,
// and with one that is hidden by the rest. Each is there four times, to be turned each way.
for (const lot of [[[0.4, -0.2], [1.2, 0.2], [0.7, 2.1], [0.2, 1.9]], [[0.1, -0.2], [0.8, 0.2], [0.6, 2.3], [0.4, 2.6]], [[0.2, 0.2], [2.1, -0.3], [1.8, 0.9], [0.2, 0.4]], [[0.3, 0.3], [2.8, 0], [2.3, 1.2], [-0.3, 0.6]]]) crooked.push(...Array.from({ length: 4 }, () => raise('temple', lot, { seed: 1 })))
const called = ({ kind, door }) => `the ${kind} at ${door.map(n => n.toFixed(1))}`
// The cells of each room of a house, and what stands on the side of a cell towards another.
const cellsOf = house => new Map(house.rooms.flatMap(({ rects }, room) => rects.flatMap(([x, y, w, d]) => Array.from({ length: w * d }, (_, k) => [`${x + (k % w)},${y + Math.floor(k / w)}`, room]))))
function between(house, i, j, di, dj) {
  const [u, v] = [i + 0.5 + di / 2, j + 0.5 + dj / 2], on = ([[ax, ay], [bx, by]]) => u > Math.min(ax, bx) - 1e-6 && u < Math.max(ax, bx) + 1e-6 && v > Math.min(ay, by) - 1e-6 && v < Math.max(ay, by) + 1e-6
  return [...house.things.filter(({ kind }) => kind === 'wall').flatMap(({ lines }) => lines.flatMap(line => line.slice(1).map((p, k) => [line[k], p])).filter(on)).map(() => 'wall'), ...house.doors.filter(({ x, y }) => near([x, y], [u, v])).map(() => 'door'), ...house.windows.filter(({ line }) => on(line)).map(() => 'window')]
}

test('a place on one map is taken to where it is on a larger one', () => {
  const up = closeUp([4, 7], { times: 6, to: [10, 20], turn: 90 }), back = closeUp([10, 20], { times: 1 / 6, to: [4, 7], turn: 0 })
  assert.ok(near(up([4, 7]), [10, 20]) && near(up([5, 7]), [10, 26]) && near(up([4, 8]), [4, 20]))
  assert.deepEqual(up([[[5, 7], [4, 8]]]), [[up([5, 7]), up([4, 8])]])
  assert.ok(near(back(closeUp([4, 7], { to: [10, 20] })([1.5, 3])), [1.5, 3]))
  for (const times of [0, -2, NaN]) assert.throws(() => closeUp([0, 0], { times }), RangeError)
})

test('every building of a town can be gone into, and all of it walked through', () => {
  assert.ok(buildings.length > 400)
  for (const [n, building] of [...buildings, ...crooked].entries()) {
    const house = houseOf(building, { x: 3, y: 5, turn: (n % 4) * 90 }), cells = cellsOf(house), said = called(building)
    // One thing on every side of a room, a wall or a door or a window, and nothing in it.
    for (const [key, room] of cells) for (const [di, dj] of AROUND) {
      const [i, j] = key.split(',').map(Number), beyond = cells.get(`${i + di},${j + dj}`), stands = between(house, i, j, di, dj)
      assert.equal(stands.length, beyond === room ? 0 : 1, `${said}: ${stands.join(' and ') || 'nothing'} beside ${key}`)
      if (stands[0] === 'window') assert.equal(beyond, undefined, `${said}: a window between two rooms`)
    }
    const [first] = [...cells.keys()].filter(key => { const [i, j] = key.split(',').map(Number); return Math.hypot(i + 0.5 - house.door.x, j + 0.5 - house.door.y) < 0.51 }), been = new Set([first]), edge = [first]
    while (edge.length) { const [i, j] = edge.pop().split(',').map(Number); for (const [di, dj] of AROUND) { const key = `${i + di},${j + dj}`; if (been.has(key) || !cells.has(key) || between(house, i, j, di, dj).some(one => one !== 'door')) continue; been.add(key); edge.push(key) } }
    assert.equal(been.size, cells.size, `${said}: some of it cannot be walked to`)
    assert.ok(house.windows.length > 0, `${said} has no window`)
    // Walls that meet at a corner are one, with a post there and not two.
    const { lines } = house.things.find(({ kind }) => kind === 'wall'), ends = lines.flatMap(line => [line[0], line.at(-1)]).map(String)
    assert.equal(new Set(ends).size, ends.length, `${said}: walls that end at the same place`)
    for (const line of lines) { const posts = postsOf(line); for (const place of line) assert.equal(posts.filter(([x, y]) => near([x, y], place)).length, 1, `${said}: posts at ${place}`) }
    const [left, top, right, foot] = bounds([...cells.keys()].map(key => key.split(',').map(Number)))
    assert.deepEqual([left, top, right - left + 1, foot - top + 1], [3, 5, house.cols, house.rows], said)
  }
})

test('a house has the size, the shape and the door that it has in the town', () => {
  for (const [n, building] of buildings.entries()) {
    const turn = (n % 4) * 90, house = houseOf(building, { turn }), said = called(building), [a, b] = house.up(building.front), along = Math.atan2(b[1] - a[1], b[0] - a[0]), [sin, cos] = [Math.sin(along), Math.cos(along)]
    assert.ok(Math.min(Math.abs(sin), Math.abs(cos)) < 1e-6, `${said}: its front is not along the grid`)
    // The door is where it is in the town, as far as whole cells allow, or behind that.
    const [u, v] = house.up(building.door), aside = (house.door.x - u) * cos + (house.door.y - v) * sin
    assert.ok(Math.abs(aside) <= 0.5 + 1e-6, `${said}: its door is ${aside.toFixed(2)} cells to one side`)
    for (const { of, rects } of house.rooms) for (const [i, [x, y, w, d]] of rects.entries()) {
      assert.ok(of.length > 1 || Math.min(w, d) >= 2, `${said}: a room too small to use`)
      // Each of its walls is within half a cell of where it is in the town, and those of what
      // is built on to it within one.
      const [across, down] = [0, 1].map(k => house.up(building.wings[of[i]]).map(p => p[k]).sort((a, b) => a - b)), side = all => (all.length === 4 ? (all[0] + all[1]) / 2 : all[0])
      const off = Math.max(...[[side(across), x], [side(across.reverse()), x + w], [side(down), y], [side(down.reverse()), y + d]].map(([a, b]) => Math.abs(a - b)))
      if (of.length === 1) assert.ok(off < (of[0] ? 1.1 : 0.51), `${said}: a wall is ${off.toFixed(2)} cells from its place`)
    }
  }
})

test('a house can be floored, lit and moved as the author likes, and is the same each time', () => {
  const plain = houseOf(lamp), more = houseOf(lamp, { doors: [[1, 9]], windows: 0, floor: ['boards', 'flags'], width: 0.4 }), of = (house, kind) => house.things.filter(one => one.kind === kind)
  assert.deepEqual(JSON.stringify(houseOf(lamp)), JSON.stringify(plain))
  assert.deepEqual(more.rooms, plain.rooms)
  assert.deepEqual(more.doors.slice(0, 3).map(({ x, y }) => [x, y]), plain.doors.map(({ x, y }) => [x, y]))
  assert.ok(more.doors.length === plain.doors.length + 1 && more.windows.length === 0 && of(more, 'boards').length === 2 && of(more, 'paving').length === 1)
  assert.throws(() => houseOf(lamp, { floor: 'marble' }), /no such floor as marble: choose from boards, flags, cobbles/)
  assert.throws(() => houseOf(lamp, { walls: 'paper' }), /no such wall as paper: choose from timber, stone/)
  // One that is moved keeps its rooms, and leaves out what only held where it was.
  const away = moved(plain, 30, 12, 25), whole = area => extent(area).toFixed(6)
  assert.ok(!('rects' in away.rooms[0]) && !('up' in away) && !('cols' in away) && !/null/.test(JSON.stringify(away)))
  assert.deepEqual(away.rooms.flatMap(({ areas }) => areas.map(whole)), plain.rooms.flatMap(({ areas }) => areas.map(whole)))
  assert.ok(holds(away.rooms[0].areas[0], [away.rooms[0].at]) && offEdge(away.rooms[0].areas[0], [away.door.x, away.door.y]) < 1e-6 && away.windows.every(({ line }) => line.every(p => away.rooms.some(({ areas }) => offEdge(areas[0], p) < 1e-6))))
  for (const draw of [paint, ink]) for (const house of [plain, more, away]) assert.ok(!/NaN|undefined|Infinity/.test(String(draw.scene(house))))
})

test('a timbered wall has a post at its ends and corners, and others between them', () => {
  const wall = [[0, 0], [7, 0], [7, 4]], posts = postsOf(wall, { every: 2 }), gaps = posts.slice(1).map(([x, y], i) => Math.hypot(x - posts[i][0], y - posts[i][1]))
  for (const place of wall) assert.equal(posts.filter(([x, y]) => near([x, y], place)).length, 1)
  assert.ok(gaps.every(gap => gap > 1.3 && gap < 2.7), String(gaps))
  assert.deepEqual(postsOf([wall, [[1, 1], [1, 3]]], { every: 2 }), [...posts, ...postsOf([[1, 1], [1, 3]], { every: 2 })])
  // One that bends little by little has no corners.
  assert.ok(postsOf(round(4, 4, 3, 3, 60).slice(0, 30)).length < 6)
})

test('a house of stone has thicker walls, with doors as deep as they are', () => {
  const [timber, stone] = ['timber', 'stone'].map(walls => houseOf(lamp, { walls })), wall = house => house.things.find(({ kind }) => kind === 'wall')
  assert.ok(wall(stone).of === 'stone' && wall(stone).width > wall(timber).width)
  assert.ok([timber, stone].every(house => house.doors.every(({ d }) => d === wall(house).width)))
  assert.deepEqual(wall(stone).lines, wall(timber).lines)
  // Only the walls are drawn in another way.
  for (const draw of [paint, ink]) {
    const [one, other] = [timber, stone].map(house => String(draw.scene({ things: [wall(house)] })))
    assert.ok(one.length > 200 && other.length > 200 && one !== other && !/NaN|undefined|Infinity/.test(one + other))
  }
})

test('the port has the name that it has on the map of the country, and the sea to the west', () => {
  const country = region(), port = towns.port(), sheets = [chart(country), townMap(port)]
  for (const svg of sheets) assert.ok(svg.includes('>Saltmouth<'))
  // So many cells to the west of a place, or to the east if less than 0, by the compass on each map.
  const [abroad, here] = sheets.map(svg => {
    const at = letter => svg.match(new RegExp(`x="([\\d.]+)" y="([\\d.]+)"[^>]*>${letter}</text>`)).slice(1).map(Number), [ex, ey] = at('E'), [wx, wy] = at('W'), long = Math.hypot(wx - ex, wy - ey)
    return ([x, y], by) => [x + ((wx - ex) / long) * by, y + ((wy - ey) / long) * by]
  })
  const { lands } = country.parts.flat().find(part => part.lands?.length), [city] = country.parts.flat().find(part => part.clear?.some(({ of }) => of?.name === '"Saltmouth"')).marks
  const dry = place => lands.some(land => inside(land, ...place)), [{ area: harbour }] = port.parts[0].clear, wet = place => inside(harbour, ...place)
  assert.ok(dry([city.x, city.y]) && !dry(abroad([city.x, city.y], 3)) && dry(abroad([city.x, city.y], -3)))
  assert.ok(!wet(lamp.door) && wet(here(lamp.door, 3)) && !wet(here(lamp.door, -3)))
})

test('the tavern stands in its own walls, with nothing in the way of anyone', () => {
  const { cols, rows, inn, outside, inside: furniture } = upstairs(), rooms = inn.rooms.flatMap(({ areas }) => areas), stands = [...furniture, ...outside].filter(({ layer, kind }) => layer !== 'ground' && kind !== 'paving' && kind !== 'castle'), name = ({ kind, x, y }) => `${kind ?? 'a piece'} at ${x.toFixed(1)}, ${y.toFixed(1)}`
  for (const [i, wing] of lamp.wings.entries()) assert.ok(near(bounds(inn.up(wing)), bounds(rooms[i]), 0.5), `wing ${i} is not where it is in the town`)
  assert.ok(near(inn.up(lamp.door), [inn.door.x, inn.door.y], 0.5 + 1e-6))
  for (const one of furniture) if (one.x !== undefined) for (const ground of groundOf(one)) assert.ok(rooms.some(room => holds(room, ground)), `${name(one)} is not in a room`)
  for (const one of outside) if (one.kind !== 'paving') for (const ground of groundOf(one)) assert.ok(!rooms.some(room => overlap(room, ground) > 0.02), `${name({ x: 0, y: 0, ...one })} is in the house`)
  for (const [i, a] of stands.entries()) for (const b of stands.slice(i + 1)) for (const p of groundOf(a)) for (const q of groundOf(b)) assert.ok(overlap(p, q) < 0.02, `${name(a)} is in ${name(b)}`)
  // From the street to every room, the bar, the fire and the trapdoor.
  const shut = [...furniture, ...outside].filter(({ layer, kind, x }) => layer !== 'ground' && kind !== 'paving' && kind !== 'hatch' && (kind === 'castle' || x !== undefined)).flatMap(groundOf), walls = inn.things.filter(({ kind }) => kind === 'wall' || kind === 'panes').flatMap(one => groundOf({ width: 0.3, ...one }))
  const step = 0.2, half = 0.2, free = (x, y) => x > 0 && y > 0 && x < cols && y < rows && ![...shut, ...walls].some(area => inside(area, x, y) || offEdge(area, [x, y]) < half), start = [inn.door.x, inn.door.y - 1], been = new Set(['0,0']), edge = [[0, 0]], at = (i, j) => [start[0] + i * step, start[1] + j * step]
  while (edge.length) { const [i, j] = edge.pop(); for (const [di, dj] of AROUND) { const key = `${i + di},${j + dj}`; if (been.has(key) || !free(...at(i + di, j + dj))) continue; been.add(key); edge.push([i + di, j + dj]) } }
  const reached = [...been].map(key => at(...key.split(',').map(Number))), hatch = furniture.find(({ kind }) => kind === 'hatch')
  for (const [what, x, y] of [['the taproom', ...inn.rooms[0].at], ['the bar', 4.6, 7], ['the fire', 11.6, 8.2], ['the kitchen', 5.2, 12], ['the stove', 3.1, 14.3], ['the trapdoor', hatch.x, hatch.y], ['the stairs', 10.75, 13.2], ['the yard', 8, 13]]) assert.ok(reached.some(([u, v]) => Math.hypot(u - x, v - y) < 0.45), `no way to ${what}`)
})

test('the cellar is right under the tavern, and comes out under the quay', () => {
  const { inn, inside: furniture } = upstairs(), { over, plan, things, water, gangplank, sea } = downstairs(), rooms = over.rooms.flatMap(({ areas }) => areas), [hatch, ladder] = [[furniture, 'hatch'], [things, 'ladder']].map(([all, kind]) => all.find(one => one.kind === kind))
  assert.ok(near([hatch.x - inn.x, hatch.y - inn.y], [ladder.x - over.x, ladder.y - over.y]), 'the ladder does not come down from the trapdoor')
  for (const { id, cells } of plan.rooms.filter(({ kind }) => kind === 'room')) for (const [x, y] of cells) assert.ok(rooms.some(room => inside(room, x + 0.5, y + 0.5)), `${id} is not under the house`)
  assert.equal(plan.unreachable([Math.floor(ladder.x), Math.floor(ladder.y)]).length, 0)
  // The quay of the town, from its edge at the water to the street behind it, is over the landing.
  const quay = towns.port().parts.find(({ kind }) => kind === 'quay'), [outer, inner] = [-1, 1].map(side => beside(over.up(quay.course), side * quay.width * 3)), landing = plan.regions.find(({ id }) => id === 'landing').cells, across = (line, x) => line.reduce((best, p) => (Math.abs(p[0] - x) < Math.abs(best[0] - x) ? p : best))[1]
  assert.ok(Math.abs(across(outer, over.door.x) - sea) <= 0.6)
  for (const [x, y] of landing) assert.ok(y + 1 > across(outer, x) - 0.6 && y < across(inner, x) + 0.6, `the landing is not under the quay at ${x}, ${y}`)
  const boat = things.find(({ kind }) => kind === 'skiff')
  assert.ok(inside(water, boat.x, boat.y) && inside(water, ...gangplank[0]) && !inside(water, ...gangplank[1]))
  for (const [i, a] of things.entries()) for (const b of things.slice(i + 1)) if (a.r && b.r && ![a, b].includes(boat)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > Math.min(a.r + b.r, 0.9) - 0.12, `${a.kind} at ${a.x}, ${a.y} is in the ${b.kind} at ${b.x}, ${b.y}`)
})

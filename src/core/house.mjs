// From one map to another at a larger scale, and from there into a building.
//
//   const inn = houseOf(quarter.buildings.find(({ name }) => name === 'The Bell'), { x: 2, y: 4 })
//   fieldMap({ cols: 16, rows: 18, body: scene(inn, tables) })
//
// A cell of a town is thirty feet and one of a battle map is five, so that a building is
// six times as many cells across there as it is in the town.
import { laid, overlap, extent, box, centre } from './polygon.mjs'
import { bounds, course } from './geometry.mjs'
import { seedAt } from './random.mjs'

// What takes a place on one map to where it is on another that is `times` as large. What
// was at `from` is at `to` there, with the rest about it, turned clockwise by `turn`
// degrees. It takes a place, or a list of them, or a list of lists.
export function closeUp(from, { times = 6, to = [0, 0], turn = 0 } = {}) {
  if (!(times > 0)) throw new RangeError('a map has to be more than 0 times as large as another')
  const up = (place) => (typeof place[0] === 'number' ? laid([[(place[0] - from[0]) * times, (place[1] - from[1]) * times]], ...to, turn)[0] : place.map(up))
  return up
}

// Where the posts of a timbered wall stand along a line, or a list of lines: at its ends and
// its corners, and about so many cells apart between those. A list of [x, y, heading].
export function postsOf(lines, { every = 3 } = {}) {
  return (typeof lines[0][0] === 'number' ? [lines] : lines).flatMap((line) => {
    const sides = [[line[0]]]
    for (let i = 1; i < line.length; i++) {
      sides.at(-1).push(line[i])
      if (i < line.length - 1) { const [[ax, ay], [bx, by], [cx, cy]] = line.slice(i - 1, i + 2), bend = Math.atan2(cy - by, cx - bx) - Math.atan2(by - ay, bx - ax); if (Math.abs(Math.sin(bend / 2)) > 0.2) sides.push([line[i]]) }
    }
    // One corner is the end of a side and the start of the next, and has one post.
    return sides.flatMap((side, k) => { const way = course(side), n = Math.max(1, Math.round(way.length / every)); return Array.from({ length: n + 1 }, (_, i) => way.at((i / n) * way.length)).slice(k ? 1 : 0) })
  })
}

const mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length
const FLOORS = ['boards', 'flags', 'cobbles'], WALLS = ['timber', 'stone']
const known = (all, name, what) => { if (!all.includes(name)) throw new Error(`there is no such ${what} as ${name}: choose from ${all.join(', ')}`) }
// The four sides of a cell. Each is on a line of the grid, 'h' across the page or 'v' down
// it, that is so far right and down of its corner, with another cell over it that is so far
// off.
const SIDES = [['h', 0, 0, 0, -1], ['v', 1, 0, 1, 0], ['h', 0, 1, 0, 1], ['v', 0, 0, -1, 0]]
// Sides of cells in as few runs as they make, one after another in the same line.
const inRuns = (edges, alike = () => true) => [...edges].sort((a, b) => a.o.localeCompare(b.o) || a.across - b.across || a.along - b.along).reduce((runs, edge) => {
  const last = runs.at(-1)?.at(-1)
  if (last && last.o === edge.o && last.across === edge.across && last.along + 1 === edge.along && alike(last, edge)) runs.at(-1).push(edge); else runs.push([edge])
  return runs
}, [])
// Lines that end where another does, made one with it round the corner.
function chained(lines) {
  const all = [...lines], same = ([a, b], [c, d]) => a === c && b === d
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], both = same(a.at(-1), b[0]) ? [...a, ...b.slice(1)] : same(a.at(-1), b.at(-1)) ? [...a, ...b.slice(0, -1).reverse()] : same(a[0], b.at(-1)) ? [...b, ...a.slice(1)] : same(a[0], b[0]) ? [...b.slice(1).reverse(), ...a] : null
    if (both) { all[i] = both; all.splice(j, 1); j = i }
  }
  return all
}

// Wings on the grid, each as [left, top, right, bottom], made into rooms: which wings a
// room is made of, its rectangles, and the room that each cell belongs to.
function roomsOn(wings, sides) {
  const owner = new Map(), at = (i, j) => owner.get(`${i},${j}`), rooms = [], whose = [], size = ([l, t, r, b]) => Math.max(0, r - l) * Math.max(0, b - t)
  const cells = (rect) => Array.from({ length: size(rect) }, (_, k) => [rect[0] + (k % (rect[2] - rect[0])), rect[1] + Math.floor(k / (rect[2] - rect[0]))])
  const held = (rect, room) => cells(rect).filter(([i, j]) => ![undefined, room].includes(at(i, j)))
  const grown = ([l, t, r, b], far = 1) => [[l, t - far, r, b], [l, t, r, b + far], [l - far, t, r, b], [l, t, r + far, b]]
  for (const [k, wide] of sides.entries()) {
    // Two that lie across each other are one room, and not two that only touch.
    const into = wings.slice(0, k).findIndex((other) => overlap(other, wings[k]) > 0.05 * Math.min(extent(other), extent(wings[k]))), room = into < 0 ? rooms.length : whose[into]
    // What is another room's already is cut off.
    let rect = wide
    for (let taken = held(rect, room); taken.length; taken = held(rect, room)) { const [l, t, r, b] = rect, [m, n, s, u] = bounds(taken); rect = [[l, t, m, b], [s + 1, t, r, b], [l, t, r, n], [l, u + 1, r, b]].reduce((best, part) => (size(part) > size(best) ? part : best)) }
    // A room with a door to it is two cells across at the least.
    for (let more = 0; more < 2 && into < 0 && size(rect) && Math.min(rect[2] - rect[0], rect[3] - rect[1]) < 2; more++) { const [l, t, r, b] = rect; rect = grown(rect).filter(([m, n, s, u]) => (r - l < 2 ? s - m > r - l : u - n > b - t)).find((one) => !held(one, room).length) ?? rect }
    whose[k] = cells(rect).some(([i, j]) => at(i, j) === undefined) ? room : at(...cells(wide)[0])
    if (whose[k] !== room || !size(rect)) continue
    rooms[room] ??= { of: [], rects: [] }
    rooms[room].of.push(k); rooms[room].rects.push(rect); for (const [i, j] of cells(rect)) owner.set(`${i},${j}`, room)
  }
  // On a lot that is far from square, some end a little apart from the rest. The nearest of
  // them has a side moved out to meet the others, until they are all joined.
  const meet = (p, q) => { const across = Math.min(p[2], q[2]) - Math.max(p[0], q[0]), down = Math.min(p[3], q[3]) - Math.max(p[1], q[1]); return across >= 0 && down >= 0 && across + down > 0 }
  for (;;) {
    const parts = rooms.flatMap(({ rects }, room) => rects.map((rect, i) => ({ room, i, rect }))), joined = parts.slice(0, 1)
    for (const { rect } of joined) joined.push(...parts.filter((one) => !joined.includes(one) && meet(rect, one.rect)))
    const moves = parts.filter((one) => !joined.includes(one)).flatMap(({ room, i, rect }) => [1, 2, 3, 4, 5, 6].flatMap((far) => grown(rect, far)).filter((wide) => !held(wide, room).length && joined.some((one) => meet(wide, one.rect))).map((wide) => ({ room, i, wide, more: size(wide) - size(rect) })))
    if (!moves.length) return { rooms, owner }
    const { room, i, wide } = moves.reduce((best, move) => (move.more < best.more ? move : best))
    rooms[room].rects[i] = wide; for (const [i, j] of cells(wide)) owner.set(`${i},${j}`, room)
  }
}

// A building of a town from the inside, as a layout for any style: its floors, walls, doors
// and windows. It takes the wings, the front and the door of the building, as each of a
// town's has them, and sets it square with the grid, turned no more than that needs. Each
// wing is a room of whole cells, joined to the next by a door, or open to it where the two
// lie across each other. x, y is its top left corner.
//
//   times     how much larger this map is than the one the building stands on
//   turn      degrees to turn it further, by quarters
//   doors     places where there are more doors, each put in the wall that is nearest
//   windows   how many cells of wall there are to a window, at the front and the back, or 0
//   floor     boards, flags or cobbles, or a list of them, one for each wing
//   walls     timber or stone
//   width     how thick they are
//
// Gives { x, y, cols, rows, turn, rooms, door, doors, windows, up, things }. Each of the
// rooms is { of, rects, areas, at }: which of the wings it is made of, its rectangles as
// floorPlan takes them and as outlines, and the middle of the first. Each door says
// which rooms it `joins`. up takes places in the town to this map, as closeUp gives it.
export function houseOf({ wings, front, door, seed = 1 }, { x = 1, y = 1, times = 6, turn = 0, doors: more = [], windows: every = 3, floor = 'boards', walls = 'timber', width = walls === 'stone' ? 0.5 : 0.3 } = {}) {
  const floors = [floor].flat(); for (const one of floors) known(FLOORS, one, 'floor'); known(WALLS, walls, 'wall')
  const [[ax, ay], [bx, by]] = front, lies = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI, spin = Math.round(lies / 90) * 90 - lies + Math.round(turn / 90) * 90

  // ---- Its wings on the grid ----
  // The corner of the first of them is on a corner of a cell, and the rest go to the nearest.
  const rough = closeUp(door, { times, turn: spin }), sides = wings.map((wing) => { const flat = rough(wing), n = flat.length === 4 ? 2 : 1, [us, vs] = [0, 1].map((k) => flat.map((p) => p[k]).sort((p, q) => p - q)); return [mean(us.slice(0, n)), mean(vs.slice(0, n)), mean(us.slice(-n)), mean(vs.slice(-n))] })
  const [u0, v0] = sides[0], whole = sides.map(([l, t, r, b]) => { const left = Math.round(l - u0), top = Math.round(t - v0); return [left, top, Math.max(left + 2, Math.round(r - u0)), Math.max(top + 2, Math.round(b - v0))] })
  const { rooms, owner } = roomsOn(wings, whole), at = (i, j) => owner.get(`${i},${j}`)
  const [left, top, right, bottom] = bounds([...owner.keys()].map((key) => key.split(',').map(Number))), [dx, dy] = [x - left, y - top], up = closeUp(door, { times, turn: spin, to: [dx - u0, dy - v0] })

  // ---- Its walls ----
  // Every side of a cell with another room over it, or none, by the line it is on.
  const edges = new Map()
  for (const [key, room] of owner) { const [i, j] = key.split(',').map(Number); for (const [o, a, b, di, dj] of SIDES) { const beyond = at(i + di, j + dj); if (beyond === room || beyond < room) continue; const [across, along] = o === 'v' ? [i + dx + a, j + dy] : [j + dy + b, i + dx]; edges.set(`${o}:${across}:${along}`, { o, across, along, rooms: [room, beyond], out: di + dj }) } }
  const spot = ({ o, across, along }, t = 0.5) => (o === 'v' ? [across, along + t] : [along + t, across]), off = (edge, [u, v]) => { const [p, q] = spot(edge); return Math.hypot(p - u, q - v) }
  // Each wall of a room, from one corner to the next.
  const runs = inRuns(edges.values(), (a, b) => a.out === b.out && `${a.rooms}` === `${b.rooms}`)
  const doors = [], hang = (edge) => { if (!edge || edge.use) return; edge.use = 'door'; const [u, v] = spot(edge), way = edge.o === 'v' ? 90 : 0; doors.push({ kind: 'door', x: u, y: v, w: 1, d: width, r: 0.5, turn: way, joins: edge.rooms.filter((room) => room !== undefined), outline: box(u, v, 1, width, way), seed: seedAt(u, v, seed) }) }
  const nearest = (all, place) => all.reduce((best, edge) => (!best || off(edge, place) < off(best, place) - 1e-9 ? edge : best), undefined)
  // The way in is on the side that is its front, straight ahead of its door in the town: at
  // the back of a forecourt, if there is one.
  const lying = Math.round((lies + spin) / 90) % 2 ? 'v' : 'h', outer = runs.filter(([{ rooms: [, beyond] }]) => beyond === undefined), entry = up(door), facing = outer.flat().filter(({ o }) => o === lying), ahead = facing.filter((edge) => Math.abs(spot(edge)[lying === 'v' ? 1 : 0] - entry[lying === 'v' ? 1 : 0]) <= 0.5 + 1e-9)
  hang(nearest(ahead.length ? ahead : facing, entry))
  for (const [i] of rooms.entries()) for (let j = i + 1; j < rooms.length; j++) { const shared = runs.filter(([{ rooms: pair }]) => pair[0] === i && pair[1] === j).sort((a, b) => b.length - a.length)[0]; if (shared) hang(shared[Math.floor(shared.length / 2)]) }
  for (const place of more) hang(nearest([...edges.values()].filter(({ use }) => !use), place))
  const windows = []
  if (every) for (const run of outer) if (run[0].o === lying) for (let i = 0, n = Math.round(run.length / every); i < n; i++) {
    // Beside the door, where that is in its place.
    const wanted = Math.floor(((i + 0.5) * run.length) / n), edge = [0, 1, -1].map((k) => run[wanted + k]).find((one) => one && !one.use)
    if (edge) { edge.use = 'window'; windows.push({ kind: 'panes', line: [spot(edge, 0.08), spot(edge, 0.92)], width: width * 0.6, seed: seedAt(...spot(edge), seed) }) }
  }
  // What is left between doors and windows.
  const lines = chained(inRuns([...edges.values()].filter(({ use }) => !use)).map((run) => [spot(run[0], 0), spot(run.at(-1), 1)]))

  const placed = rooms.map(({ of, rects: own }) => { const rects = own.map(([l, t, r, b]) => [l + dx, t + dy, r - l, b - t]), areas = rects.map(([l, t, w, h]) => box(l + w / 2, t + h / 2, w, h)); return { of, rects, areas, at: centre(areas[0]) } })
  const ground = placed.flatMap(({ of, rects, areas }) => areas.map((area, i) => { const [l, t, w, h] = rects[i], laid = floors[of[i] % floors.length]; return { ...(laid === 'boards' ? { kind: 'boards', turn: w >= h ? 0 : 90 } : { kind: 'paving', laid }), area, seed: seedAt(l, t, seed) } }))
  return { x, y, cols: right - left + 1, rows: bottom - top + 1, turn: spin, rooms: placed, door: doors[0], doors, windows, up, things: [...ground, { kind: 'wall', of: walls, lines, width, seed }, ...windows, ...doors] }
}

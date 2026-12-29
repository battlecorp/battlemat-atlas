// The walls on the mat: what line of sight, and a player's token, stops at.
//
// They follow the wall line the map draws, a hair outside its ink, so that a
// token in a room sees the room's wall and nothing behind it. Round rooms and
// caves get walls on their own curves, not on the squares they cover. And all
// of it is in short pieces, two squares long at most on a straight wall, so
// that the DM can knock a hole in a wall by erasing a piece of it.
//
// Three things stay on the grid lines, which is where the map draws them: a
// wall with floor on both sides, a door (one piece each, to erase when it
// opens), and the jambs they end at, which a token a square wide must pass.
//
//   const pieces = wallPieces(plan, outlines(plan))
import { CELL, WALL, pt } from './pen.mjs'

// How far outside the drawn line a wall stands, in cells: the ink (all of it
// lies outside the line round a floor, half of it round the chasm), the waver
// of the pen, and a hair more.
const OUT = { square: (WALL + 2) / CELL, round: (WALL + 2.5) / CELL, cave: (WALL + 2.5) / CELL, chasm: (WALL / 2 + 2.75) / CELL }
// No wall comes nearer than this to the way from the middle of one square to
// the middle of the next, so that a token a square wide gets by: but in a
// round room, whose wall cuts its outer squares short.
const CLEAR = 0.54
// Along a curve, points are dropped while the wall strays no further than
// this from where it was, and no piece grows longer than that.
const STRAY = 0.02, LONGEST = 0.75
// A straight wall is cut into pieces this many squares long. Longer ones
// would leave the drawn line, which wanders as the sheet does.
const STRAIGHT = 2

const edgeKey = (e) => `${e.x1},${e.y1},${e.x2},${e.y2}`
// The drawn points of every edge of every loop of these shapes: those of the
// corner it starts at, and those along it.
function drawnEdges(shapes, tagAt) {
  const edges = new Map()
  for (const { loop, points } of shapes) {
    const n = loop.length
    const corners = Array.from({ length: n }, () => []), along = Array.from({ length: n }, () => [])
    for (const p of points) (Number.isInteger(p[tagAt]) ? corners[p[tagAt]] : along[Math.floor(p[tagAt])]).push(p)
    loop.forEach((e, i) => edges.set(edgeKey(e), { loop, i, start: corners[i], along: along[i], end: corners[(i + 1) % n] }))
  }
  return edges
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1]
const same = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-9

// ---- The line a loop of wall is drawn with --------------------------------
// One loop of the edge between open ground and rock, as the points its wall
// line is drawn through, with the rock on the left hand. Each point says how
// far out the wall stands on the way to the next (out), which corner of the
// grid it is the wall's corner at, if any (corner), whether it may be dropped
// (curve) and whether it is the wall of a round room (round). floorEdges and
// chasmEdges are the drawn points of the plan's outlines (drawnEdges).
function drawnLine(loop, { regionAt, floorEdges, chasmEdges }) {
  const n = loop.length
  const edges = loop.map((e) => {
    const region = regionAt(e.cx, e.cy), dir = [e.x2 - e.x1, e.y2 - e.y1], out = [dir[1], -dir[0]]
    const style = region.kind === 'chasm' ? 'chasm' : region.kind === 'cave' ? 'cave' : region.kind === 'round' ? 'round' : 'square'
    const at = (style === 'chasm' ? chasmEdges : floorEdges).get(edgeKey(e))
    if (!at) throw new Error(`no drawn line for the wall of ${region.id} at ${edgeKey(e)}`)
    const edge = { e, dir, out, style, at }
    if (style === 'chasm') {
      // The chasm's lip is ragged, so its wall keeps outside each point of it
      // and outside its neighbours too, where those are pushed along the lip
      // as well as across it: how far out that is, at the start of the edge,
      // at its middle and at its end.
      const rise = (p, x, y) => (p[0] - x) * out[0] + (p[1] - y) * out[1]
      const [first, middle, last] = [at.start[0], at.along[0], at.end[0]]
      const a = rise(first, e.x1, e.y1), b = rise(middle, (e.x1 + e.x2) / 2, (e.y1 + e.y2) / 2), c = rise(last, e.x2, e.y2)
      const loose = (p, r) => (p[2] ? -Infinity : r)
      edge.rise = { start: Math.max(a, loose(middle, b)), middle: Math.max(b, loose(first, a), loose(last, c)), end: Math.max(c, loose(middle, b)) }
    }
    return edge
  })
  const line = []
  const add = (x, y, out, more) => line.push({ x, y, out, ...more })
  for (let j = 0; j < n; j++) {
    const before = edges[(j + n - 1) % n], after = edges[j], { x1: x, y1: y } = after.e
    const corner = `${x},${y}`, turns = dot(before.dir, after.dir) === 0
    if (before.style !== 'chasm' && after.style !== 'chasm') {
      if (before.at.loop === after.at.loop && before.at.end === after.at.start) {
        const round = before.style === 'round' && after.style === 'round'
        const straight = !turns && before.style === 'square' && after.style === 'square'
        for (const p of after.at.start) add(p[0], p[1], OUT[after.style], { corner, round, straight, curve: !(Number.isInteger(p[0]) && Number.isInteger(p[1])) })
      } else {
        // Two walls that meet at a corner of the chasm.
        const a = before.at.end[0], b = after.at.start.at(-1)
        add(a[0], a[1], OUT[after.style], { corner })
        add(b[0], b[1], OUT[after.style], { corner })
      }
    } else if (before.style === 'chasm' && after.style === 'chasm') {
      if (turns) add(x + before.out[0] * before.rise.end + after.out[0] * after.rise.start, y + before.out[1] * before.rise.end + after.out[1] * after.rise.start, OUT.chasm, { corner, curve: true })
      else { const rise = Math.max(before.rise.end, after.rise.start); add(x + after.out[0] * rise, y + after.out[1] * rise, OUT.chasm, { corner, curve: true }) }
    } else {
      // Where a floor's wall runs into the chasm's: the floor's wall ends
      // where the chasm's begins.
      const floor = before.style === 'chasm' ? after : before, chasm = before.style === 'chasm' ? before : after
      const p = floor === before ? floor.at.end[0] : floor.at.start.at(-1), rise = chasm === before ? chasm.rise.end : chasm.rise.start
      if (turns) add(p[0] + chasm.out[0] * rise, p[1] + chasm.out[1] * rise, OUT[after.style], { corner })
      else if (floor === before) { add(p[0], p[1], OUT.chasm, { corner }); add(x + chasm.out[0] * rise, y + chasm.out[1] * rise, OUT.chasm, { corner }) }
      else { add(x + chasm.out[0] * rise, y + chasm.out[1] * rise, OUT.chasm, { corner }); add(p[0], p[1], OUT[after.style], { corner }) }
    }
    if (after.style === 'chasm') add((x + after.e.x2) / 2 + after.out[0] * after.rise.middle, (y + after.e.y2) / 2 + after.out[1] * after.rise.middle, OUT.chasm, { curve: true })
    else for (const p of after.at.along) add(p[0], p[1], OUT[after.style], { curve: true, round: after.style === 'round' })
  }
  return line.filter((p, k) => !same(p, line[(k + 1) % line.length]))
}

// ---- The wall, outside that line ------------------------------------------
// The line moved out into the rock: each stretch by its own distance, meeting
// the next where the two cross.
function moveOut(line, isOpen) {
  const n = line.length
  const normal = line.map((p, k) => { const q = line[(k + 1) % n], dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy); return [dy / len, -dx / len] })
  const wall = line.map((p, k) => {
    const a = normal[(k + n - 1) % n], b = normal[k], da = line[(k + n - 1) % n].out, db = p.out
    const c = dot(a, b), det = 1 - c * c
    let ox, oy
    if (det < 1e-6) { const d = c > 0 ? Math.max(da, db) : da; ox = a[0] * d; oy = a[1] * d } else {
      const s = (da - db * c) / det, t = (db - da * c) / det
      ox = a[0] * s + b[0] * t; oy = a[1] * s + b[1] * t
    }
    // A spike at a sharp turn is cut short.
    const reach = Math.hypot(ox, oy), most = 2.5 * Math.max(da, db)
    if (reach > most) { ox *= most / reach; oy *= most / reach }
    return { ...p, x: p.x + ox, y: p.y + oy }
  })
  // Inside a tight bend the wall would double back on itself: where a piece
  // has turned round, its ends are drawn together.
  for (let pass = 0; pass < 12; pass++) {
    let turned = false
    for (let k = 0; k < n; k++) {
      const p = line[k], q = line[(k + 1) % n], a = wall[k], b = wall[(k + 1) % n]
      if ((q.x - p.x) * (b.x - a.x) + (q.y - p.y) * (b.y - a.y) < -1e-12) {
        const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2
        a.x = b.x = x; a.y = b.y = y; turned = true
      }
    }
    if (!turned) break
  }
  // And it keeps clear of the way a token takes from the middle of one square
  // to the middle of the next.
  const clearOf = (p, ax, ay, bx, by) => {
    const t = Math.max(0, Math.min(1, (p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)))
    const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, d = Math.hypot(p.x - x, p.y - y)
    if (d < CLEAR) { p.x = x + ((p.x - x) / d) * CLEAR; p.y = y + ((p.y - y) / d) * CLEAR }
  }
  for (const p of wall) {
    if (p.round) continue
    for (let pass = 0; pass < 4; pass++) {
      for (let j = Math.floor(p.y) - 1; j <= Math.floor(p.y) + 1; j++) for (let i = Math.floor(p.x) - 1; i <= Math.floor(p.x) + 1; i++) {
        if (!isOpen(i, j)) continue
        clearOf(p, i + 0.5, j + 0.5, i + 0.5, j + 0.5)
        if (isOpen(i + 1, j)) clearOf(p, i + 0.5, j + 0.5, i + 1.5, j + 0.5)
        if (isOpen(i, j + 1)) clearOf(p, i + 0.5, j + 0.5, i + 0.5, j + 1.5)
      }
    }
  }
  return wall
}

// The points of a wall that are kept: every corner, enough along a straight
// wall to cut it into its pieces, and as few along a curve as follow it.
function thin(wall) {
  const n = wall.length
  const first = Math.max(0, wall.findIndex((p) => !p.curve || p.kept))
  const farFrom = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy)
    return len < 1e-9 ? Math.hypot(p.x - a.x, p.y - a.y) : Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / len
  }
  const kept = [wall[first]]
  for (let k = 0; k < n;) {
    const a = wall[(first + k) % n]
    let step = 1
    while (k + step < n) {
      const skipped = wall[(first + k + step) % n], b = wall[(first + k + step + 1) % n]
      if (!(skipped.curve || skipped.straight) || skipped.kept) break
      let most = STRAIGHT + 0.5
      for (let s = 1; s <= step; s++) if (wall[(first + k + s) % n].curve) most = LONGEST
      if (Math.hypot(b.x - a.x, b.y - a.y) > most) break
      let strays = false
      for (let s = 1; s <= step; s++) if (farFrom(wall[(first + k + s) % n], a, b) > STRAY) { strays = true; break }
      if (strays) break
      step++
    }
    k += step
    if (k < n) kept.push(wall[(first + k) % n])
  }
  return kept
}

// ---- All of them ----------------------------------------------------------
const round3 = (v) => Math.round(v * 1000) / 1000
// A point of a wall in the rock, pulled about as the sheet is.
const onSheet = (p, cols, rows) => { const [x, y] = pt(p.x, p.y); return [Math.min(cols, Math.max(0, round3(x / CELL))), Math.min(rows, Math.max(0, round3(y / CELL)))] }

// Every piece of wall: { id, kind, start, end }, and its door if it is one.
// kind is 'wall' (against rock), 'thin' (between two floors), 'jamb' (the
// join at the end of a door or a thin wall) or a door's own kind. shapes are
// the plan's outlines (shapes.mjs).
export function wallPieces(plan, shapes) {
  const { cols, rows, regionAt, isOpen, outline, walls: runs, doors } = plan
  const drawn = { regionAt, floorEdges: drawnEdges(shapes.floor, 2), chasmEdges: drawnEdges(shapes.chasm, 3) }
  const pieces = []
  const piece = (kind, a, b, more) => {
    if (a[0] === b[0] && a[1] === b[1]) return
    // Give each segment a consistent direction, left to right or top to bottom.
    const [start, end] = a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? [a, b] : [b, a]
    pieces.push({ kind, start: { x: start[0], y: start[1] }, end: { x: end[0], y: end[1] }, ...more })
  }

  // Walls with floor on both sides, and doors: on the grid.
  const ends = new Set()
  const span = ({ o, x, y, len }) => (o === 'v' ? [[x, y], [x, y + len]] : [[x, y], [x + len, y]])
  const partitions = []
  for (const run of runs) {
    if (!run.thin) continue
    for (let i = 0; i < run.len; i++) partitions.push(['thin', ...span({ ...run, x: run.x + (run.o === 'h' ? i : 0), y: run.y + (run.o === 'v' ? i : 0), len: 1 })])
  }
  for (const door of doors) partitions.push([door.kind, ...span(door), { door }])
  for (const [, a, b] of partitions) { ends.add(`${a[0]},${a[1]}`); ends.add(`${b[0]},${b[1]}`) }

  // Walls against rock: outside the line they are drawn with.
  const jambs = []
  for (const loop of outline(isOpen)) {
    const wall = moveOut(drawnLine(loop, drawn), isOpen)
    // Where a door or a wall on the grid ends at this wall, the two are
    // joined, or there would be a way to see round the end.
    const corners = new Map()
    for (const p of wall) if (p.corner && ends.has(p.corner)) (corners.get(p.corner) ?? corners.set(p.corner, []).get(p.corner)).push(p)
    for (const [corner, points] of corners) {
      const [x, y] = corner.split(',').map(Number)
      const nearest = points.reduce((a, b) => (Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b))
      nearest.kept = true
      jambs.push([[x, y], nearest])
    }
    const kept = thin(wall).map((p) => onSheet(p, cols, rows))
    kept.forEach((a, k) => piece('wall', a, kept[(k + 1) % kept.length]))
  }
  for (const [kind, a, b, more] of partitions) piece(kind, a, b, more)
  for (const [a, p] of jambs) piece('jamb', a, onSheet(p, cols, rows))

  const count = {}
  for (const p of pieces) p.id = `${p.kind}-${(count[p.kind] = (count[p.kind] ?? 0) + 1)}`
  return pieces
}

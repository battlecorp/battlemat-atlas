// A dungeon from the pieces that one draws: rooms, corridors, caves and the doors between
// them, in whole cells. Pieces may lie over each other, as they do while one is moved
// about. Rooms that overlap are one room, and otherwise each cell goes to whatever comes
// first in this order, so that a corridor can be drawn right into the rooms it joins.
const ORDER = ['bridge', 'chasm', 'room', 'round', 'cave', 'corridor']
const loose = new Set(['corridor', 'cave', 'bridge'])
const numbered = new Set(['room', 'round', 'cave'])

const overlap = ([a, b, c, d], [x, y, w, h]) => a < x + w && x < a + c && b < y + h && y < b + d
const key = (o, x, y) => o + ':' + x + ':' + y
// The cells on both sides of an edge of the grid.
const sides = (o, x, y) => o === 'v' ? [[x - 1, y], [x, y]] : [[x, y - 1], [x, y]]
const edges = ({ o, x, y, len }) => Array.from({ length: len }, (_, i) => o === 'v' ? [x, y + i] : [x + i, y])

function cellsOf({ plan, cells: [x, y, w, h] }) {
  const found = [], oval = plan === 'round' || plan === 'cave', rx = w / 2, ry = h / 2
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    if (!oval || ((i + 0.5 - x - rx) / rx) ** 2 + ((j + 0.5 - y - ry) / ry) ** 2 <= 1) found.push([i, j])
  }
  return found
}

// The regions that some pieces make, each { kind, pieces, cells }, and whose each cell is.
// A cell on the edge of the sheet belongs to nobody.
export function regionsOf(placed, cols, rows) {
  const owner = new Int16Array(cols * rows).fill(-1), regions = []
  const at = (x, y) => x < 0 || y < 0 || x >= cols || y >= rows ? -1 : owner[y * cols + x]
  for (const kind of ORDER) {
    const groups = []
    for (const [index, piece] of placed.entries()) {
      if (piece.plan !== kind) continue
      const joined = kind === 'room' ? groups.filter(group => group.some(other => overlap(placed[other].cells, piece.cells))) : []
      for (const group of joined) groups.splice(groups.indexOf(group), 1)
      groups.push([...joined.flat(), index].sort((a, b) => a - b))
    }
    for (const pieces of groups) {
      const region = { kind, pieces, cells: [] }, id = regions.length
      for (const index of pieces) for (const [x, y] of cellsOf(placed[index])) {
        if (x < 1 || y < 1 || x >= cols - 1 || y >= rows - 1 || at(x, y) !== -1) continue
        owner[y * cols + x] = id
        region.cells.push([x, y])
      }
      if (region.cells.length) regions.push(region)
    }
  }
  return { cols, rows, regions, at }
}
// Whether a door can stand on an edge: there are two different floors on either side.
function joins({ regions, at }, o, x, y) {
  const [a, b] = sides(o, x, y).map(cell => at(...cell))
  return a !== -1 && b !== -1 && a !== b && regions[a].kind !== 'chasm' && regions[b].kind !== 'chasm'
}

// Where a door of some width would go, nearest to a place: { o, x, y, len }, or nothing.
export function doorway(map, [px, py], len = 1, reach = 0.75) {
  let best, near = reach
  for (const o of ['v', 'h']) for (const d of [0, -1, 1]) {
    const [x, y] = o === 'v' ? [Math.round(px) + d, Math.floor(py)] : [Math.floor(px), Math.round(py) + d]
    const off = o === 'v' ? Math.abs(px - x) : Math.abs(py - y)
    if (off >= near || !joins(map, o, x, y)) continue
    near = off
    best = { o, x, y, len: 1 }
  }
  if (!best) return
  const { o } = best, step = o === 'v' ? [0, 1] : [1, 0], ways = [[-1, (o === 'v' ? py : px) % 1 < 0.5 ? 0 : 1], [1, 2]]
  // It widens to both sides as far as the wall goes.
  for (let i = 0; i < 8 && best.len < len; i++) {
    const back = (i + ways[0][1]) % 2 === 0, [x, y] = back ? [best.x - step[0], best.y - step[1]] : [best.x + step[0] * best.len, best.y + step[1] * best.len]
    if (!joins(map, o, x, y)) continue
    if (back) Object.assign(best, { x, y })
    best.len++
  }
  return best
}

// Doors for the ends of corridors that have just met a room: those of the piece itself, or
// of every corridor that runs into it. Where the wall is a curve, the way in is left open.
export function openings(placed, index, cols, rows) {
  const map = regionsOf(placed, cols, rows), mine = map.regions.findIndex(({ pieces }) => pieces.includes(index)), found = []
  if (mine === -1) return []
  const taken = new Set(placed.filter(one => one.link).flatMap(({ link }) => edges(link).map(([x, y]) => key(link.o, x, y))))
  const first = map.regions[mine].kind === 'corridor'
  for (const [id, region] of map.regions.entries()) {
    if (region.kind !== 'corridor' || (first && id !== mine)) continue
    const [, , w, h] = placed[region.pieces[0]].cells, ends = [w >= h && 'v', h >= w && 'h'].filter(Boolean)
    // Every edge it shares with a room, by the room and the way that the edge lies.
    const shared = new Map()
    for (const [x, y] of region.cells) for (const [o, ex, ey] of [['v', x, y], ['v', x + 1, y], ['h', x, y], ['h', x, y + 1]]) {
      const other = sides(o, ex, ey).map(cell => map.at(...cell)).find(one => one !== id)
      if (other === undefined || other === -1 || !['room', 'round'].includes(map.regions[other].kind) || (!first && other !== mine)) continue
      const list = shared.get(other) ?? shared.set(other, { v: [], h: [] }).get(other)
      list[o].push([ex, ey])
    }
    for (const [other, list] of shared) {
      const runs = o => {
        const all = []
        for (const [x, y] of list[o].sort((a, b) => o === 'v' ? a[0] - b[0] || a[1] - b[1] : a[1] - b[1] || a[0] - b[0])) {
          const run = all.at(-1)
          if (run && (o === 'v' ? run.x === x && run.y + run.len === y : run.y === y && run.x + run.len === x)) run.len++
          else all.push({ o, x, y, len: 1 })
        }
        return all
      }
      const mouths = ends.flatMap(runs), uneven = map.regions[other].kind === 'round' && mouths.length > ends.length
      for (const link of uneven ? [...runs('v'), ...runs('h')] : mouths) {
        if (edges(link).some(([x, y]) => taken.has(key(link.o, x, y)))) continue
        const door = uneven || link.len > 3 ? 'arch' : 'door'
        found.push({ tool: door, plan: 'link', door, link })
      }
    }
  }
  return found
}
// Without the doors that no longer lead from one place to another.
export function tidy(placed, cols, rows) {
  if (!placed.some(one => one.link)) return placed
  const map = regionsOf(placed, cols, rows)
  return placed.filter(({ link }) => !link || edges(link).some(([x, y]) => joins(map, link.o, x, y)))
}

// A room that is moved takes along what stands in it, its stairs and its doors.
export function shift(placed, index, dx, dy, move) {
  const { cells: [x, y, w, h], plan } = placed[index], whole = ['room', 'round', 'cave'].includes(plan)
  const held = (u, v) => u >= x && v >= y && u <= x + w && v <= y + h
  return placed.map((one, i) => {
    if (i === index) return move(one, dx, dy)
    if (!whole) return one
    if (one.link) { const { o, x: u, y: v, len } = one.link; return held(u, v) && held(o === 'v' ? u : u + len, o === 'v' ? v + len : v) ? move(one, dx, dy) : one }
    if (one.plan) return one.plan === 'stairs' && held(one.cells[0], one.cells[1]) && held(one.cells[0] + one.cells[2], one.cells[1] + one.cells[3]) ? move(one, dx, dy) : one
    if (one.points) return one.points.every(p => held(...p)) ? move(one, dx, dy) : one
    return held(one.x, one.y) ? move(one, dx, dy) : one
  })
}

// Cells as the blocks that they make, which is how a floor plan is told of a shape.
function strips(cells) {
  const found = []
  for (const [x, y] of [...cells].sort((a, b) => a[1] - b[1] || a[0] - b[0])) {
    const last = found.at(-1)
    if (last && last[1] === y && last[0] + last[2] === x) last[2]++
    else found.push([x, y, 1, 1])
  }
  const blocks = []
  for (const [x, y, w] of found) {
    const over = blocks.find(one => one[0] === x && one[2] === w && one[1] + one[3] === y)
    if (over) over[3]++
    else blocks.push([x, y, w, 1])
  }
  return blocks
}
const neat = n => Math.round(n * 100) / 100
// The finished plan, by way of the library's own `floorPlan`, with a place for each
// number and the names that are to be written in the rooms.
export function planOf(floorPlan, placed, cols, rows) {
  const map = regionsOf(placed, cols, rows), draft = floorPlan(cols, rows), labels = {}, names = []
  const order = map.regions.filter(({ kind }) => numbered.has(kind)).sort((a, b) => a.pieces[0] - b.pieces[0])
  for (const [id, region] of map.regions.entries()) {
    const { kind, pieces, cells } = region, [x, y, w, h] = placed[pieces[0]].cells
    const number = order.indexOf(region) + 1 || undefined, more = { kind }, stairs = placed.filter(one => one.plan === 'stairs' && map.at(one.cells[0] + (one.cells[2] >> 1), one.cells[1] + (one.cells[3] >> 1)) === id).map(one => [...one.cells, one.way])
    if (kind === 'round') more.circle = [x + w / 2, y + h / 2, w / 2]
    if (stairs.length) more.stairs = stairs
    draft.room('region-' + id, number, '', '', kind === 'bridge' && cells.length === w * h ? [[x, y, w, h]] : strips(cells), more)
    const [cx, cy] = cells.reduce(([a, b], [u, v]) => [a + (u + 0.5) / cells.length, b + (v + 0.5) / cells.length], [0, 0])
    if (kind === 'cave') labels['region-' + id] = [neat(cx), neat(cy - Math.min(1, h / 4))]
    const named = pieces.map(index => placed[index].name).find(Boolean)
    if (named) names.push({ words: named, x: neat(kind === 'room' ? x + w / 2 : cx), y: neat((kind === 'room' ? y + h / 2 : cy) + 0.2), size: neat(Math.max(0.34, Math.min(0.66, w / named.length / 0.42))) })
  }
  const taken = new Set()
  function link(kind, { o, x, y, len }) {
    let run = 0
    for (let i = 0; i <= len; i++) {
      const [u, v] = o === 'v' ? [x, y + i] : [x + i, y], free = i < len && joins(map, o, u, v) && !taken.has(key(o, u, v))
      if (free) { taken.add(key(o, u, v)); run++ }
      else if (run) { draft.link(kind, o, o === 'v' ? x : x + i - run, o === 'v' ? y + i - run : y, run); run = 0 }
    }
  }
  for (const one of placed) if (one.link) link(one.door, one.link)
  // A bridge is open at both ends.
  for (const { kind, pieces } of map.regions) {
    if (kind !== 'bridge') continue
    const [x, y, w, h] = placed[pieces[0]].cells
    for (const end of [x, x + w]) for (let j = y; j < y + h; j++) if (joins(map, 'v', end, j) && !sides('v', end, j).every(cell => loose.has(map.regions[map.at(...cell)].kind))) link('arch', { o: 'v', x: end, y: j, len: 1 })
  }
  return { plan: draft.finish(), labels, names }
}
// The gap in the rock at the top of a sheet for what it is headed with.
export const gapFor = (heading, cols) => [{ x: neat(cols / 2 - heading.length * 0.32 - 0.6), y: 0, w: neat(heading.length * 0.64 + 1.2), h: 2.4 }]

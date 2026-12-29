// A floor plan on a grid of cells, for a map drawn in pen and ink:
//
//   const draft = floorPlan(120, 88)
//   draft.room('hall', 1, 'The Hall', 'A', [[23, 7, 13, 9]])
//   draft.corridor('passage', [[21, 13, 2, 2]])
//   draft.door('v', 23, 13, 2)
//   const plan = draft.finish()
//
// Everything is in grid cells. A region is a set of cells: a room, a round
// room, a corridor, a cave, a bridge or a chasm. Rooms are walled off from
// whatever they touch unless a link (a door, an arch, a gate or a secret
// door) says otherwise; corridors, caves and bridges run into each other
// freely, and nothing is walled off from a chasm, which is open air.
//
// From the regions and links come the walls that line of sight is worked out
// from (plan.walls, which walls.mjs moves onto the drawn line) and the
// outlines the map is drawn from (plan.outline, which shapes.mjs draws).

export const rectCells = ([x, y, w, h]) => {
  const cells = []
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) cells.push([i, j])
  return cells
}
export const ellipseCells = ([cx, cy, rx, ry]) => {
  const cells = []
  for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) {
    for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
      if (((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1) cells.push([i, j])
    }
  }
  return cells
}

// A plan to draw regions and links on, and then finish. A region that the
// map numbers has a num; a zone is whatever the adventure groups rooms by.
// `more` is anything else to keep on the region: stairs and chute are drawn
// (see sheet.mjs), each a list of rectangles, a stair's with the way down.
export function floorPlan(cols, rows) {
  const regions = [], links = []
  const owner = new Int16Array(cols * rows).fill(-1)
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? -1 : owner[y * cols + x])
  let finished = false
  const open = () => { if (finished) throw new Error('the plan is finished: nothing more can be drawn on it') }

  function claim(region, cells) {
    open()
    const index = regions.length
    for (const [x, y] of cells) {
      if (x < 1 || y < 1 || x >= cols - 1 || y >= rows - 1) throw new Error(`${region.id}: cell ${x},${y} is off the mat`)
      const held = at(x, y)
      if (held === index) continue
      if (held !== -1) {
        // Caves may run into each other; anything else overlapping is a mistake.
        if (region.kind === 'cave' && regions[held].kind === 'cave') continue
        throw new Error(`${region.id}: cell ${x},${y} already belongs to ${regions[held].id}`)
      }
      owner[y * cols + x] = index
      region.cells.push([x, y])
    }
    regions.push(region)
    return region
  }

  // A numbered room of one or more rectangles, each [x, y, width, height].
  const room = (id, num, name, zone, rects, more = {}) =>
    claim({ id, kind: 'room', num, name, zone, rects, cells: [], ...more }, rects.flatMap(rectCells))
  // A round room: a circle about a grid corner.
  const round = (id, num, name, zone, cx, cy, r, more = {}) =>
    claim({ id, kind: 'round', num, name, zone, circle: [cx, cy, r], rects: [[cx - r, cy - r, 2 * r, 2 * r]], cells: [], ...more }, ellipseCells([cx, cy, r, r]))
  const corridor = (id, rects, more = {}) => claim({ id, kind: 'corridor', rects, cells: [], ...more }, rects.flatMap(rectCells))
  // A cave: ellipses ({e: [cx, cy, rx, ry]}) and rough tunnels (rectangles).
  const cave = (id, num, name, zone, shapes, more = {}) =>
    claim({ id, kind: 'cave', num, name, zone, shapes, cells: [], ...more }, shapes.flatMap((s) => (s.e ? ellipseCells(s.e) : rectCells(s))))
  // A bridge over a chasm: one rectangle, running east and west. Draw it
  // before the chasm it crosses.
  const bridge = (id, num, name, zone, rect, more = {}) =>
    claim({ id, kind: 'bridge', num, name, zone, rects: [rect], cells: [], ...more }, rectCells(rect))
  // A chasm: for each row, its first and last column ({ 34: [57, 62], ... }),
  // less the cells of any bridge over it.
  const chasm = (id, name, zone, spans, more = {}) =>
    claim({ id, kind: 'chasm', name, zone, cells: [], ...more }, Object.entries(spans).flatMap(([y, [first, last]]) => {
      const cells = []
      for (let x = first; x <= last; x++) if (regions[at(x, +y)]?.kind !== 'bridge') cells.push([x, +y])
      return cells
    }))

  // A link opens (or makes a door of) cell edges. o: 'v' is the vertical grid
  // line x, between cells (x-1, y+i) and (x, y+i); o: 'h' the horizontal line
  // y, between (x+i, y-1) and (x+i, y). len is how many cells it spans.
  const link = (kind, o, x, y, len = 1, more = {}) => { open(); links.push({ kind, o, x, y, len, ...more }) }
  const door = (o, x, y, len = 1, more) => link('door', o, x, y, len, more)
  const arch = (o, x, y, len = 1, more) => link('arch', o, x, y, len, more)
  const gate = (o, x, y, len = 1, more) => link('gate', o, x, y, len, more)
  const secret = (o, x, y, len = 1, more) => link('secret', o, x, y, len, more)
  // The great door of a vault: a slab with seals let into it.
  const vault = (o, x, y, len = 1, more) => link('vault', o, x, y, len, more)

  // ---- What follows from the plan -----------------------------------------
  function finish() {
    open()
    finished = true
    const regionAt = (x, y) => { const i = at(x, y); return i === -1 ? null : regions[i] }
    const byId = Object.fromEntries(regions.map((r) => [r.id, r]))
    const isOpen = (x, y) => at(x, y) !== -1
    const isFloor = (x, y) => { const r = regionAt(x, y); return Boolean(r) && r.kind !== 'chasm' }
    const isChasm = (x, y) => regionAt(x, y)?.kind === 'chasm'

    const linkAt = new Map()
    for (const l of links) {
      if (!['v', 'h'].includes(l.o) || ![l.x, l.y, l.len].every(Number.isInteger) || l.len < 1) {
        throw new Error(`invalid ${l.kind} at ${l.o}:${l.x}:${l.y} with length ${l.len}`)
      }
      for (let i = 0; i < l.len; i++) {
        const key = l.o === 'v' ? `v:${l.x}:${l.y + i}` : `h:${l.x + i}:${l.y}`
        if (linkAt.has(key)) throw new Error(`${l.kind} overlaps ${linkAt.get(key).kind} at ${key}`)
        linkAt.set(key, l)
      }
    }
    const loose = new Set(['corridor', 'cave', 'bridge'])
    // What stands on the edge between two cells: nothing, a wall, or a link.
    function edgeBetween(ax, ay, bx, by, key) {
      const a = regionAt(ax, ay), b = regionAt(bx, by)
      if (!a && !b) return null
      if (!a || !b) return 'wall'
      if (a === b) return null
      if (a.kind === 'chasm' || b.kind === 'chasm') return null
      const l = linkAt.get(key)
      if (l) return l.kind === 'arch' ? null : l
      if (loose.has(a.kind) && loose.has(b.kind)) return null
      return 'wall'
    }
    for (const [key, l] of linkAt) {
      const [o, x, y] = key.split(':').map((v, i) => (i ? +v : v))
      const [a, b] = o === 'v' ? [regionAt(x - 1, y), regionAt(x, y)] : [regionAt(x, y - 1), regionAt(x, y)]
      if (!a || !b || a === b) throw new Error(`a ${l.kind} at ${key} joins nothing: ${a?.id} | ${b?.id}`)
    }

    // The walls, as runs along grid lines: { o, x, y, len, thin }. `thin`
    // marks a wall with floor on both sides. A door, gate or secret door is
    // no wall but a link of its own (doors), so that the DM opens it by
    // erasing just that.
    const walls = []
    const run = (o, line, cells) => {
      cells.sort((p, q) => p.at - q.at)
      let start = null, prev = null, thin = null
      const flush = () => { if (start !== null) walls.push(o === 'v' ? { o, x: line, y: start, len: prev - start + 1, thin } : { o, x: start, y: line, len: prev - start + 1, thin }) }
      for (const c of cells) {
        if (start !== null && c.at === prev + 1 && c.thin === thin) { prev = c.at; continue }
        flush(); start = prev = c.at; thin = c.thin
      }
      flush()
    }
    for (let x = 0; x <= cols; x++) {
      const cells = []
      for (let y = 0; y < rows; y++) {
        const e = edgeBetween(x - 1, y, x, y, `v:${x}:${y}`)
        if (e === 'wall') cells.push({ at: y, thin: isOpen(x - 1, y) && isOpen(x, y) })
      }
      if (cells.length) run('v', x, cells)
    }
    for (let y = 0; y <= rows; y++) {
      const cells = []
      for (let x = 0; x < cols; x++) {
        const e = edgeBetween(x, y - 1, x, y, `h:${x}:${y}`)
        if (e === 'wall') cells.push({ at: x, thin: isOpen(x, y - 1) && isOpen(x, y) })
      }
      if (cells.length) run('h', y, cells)
    }
    const doors = links.filter((l) => l.kind !== 'arch')
    const arches = links.filter((l) => l.kind === 'arch')

    // The outline of a set of cells, as closed loops of unit edges with the
    // set on the right hand (clockwise on screen); holes come out the other
    // way round.
    function outline(inside) {
      const out = new Map()
      const push = (x1, y1, x2, y2, cx, cy) => {
        const key = `${x1},${y1}`
        ;(out.get(key) ?? out.set(key, []).get(key)).push({ x1, y1, x2, y2, cx, cy, used: false })
      }
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        if (!inside(x, y)) continue
        if (!inside(x, y - 1)) push(x, y, x + 1, y, x, y)
        if (!inside(x + 1, y)) push(x + 1, y, x + 1, y + 1, x, y)
        if (!inside(x, y + 1)) push(x + 1, y + 1, x, y + 1, x, y)
        if (!inside(x - 1, y)) push(x, y + 1, x, y, x, y)
      }
      const loops = []
      for (const list of out.values()) for (const first of list) {
        if (first.used) continue
        const loop = []
        let edge = first
        while (!edge.used) {
          edge.used = true
          loop.push(edge)
          const next = out.get(`${edge.x2},${edge.y2}`).filter((e) => !e.used)
          if (next.length === 0) break
          // Where two corners touch, turn right, so each stays its own loop.
          const dx = edge.x2 - edge.x1, dy = edge.y2 - edge.y1
          edge = next.find((e) => (e.x2 - e.x1) === -dy && (e.y2 - e.y1) === dx) ?? next[0]
        }
        loops.push(loop)
      }
      return loops
    }

    // Sight crosses open air. Walking requires a floor or bridge, with doors open.
    function unreachable([fromX, fromY]) {
      if (!isFloor(fromX, fromY)) throw new Error(`entry ${fromX},${fromY} is not on the floor`)
      const seen = new Set([`${fromX},${fromY}`]), queue = [[fromX, fromY]]
      while (queue.length) {
        const [x, y] = queue.pop()
        for (const [nx, ny, key] of [[x + 1, y, `v:${x + 1}:${y}`], [x - 1, y, `v:${x}:${y}`], [x, y + 1, `h:${x}:${y + 1}`], [x, y - 1, `h:${x}:${y}`]]) {
          if (!isFloor(nx, ny) || seen.has(`${nx},${ny}`)) continue
          if (edgeBetween(x, y, nx, ny, key) === 'wall') continue
          seen.add(`${nx},${ny}`); queue.push([nx, ny])
        }
      }
      return regions.filter((r) => r.kind !== 'chasm' && r.cells.some(([x, y]) => !seen.has(`${x},${y}`))).map((r) => r.id)
    }

    return {
      cols, rows, regions, links, byId, rooms: regions.filter((r) => r.num),
      regionAt, isOpen, isFloor, isChasm, walls, doors, arches, outline, unreachable,
    }
  }

  return { room, round, corridor, cave, bridge, chasm, link, door, arch, gate, secret, vault, finish }
}

// For checking where an adventure's pieces stand on a plan: place(what, room,
// [x, y], size) adds to `problems` if a square of the piece is not in that
// room (a region's id), or another piece has it already.
// A size is a side length in cells or a key in the supplied size table.
export function standing(plan, sizes = { medium: 1, large: 2, giant: 3, gargantuan: 4 }) {
  const problems = [], taken = new Map()
  function place(what, room, [x, y], size = 1) {
    const cells = typeof size === 'number' ? size : sizes[size]
    if (!Number.isSafeInteger(cells) || cells < 1 || cells > Math.min(plan.cols, plan.rows)) {
      problems.push(`${what}: no such size as ${size}`)
      return
    }
    for (let dx = 0; dx < cells; dx++) for (let dy = 0; dy < cells; dy++) {
      const region = plan.regionAt(x + dx, y + dy)
      if (region?.id !== room) problems.push(`${what}: cell ${x + dx},${y + dy} is ${region ? `in ${region.id}` : 'solid rock'}, not in ${room}`)
      const key = `${x + dx},${y + dy}`
      if (taken.has(key)) problems.push(`${what}: shares cell ${key} with ${taken.get(key)}`)
      taken.set(key, what)
    }
  }
  return { problems, place }
}

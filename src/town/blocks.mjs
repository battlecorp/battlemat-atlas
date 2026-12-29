// The blocks of a town, built up from their streets.
//
//   const oldTown = district([[2, 2], [22, 2], [22, 15], [2, 15]], { density: 0.8, wealth: 'modest', roofs: 'terracotta', streets: 'medieval', seed: 42 })
//
// Streets cut a district into blocks. The sides of a block that are on a street
// are its fronts, and are parted into lots, each as deep as half the block at
// the most. A building goes up on a lot with its front to the street, and what
// is left behind the lots is a court, which an alley leads to.
//
// Chance goes by place. Each front is parted by where it lies, so that to build
// on one block, or to clear a corner of it, leaves the rest of the town as it was.
import { hash } from '../core/random.mjs'
import { mix, inside, course, nearest } from '../core/geometry.mjs'
import { clockwise, round, centre, extent, reach, meets, holds, parted, offEdge, within, misses, groundOf } from '../core/polygon.mjs'
import { blend } from '../core/color.mjs'
import { trace } from '../atlas/geometry.mjs'
import { part, together } from '../atlas/part.mjs'
import { raise, kindOf } from './buildings.mjs'
import { COVERS } from './roofs.mjs'
import { streetsOf } from './layout.mjs'
import { GREEN, garden, tree } from './greens.mjs'
import { PAVED, paving } from './streets.mjs'

const TAU = Math.PI * 2
const apart = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay)
const way = ([ax, ay], [bx, by]) => Math.atan2(by - ay, bx - ax)
const wrapped = (a) => { const t = (a + Math.PI) % TAU; return (t < 0 ? t + TAU : t) - Math.PI }
const go = ([x, y], heading, far) => [x + Math.cos(heading) * far, y + Math.sin(heading) * far]
const chosen = (what, list, kind) => { if (!list[kind]) throw new Error(`there is no such ${what} as ${kind}: choose from ${Object.keys(list).join(', ')}`); return list[kind] }

// How a quarter of the town is built, for those who live there: how broad and
// deep they build, what they can lay on their roofs, and how much of the ground
// behind is green.
const WEALTH = {
  poor: { size: 0.84, covers: ['thatch', 'shingle', 'shingle', 'terracotta'], green: 0.35, yards: ['kitchen', 'kitchen', 'bare'] },
  modest: { size: 1, covers: ['terracotta', 'terracotta', 'terracotta', 'slate', 'shingle'], green: 0.6, yards: ['kitchen', 'kitchen', 'lawn', 'trees'] },
  rich: { size: 1.18, covers: ['slate', 'slate', 'terracotta', 'terracotta'], green: 0.9, yards: ['formal', 'lawn', 'trees', 'kitchen'] },
}
// What goes on there, as how often each kind of building is met with. On a wide
// street or a square there is more trade than this, and in a lane less.
const TRADES = {
  homes: { house: 12, shop: 1.4, tavern: 0.3 },
  market: { house: 5, shop: 6, tavern: 0.8 },
  port: { house: 5, shop: 1.6, tavern: 0.7, warehouse: 3.4 },
  farms: { house: 7, barn: 4 },
}
const listed = (some) => [some].flat()

// ---- One block --------------------------------------------------------------
// The runs of a block's sides that are on a street and go on much the same way.
function frontsOf(outline, faces) {
  const n = outline.length, head = outline.map((p, i) => way(p, outline[(i + 1) % n])), turn = (i) => wrapped(head[i] - head[(i + n - 1) % n])
  const parts = (i) => !!faces[i] !== !!faces[(i + n - 1) % n] || Math.abs(turn(i)) > 0.62
  let start = outline.findIndex((_, i) => parts(i))
  if (start < 0) start = 0
  const runs = []
  for (let k = 0; k < n; k++) { const i = (start + k) % n; if (!k || parts(i)) runs.push([]); runs.at(-1).push(i) }
  return runs.filter((run) => faces[run[0]]).map((run) => {
    const line = [...run.map((i) => outline[i]), outline[(run.at(-1) + 1) % n]], first = turn(run[0]), last = turn((run.at(-1) + 1) % n)
    // A lot at a sharp corner has its side along the other street. Where the
    // street only bends, two lots share the line that parts the bend.
    const lean = (bend, way) => Math.max(-0.6, Math.min(0.6, bend > 1.05 ? way * (Math.PI / 2 - bend) : -way * (bend / 2)))
    const width = Math.max(...run.map((i) => faces[i].width ?? 0.4))
    return { line, way: course(line), width, kind: faces[run[0]].kind, lean: [lean(first, 1), lean(last, -1)], corners: [first > 1.05, last > 1.05] }
  })
}
const luckAt = ([x, y], seed, k) => hash(Math.round(x * 64) + k * 7919, Math.round(y * 64), seed)
function weighed(weights, luck) {
  const list = Object.entries(weights).filter(([, w]) => w > 0), all = list.reduce((sum, [, w]) => sum + w, 0)
  let left = luck * all
  for (const [kind, w] of list) { left -= w; if (left <= 0) return kind }
  return list.at(-1)[0]
}

// The lots along one front: where each begins and ends, and what is to stand on it.
function cutUp(front, { mixture, size, spread, seed }) {
  const { way: road, width, kind: street } = front, long = road.length, from = front.line[0], cuts = []
  for (let s = 0, i = 0; s < long - 0.05; i++) {
    const luck = (k) => luckAt(from, seed + i * 31, k), corner = !s && front.corners[0], busy = width > 0.55 ? 1.8 : width < 0.36 ? 0.35 : 1
    const kind = weighed({ ...mixture, ...(mixture.shop && { shop: mixture.shop * busy }), ...(mixture.tavern && { tavern: mixture.tavern * busy * (corner ? 3 : 1) }), ...(mixture.warehouse && { warehouse: mixture.warehouse * (street === 'quay' ? 3 : busy > 1 ? 1 : 0.6) }) }, luck(1))
    const { wide: [least, most], deep } = kindOf(kind), broad = (least + (most - least) * luck(2)) * size
    cuts.push({ kind, from: s, to: s + broad * spread, broad, deep: (deep[0] + (deep[1] - deep[0]) * luck(3)) * size, luck })
    s += broad * spread
  }
  // The row is let out or taken in to end where the street does.
  if (!cuts.length) return []
  const over = cuts.at(-1).to, last = cuts.length > 1 && over - long > (over - cuts.at(-1).from) * 0.5
  if (last) cuts.pop()
  const scale = long / cuts.at(-1).to
  return cuts.map((cut) => ({ ...cut, from: cut.from * scale, to: cut.to * scale, broad: cut.broad * Math.min(1.25, scale) }))
}

// What a block comes to, as data: its lots, its alleys and courts, and what is
// built there.
function filled(outline, faces, { density = 0.75, wealth = 'modest', roofs, trade = 'homes', keep = [], clear = [], change = [], alleys: wanted = true, seed = 1 }) {
  const purse = chosen('wealth', WEALTH, wealth), mixture = typeof trade === 'string' ? chosen('trade', TRADES, trade) : trade, covers = roofs ? listed(roofs) : purse.covers
  covers.forEach((cover) => chosen('cover', COVERS, cover))
  const close = Math.max(0, Math.min(1, density)), spread = 1 + Math.max(0, 0.72 - close) * 1.7
  const taken = [...keep, ...clear].flatMap(groundOf).filter((area) => meets(area, outline)), lots = [], alleys = []
  const rows = frontsOf(outline, faces).sort((a, b) => b.width - a.width || b.way.length - a.way.length)
  const free = (area) => holds(outline, area) && !taken.some((other) => meets(other, area)) && !lots.some((lot) => meets(lot.outline, area)) && !alleys.some((alley) => meets(alley.outline, area))

  rows.forEach((front, which) => {
    const { way: road, lean, corners } = front, long = road.length, ease = Math.min(1.6, long / 2)
    // The line between two lots so far along the street, as a place and a heading.
    const side = (s) => { const on = road.at(Math.max(0, Math.min(long, s))), p = road.at(Math.max(0, s - 0.35)), q = road.at(Math.min(long, s + 0.35)); return [[on[0], on[1]], way(p, q) + Math.PI / 2 + lean[0] * Math.max(0, 1 - s / ease) + lean[1] * Math.max(0, 1 - (long - s) / ease)] }
    // A lot of its own from one place on the street to another, no deeper than
    // `deep`, and no deeper than its half of the block.
    const marked = (from, to, deep) => {
      const [p, h] = side(from), [q, k] = side(to), chord = way(p, q)
      // Where the street bends into the block, the front stands back from the bend.
      const bend = front.line.reduce((most, v, i) => { const on = apartAlong(front, i); return on > from && on < to ? Math.max(most, (v[1] - p[1]) * Math.cos(chord) - (v[0] - p[0]) * Math.sin(chord)) : most }, 0)
      const back = bend + 0.03, a = go(p, h, back), b = go(q, k, back), across = [a, mix(a, b, 0.5), b].map((at, i) => [at, [h, (h + k) / 2, k][i]])
      let far = deep, through = false
      for (const [at, heading] of across) {
        const [off, edge] = reach(outline, at, heading, 0.12)
        const half = edge >= 0 && faces[edge] ? (off < 1.75 ? off - 0.03 : off / 2 - 0.02) : off - 0.05
        if (half < far) { far = half; through = off < 1.75 && !!faces[edge] }
        for (const other of taken) { const [near] = reach(other, at, heading); if (near - 0.1 < far) far = near - 0.1 }
      }
      return { corners: [a, b, go(b, k, far), go(a, h, far)], deep: far, through }
    }
    const cuts = cutUp(front, { mixture, size: purse.size, spread, seed })
    // An alley goes in where two lots meet, near the middle of the longest front.
    const longest = which === rows.reduce((best, row, i) => (row.way.length > rows[best].way.length ? i : best), 0), at = wanted && longest && cuts.length > 2 ? 1 + Math.floor((cuts.length - 1) * (0.3 + 0.4 * luckAt(front.line[0], seed, 9))) : -1
    if (at > 0) {
      const wide = 0.12, on = cuts[at].from, [p, h] = side(on), { deep } = marked(on - wide, on + wide, 2.4), [q, k] = [side(on - wide), side(on + wide)]
      const lane = [go(q[0], q[1], 0.02), go(k[0], k[1], 0.02), go(k[0], k[1], deep), go(q[0], q[1], deep)]
      if (deep > 0.9 && free(lane)) { alleys.push({ line: [p, go(p, h, deep)], width: wide * 2, outline: lane }); cuts[at - 1].to = on - wide - 0.01; cuts[at].from = on + wide + 0.01 }
    }
    cuts.forEach(({ kind: first, from, to, broad, deep, luck }, i) => {
      const { wide: [narrow] } = kindOf(first), corner = (i === 0 && corners[0]) || (i === cuts.length - 1 && corners[1]), gap = 0.012, least = Math.min(0.42, narrow)
      // Where something is in the way it gives up depth, or some of its width.
      let lot, kind = first
      fit: for (const share of [1, 0.8, 0.62]) for (let trim = 0; to - from - trim > least; trim += 0.09) for (const end of trim ? [0, 1] : [0]) {
        const s = from + gap + (end ? 0 : trim), t = to - gap - (end ? trim : 0), one = marked(s, t, deep * share)
        if (one.deep < 0.55 || apart(one.corners[2], one.corners[3]) < (t - s) * 0.45 || wrapped(way(one.corners[3], one.corners[2]) - way(one.corners[0], one.corners[1])) > 0.9) continue
        if (free(one.corners)) { lot = { ...one, from: s, to: t }; break fit }
      }
      if (!lot) return
      const wide = lot.to - lot.from
      if (wide < narrow * 0.82 * purse.size) kind = 'house'
      lots.push({ outline: lot.corners, street: front, corner, through: lot.through, kind, broad: Math.min(wide, broad), deep: lot.deep, luck, back: (far) => marked(lot.from, lot.to, far) })
    })
  })
  // Once every street has its row, each lot goes back as far as there is room.
  for (const lot of lots) {
    if (lot.through) continue
    const others = [...lots.filter((other) => other !== lot).map((other) => other.outline), ...taken, ...alleys.map((alley) => alley.outline)], most = lot.back(3)
    for (const share of [1, 0.8, 0.6, 0.4, 0.2]) {
      const { corners } = lot.back(lot.deep + (most.deep - lot.deep) * share)
      if (apart(corners[2], corners[3]) > apart(corners[0], corners[1]) * 0.35 && holds(outline, corners) && !others.some((other) => meets(other, corners))) { lot.outline = corners; break }
    }
    delete lot.back
  }

  // What is built on each lot.
  const buildings = [...keep]
  for (const lot of lots) {
    const { outline: [a, b, c, d], luck, corner, through } = lot, wide = apart(a, b), long = (apart(a, d) + apart(b, c)) / 2, at = (u, v) => mix(mix(a, b, u), mix(d, c, u), v)
    const quad = (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], told = change.find((one) => inside(lot.outline, ...one.at)), kind = told?.kind ?? lot.kind
    lot.quad = quad; lot.rest = [0, 1]
    if (told?.empty || (!told && !corner && luck(5) > 0.56 + close * 0.46)) { lot.empty = true; continue }
    const cover = told?.cover ?? (kind === 'warehouse' || kind === 'barn' || kindOf(kind).grand ? undefined : covers[Math.floor(luck(4) * covers.length)])
    // What is put there by name has the whole of the lot, if it needs that much.
    const broad = told?.kind ? wide : lot.broad, fills = Math.min(1, broad / wide), u = fills > 0.94 ? 0 : (1 - fills) * luck(6), set = Math.min(0.12, (luck(7) * (0.03 + (1 - close) * 0.35)) / long), v = through ? 1 : Math.min(1, (told?.kind ? Math.max(lot.deep, kindOf(kind).deep[0]) : lot.deep) / long)
    const main = raise(kind, quad(u, set, u + (fills > 0.94 ? 1 : fills), v), { cover, ...(told?.roof && { roof: told.roof, cover: told.cover }), name: told?.name, seed: Math.floor(luck(8) * 1e9) })
    if (!told?.name) unnamed(main)
    main.on = lot; lot.building = main; lot.rest = [v, 1]; buildings.push(main)
    // Behind it, in a crowded quarter, someone has built on the yard.
    const rest = long * (1 - v)
    if (rest > 0.8 && luck(10) < close * 0.85) {
      const back = Math.min(0.42 + luck(11) * 0.4, rest - 0.36) / long, share = 0.5 + luck(12) * 0.5, left = luck(13) < 0.5 ? 0 : 1 - share
      const behind = raise('shed', quad(left, 1 - back, left + share, 1), { cover: covers[Math.floor(luck(14) * covers.length)], seed: Math.floor(luck(15) * 1e9) })
      unnamed(behind).on = lot; behind.behind = main; lot.behind = behind; lot.rest = [v, 1 - back]; buildings.push(behind)
    }
  }
  const courts = parted(outline, alleys, [...lots.map((lot) => lot.outline), ...taken], { step: 0.12, least: 0.5 })
  return { outline, faces, lots, alleys, courts, buildings, taken, seed, wealth }
}
const apartAlong = (front, i) => { let sum = 0; for (let k = 0; k < i; k++) sum += apart(front.line[k], front.line[k + 1]); return sum }

// ---- Its ground --------------------------------------------------------------
const EARTH = '#dccfa9'
const patch = (area, color, w = 0, ink = '#6b5836') => `<path d="${trace(area, true)}" fill="${color}"${w ? ` stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`
// The yards of a block, its alleys and courts, and what grows there.
function yards({ outline, lots, alleys, courts, wealth, seed }, paved) {
  const { green, yards } = WEALTH[wealth], ground = blend(EARTH, GREEN.yard, green * 0.7), grown = []
  let fences = ''
  for (const lot of lots) {
    const { quad, luck, rest: [from, to], outline: [a, b, c, d] } = lot, deep = ((apart(a, d) + apart(b, c)) / 2) * (to - from), wide = (apart(a, b) + apart(d, c)) / 2, kind = yards[Math.floor(luck(20) * yards.length)]
    fences += trace(quad(0, Math.max(0, from - 0.02), 1, 1), true)
    if (deep < 0.34 || kind === 'bare') continue
    const inner = (u) => quad(u / wide, from + (from ? 0.1 : u) / (deep / (to - from)), 1 - u / wide, to - 0.05 / (deep / (to - from))), plot = inner(0.05)
    if (kind === 'trees' || (kind === 'lawn' && deep > 0.7)) {
      grown.push(garden(plot, { kind: 'lawn' }))
      const n = Math.max(1, Math.round(deep * wide * 1.1))
      for (let i = 0; i < n; i++) { const r = 0.13 + luck(30 + i) * 0.07, v = from + (to - from) * ((i + 0.5) / n), u = 0.26 + luck(40 + i) * 0.48; grown.push(tree(...quad(u, v, u, v)[0], r, { kind: luck(50 + i) < 0.6 ? 'fruit' : 'oak' })) }
    } else grown.push(garden(plot, { kind: kind === 'formal' && Math.min(deep, wide) < 0.8 ? 'lawn' : kind }))
  }
  for (const court of courts) {
    const [x, y] = centre(court), luck = hash(Math.round(x * 64), Math.round(y * 64), seed), all = extent(court)
    if (green > 0.5 || luck < 0.4) grown.push(garden(court, { kind: 'lawn' }))
    if (all > 0.9 && inside(court, x, y) && offEdge(court, [x, y]) > 0.24) grown.push(tree(x, y, Math.min(0.34, offEdge(court, [x, y]) * 0.8), { kind: luck < 0.5 ? 'fruit' : 'oak' }))
  }
  const laid = part({ ground: patch(outline, ground, 1.1) + `<path d="${fences}" fill="none" stroke="#7a6640" stroke-width=".8" opacity=".75"/>` + alleys.map((alley) => patch(alley.outline, PAVED[paved].fill)).join('') })
  return [together(laid, grown)]
}

// ---- To draw ---------------------------------------------------------------
// A lot that is asked for by a place on it has to be there.
const checked = (change, blocks) => { for (const { at } of change) if (!at || !blocks.some((one) => one.lots.some((lot) => inside(lot.outline, ...at)))) throw new Error(`there is no lot to change at ${at}: give the place of one that is there`) }
// What goes up by itself gives way by itself, and `clashes` need not hear of it.
const unnamed = (one) => Object.assign(one, { clear: one.clear.map(({ of, ...room }) => room) })
// The building that stands at x, y, or null.
const finder = (buildings) => (x, y) => buildings.find((one) => (one.wings ?? [one.outline]).some((wing) => inside(wing, x, y))) ?? buildings.find((one) => inside(one.outline, x, y)) ?? null

// One block of a town, inside an outline. fronts says which of its sides are on a
// street, as a list of true and false, or of { width, kind }. All of them are,
// if it is not given.
//
//   density   how closely it is built, from 0 to 1       keep    buildings that stand there already
//   wealth    poor, modest or rich                       clear   ground to build nothing on
//   roofs     one of COVERS, or a list to choose from     change  what to build otherwise (see `district`)
//   trade     homes, market, port or farms, or how        alleys  false for none
//             often to build each kind: { shop: 2 }       seed
export function block(shape, { fronts, paved = 'cobbles', ...set } = {}) {
  const outline = clockwise(shape), n = shape.length
  const faces = outline.map((_, i) => { const side = fronts ? fronts[outline === shape ? i : (n * 2 - 2 - i) % n] : true; return side === true ? { width: 0.4, kind: 'street' } : side || null })
  const one = filled(outline, faces, set)
  checked(set.change ?? [], [one])
  return Object.assign(together(yards(one, paved), one.buildings, part({ clear: [{ area: outline }] })), one, { at: finder(one.buildings) })
}

// A quarter of a town inside a boundary, streets and all.
//
//   streets   medieval, grid or radial, or a list of your own, each a line or
//             { line, width, kind }. One of kind 'quay' has warehouses on it
//   lanes     how the ground between your own is cut up further: medieval, grid,
//             or false to leave it as it is
//   size      about how many square cells a block has
//   squares   open places, each an area, with fronts all round them
//   edges     whether a street runs round the outside: true, false for gardens,
//             or a list that says so for each side
//   keep      buildings that stand there already, for the rest to go round. They
//             can be your own, or those of another district
//   clear     ground to build nothing on: an area, a box, a circle or a way
//   change    what to build otherwise on some lots, each { at: [x, y] } with a
//             kind, a roof, a cover or a name, or with empty: true
//   paved     what its streets are laid with: cobbles, flags or earth
//
// The rest is as for a block. It keeps all that it is made of: its `streets`,
// `squares`, `blocks`, `lots`, `alleys` and `buildings`, and `at(x, y)` finds
// the building that stands there.
export function district(boundary, { streets = 'medieval', lanes = 'medieval', size = 18, squares = [], edges = true, keep = [], clear = [], change = [], paved = 'cobbles', seed = 1, ...set } = {}) {
  const ground = clockwise(boundary), n = boundary.length, own = Array.isArray(streets), here = (one) => groundOf(one).some((area) => meets(area, ground))
  // What lies elsewhere in the town is no business of this quarter.
  squares = squares.filter(here); clear = clear.filter(here); keep = keep.filter(here)
  const spare = [...keep, ...clear].flatMap(groundOf), places = squares.flatMap(groundOf)
  const sides = ground.map((_, i) => { const side = Array.isArray(edges) ? edges[ground === boundary ? i : (n * 2 - 2 - i) % n] : edges; return side === true ? { width: 0.4, kind: 'street' } : side || null })
  let ways = own ? streets.map((one) => (Array.isArray(one) ? { line: one, width: 0.46, kind: 'street' } : { width: 0.46, kind: 'street', ...one })) : streetsOf(ground, { pattern: streets, size, seed, spare, squares: places })
  // Whether a street comes to an open place, or the place to the edge.
  const reached = (area) => ways.some(({ line, width }) => !misses(line, width / 2, [area])) || area.some((p) => !inside(ground, ...p))
  if (!own && streets === 'radial' && !squares.length) squares = [round(...centre(ground), Math.sqrt(size) * 0.42, undefined, 16)]
  if (own && lanes) ways = [...ways, ...parted(ground, ways, places.filter(reached)).flatMap((cell) => streetsOf(cell, { pattern: lanes, size, seed, spare, squares: places.filter((area) => !reached(area)), widths: [0.4, 0.34, 0.3], past: 0.32 }).map((lane) => ({ ...lane, kind: 'lane' })))]
  const open = squares.flatMap(groundOf), waters = clear.flatMap(groundOf)
  // One that none comes to has a lane of its own, to the nearest street it can have.
  for (const area of open) {
    if (reached(area)) continue
    const from = centre(area), ends = [...ways.map(({ line }) => nearest(line, from)), ...ground.flatMap((a, i) => (sides[i] ? [nearest([a, ground[(i + 1) % n]], from)] : []))].sort((a, b) => a[2] - b[2]).map(([x, y]) => [from, [x, y]])
    const lane = ends.find((line) => misses(line, 0.24, spare))
    if (lane) ways.push({ line: lane, width: 0.36, kind: 'lane' })
  }
  // What is on the other side of a block's edge is whatever lies nearest to it.
  const facing = (p, q) => {
    const on = mix(p, q, 0.5), near = [
      ...ways.map((one) => [nearest(one.line, on)[2] - one.width / 2, one]), ...open.map((area) => [offEdge(area, on), { width: 1, kind: 'square' }]),
      ...ground.map((a, i) => [offEdge([a, ground[(i + 1) % n]], on) + 0.02, sides[i]]), ...waters.map((area) => [offEdge(area, on) + 0.01, null]),
    ]
    const [off, what] = near.reduce((best, one) => (one[0] < best[0] ? one : best), [Infinity, null])
    return off < 0.4 ? what : null
  }
  const blocks = parted(ground, ways, [...open, ...waters], { least: 0.5 }).map((outline) => {
    const near = (one) => groundOf(one).some((area) => meets(area, outline))
    return filled(outline, outline.map((p, i) => facing(p, outline[(i + 1) % outline.length])), { ...set, keep: keep.filter(near), clear: clear.filter(near), change, seed })
  })
  checked(change, blocks)
  const buildings = [...new Set([...keep, ...blocks.flatMap((one) => one.buildings)])]
  const laid = part({ ground: patch(ground, PAVED[chosen('paving', PAVED, paved) && paved].fill) + ways.flatMap(({ line, width }) => within(ground, line).map((run) => paving(run, width, { kind: paved, seed }))).join('') + open.map((area) => patch(area, blend(PAVED[paved].fill, '#ffffff', 0.12), 0.9)).join('') })
  return Object.assign(together(laid, blocks.map((one) => yards(one, paved)), buildings, part({ clear: [{ area: ground }] })), { boundary: ground, streets: ways, squares: open, blocks, buildings, lots: blocks.flatMap((one) => one.lots), alleys: blocks.flatMap((one) => one.alleys), at: finder(buildings) })
}

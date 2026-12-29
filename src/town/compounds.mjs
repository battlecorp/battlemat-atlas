// Places that arrange themselves: a village along its lanes and a castle inside its
// walls. Both are put together from what is in this directory, keep off whatever is
// already there, and say where everything stands. Each house or barn takes its place
// and its looks from the ground under it, so a change at one end leaves the other alone.
import { course, nearest, inside, bounds, mix, smooth } from '../core/geometry.mjs'
import { box, round, centre, lie, laid, inset, offEdge, reach, clockwise } from '../core/polygon.mjs'
import { hash, seedAt } from '../core/random.mjs'
import { site } from '../core/compose.mjs'
import { blob } from '../core/wilds.mjs'
import { part, together, LAYERS } from '../atlas/part.mjs'
import { raise, lotAt } from './buildings.mjs'
import { street, plaza, well } from './streets.mjs'
import { tree, garden, orchard, graveyard, fields } from './greens.mjs'
import { wall, turret } from './walls.mjs'
import { moat, water } from './waterside.mjs'
import { farm } from './outskirts.mjs'

const DEG = 180 / Math.PI
const waysOf = (ways) => ways.map((one) => (Array.isArray(one) ? { line: one, width: 0.5 } : { ...one, line: one.line ?? one.course, width: one.width ?? 0.5 }))
const finder = (buildings) => (x, y) => buildings.find((one) => (one.wings ?? [one.outline]).some((wing) => inside(wing, x, y))) ?? null
// Whichever of some places come below a share, in the order of their own numbers.
const ranked = (places, share) => places.filter(({ rank }) => rank < share).sort((a, b) => a.rank - b.rank)

// ---- A village ---------------------------------------------------------------
const HOMES = { poor: ['thatch', 'thatch', 'shingle'], modest: ['thatch', 'shingle', 'terracotta'], rich: ['terracotta', 'slate', 'terracotta'] }
// A village on a piece of ground. Its houses stand along its lanes with their gardens
// behind them, about a green with a church, and its farms and fields lie round it.
//
//   lanes     the ways through it, each a line, { line, width } or a street of your own.
//             With none it has one, along its longer side
//   density   how many of the places along them are built on, from 0 to 1
//   wealth    poor, modest or rich
//   green     what is on it: pond, well or trees, or false for no green. There is none
//             where it has no room by the first lane
//   church    false for none
//   farmed    how much of the ground beyond the houses is farmed, from 0 to 1
//   keep      buildings that stand there already, and clear, ground to leave alone
//
// It keeps its `streets`, `buildings`, `farms` and `green`, and `at(x, y)` finds the
// building that stands there.
export function village(area, { lanes = [], density = 0.7, wealth = 'modest', green = 'pond', church = true, farmed = 0.6, keep = [], clear = [], seed = 1 } = {}) {
  if (!HOMES[wealth]) throw new Error(`there is no such wealth as ${wealth}: choose from ${Object.keys(HOMES).join(', ')}`)
  if (green && !['pond', 'well', 'trees'].includes(green)) throw new Error(`there is no such green as ${green}: choose from pond, well, trees`)
  const given = waysOf(lanes), [mx, my] = centre(area), [heading, long, wide] = lie(area), made = []
  if (!given.length) {
    // From edge to edge through the middle, with a bend in it.
    const go = (a) => { const [far] = reach(area, [mx, my], a); return [mx + Math.cos(a) * far, my + Math.sin(a) * far] }, off = (hash(seed, 1) - 0.5) * wide * 0.16, a = go(heading + Math.PI), b = go(heading), bend = (t, k) => { const [x, y] = mix(a, b, t); return [x - Math.sin(heading) * off * k, y + Math.cos(heading) * off * k] }
    made.push(street([a, bend(0.3, 1), bend(0.7, -1), b], { width: 0.6, kind: 'earth', seed })); given.push({ line: made[0].line, width: 0.6 })
  }
  const on = site(area, { keep, paths: given, clear, seed }), ground = [], stands = [], fate = (x, y, s) => hash(Math.round(x * 20), Math.round(y * 20), seed * 29 + s), main = given[0], road = course(main.line)
  // The green lies by the first lane, where that comes nearest to the middle of the place.
  let middle = nearest(main.line, [mx, my]).slice(0, 2), spot = null
  if (green) {
    const [x, y] = middle, along = headingAt(main.line, middle), most = Math.min(2.1, wide * 0.17, long * 0.14), sides = hash(seed, 2) < 0.5 ? [1, -1] : [-1, 1]
    const tries = [1, 0.7].flatMap((k) => [0, 1.4, -1.4, 2.8, -2.8, 4.2, -4.2].flatMap((shift) => sides.map((side) => [most * k, shift, side])))
    for (const [size, shift, side] of tries) {
      const c = [x + Math.cos(along) * shift - Math.sin(along) * side * (main.width / 2 + size * 0.86), y + Math.sin(along) * shift + Math.cos(along) * side * (main.width / 2 + size * 0.86)], [cx, cy] = c, shape = laid(blob(0, 0, size * 1.35, size * 0.8, { seed, rough: 0.12, sides: 24 }), cx, cy, along * DEG)
      if (spot || !on.free(shape)) continue
      spot = { area: shape, x: cx, y: cy }; on.take(shape); ground.push(plaza(shape, { kind: 'grass', seed }))
      if (green === 'pond') { const pond = laid(blob(0, 0, size * 0.6, size * 0.36, { seed: seed + 1 }), cx, cy, along * DEG); ground.push(sunk(water(smooth(pond, { closed: true, step: 0.2 }), { edge: 0.4, seed }))) } else if (green === 'well') stands.push(well(cx, cy))
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + hash(seed, 3), [u, v] = laid([[Math.cos(a) * size * 1.04, Math.sin(a) * size * 0.6]], cx, cy, along * DEG)[0]; if (hash(seed, i, 4) < (green === 'trees' ? 0.95 : 0.5)) stands.push(tree(u, v, 0.26 + hash(seed, i, 5) * 0.1)) }
      middle = c
    }
  }
  const buildings = [], raised = (one) => { buildings.push(one); return one }
  // Places along the lanes, on both sides, for one house each.
  const lots = []
  for (const { line, width } of given) { const way = course(line); for (let i = 0, s = 0.9; s < way.length - 0.6; s += 1.24, i++) for (const side of [-1, 1]) { const [x, y, h] = way.at(s), out = h + (side * Math.PI) / 2; lots.push({ x: x + Math.cos(out) * (width / 2), y: y + Math.sin(out) * (width / 2), out, rank: fate(x + side, y, 1) }) } }
  const back = ({ x, y, out }, far) => [x + Math.cos(out) * far, y + Math.sin(out) * far], plot = (lot, from, deep, w) => box(...back(lot, from + deep / 2), w, deep, lot.out * DEG - 90), turnOf = (lot) => lot.out * DEG + 90
  const near = [...lots].sort((a, b) => Math.hypot(a.x - middle[0], a.y - middle[1]) - Math.hypot(b.x - middle[0], b.y - middle[1]))
  let minster = null
  if (church) for (const lot of near) { const yard = plot(lot, 0.12, 3.5, 3.1); if (!on.free(yard, 0.05)) continue; const [x, y] = back(lot, 1.75), size = { w: 1.35, d: 2.2, turn: turnOf(lot), cover: wealth === 'poor' ? 'shingle' : 'lead' }; ground.push(graveyard(yard)); minster = raised(raise('temple', lotAt(x, y, size.w, size.d, size.turn), { cover: size.cover, name: 'the church' })); on.take(yard); break }
  for (const lot of near) { const w = 1.6, d = 1.6, yard = plot(lot, 0.1, 1.9, 1.9); if (density > 0.25 && on.free(yard, 0.05)) { const [x, y] = back(lot, 0.18 + d / 2); raised(raise('tavern', lotAt(x, y, w, d, turnOf(lot)), { cover: HOMES[wealth][1], name: 'the inn' })); on.take(yard); break } }
  for (const lot of ranked(lots, density)) {
    const luck = (s) => fate(lot.x, lot.y, s), w = 0.78 + luck(2) * 0.26, d = 0.95 + luck(3) * 0.35, set = 0.2 + luck(4) * 0.28, yard = plot(lot, 0.12, set + d, w + 0.12), [x, y] = back(lot, set + d / 2)
    if (!on.free(yard)) continue
    raised(raise(luck(5) < 0.07 ? 'shop' : 'house', lotAt(x, y, w, d, turnOf(lot)), { cover: HOMES[wealth][Math.floor(luck(6) * 3)], seed: seedAt(x, y, seed) })); on.take(yard)
    // What there is behind it: beds, fruit or grass, and perhaps a shed.
    const croft = plot(lot, set + d + 0.2, 1.1 + luck(7) * 0.9, Math.min(1.12, w + 0.3))
    if (on.free(croft, 0.02)) { on.take(croft); ground.push(luck(8) < 0.24 ? orchard(croft, { r: 0.16, gap: 0.42, seed }) : garden(croft, { kind: luck(8) < 0.8 ? 'kitchen' : 'lawn' })); if (luck(9) < 0.3) { const [u, v] = back(lot, set + d + 0.56); raised(raise('shed', lotAt(u, v, 0.42, 0.46, turnOf(lot)), { cover: HOMES[wealth][0] })) } }
  }
  // Beyond the houses, farms with their gates to the nearest lane, and then ploughland.
  const farms = [], lane = (x, y) => given.map(({ line }) => nearest(line, [x, y])).reduce((a, b) => (b[2] < a[2] ? b : a))
  for (const { x, y, seed: own } of on.strew(4.6, () => ({ r: 1.5 }), { share: farmed * 0.6, salt: 11 })) { const [u, v] = lane(x, y), turn = Math.atan2(v - y, u - x) * DEG - 90, yard = box(x, y, 3.2, 2.6, turn); if (!on.free(yard, 0.1)) continue; const one = farm(x, y, { turn, cover: HOMES[wealth][0], seed: own }); farms.push(one); buildings.push(...one.buildings); on.take(yard) }
  for (const { x, y, seed: own } of on.strew(3, () => ({ r: 1.1 }), { share: farmed, salt: 12, stray: 0.4 })) { const [u, v, off] = lane(x, y), turn = Math.atan2(v - y, u - x) * DEG, k = 0.9 + hash(own, 1) * 0.3; for (const grown of [1.25, 1, 0.75]) { const strip = box(x, y, 2.5 * k * grown, 1.9 * k * grown, turn); if (off > 1 && on.free(strip, 0.12)) { on.take(strip); ground.push(fields(strip, { seed: own })); break } } }
  for (const { x, y, r } of on.strew(0.85, (luck) => ({ r: 0.2 + luck() * 0.14 }), { share: 0.3, salt: 13 })) stands.push(tree(x, y, r))
  return Object.assign(together(made, ground, buildings, farms, stands, part({ clear: [{ area }] })), { area, streets: given, buildings, farms, green: spot, church: minster, at: finder(buildings) })
}
// Something that lies in a green and not under it.
const sunk = (one) => part({ ground: LAYERS.slice(0, LAYERS.indexOf('shade')).map((layer) => one[layer] ?? '').join('') })
const headingAt = (line, p) => { let best = [Infinity, 0]; for (let i = 0; i < line.length - 1; i++) { const off = nearest([line[i], line[i + 1]], p)[2]; if (off < best[0]) best = [off, Math.atan2(line[i + 1][1] - line[i][1], line[i + 1][0] - line[i][0])] } return best[1] }

// ---- A castle ----------------------------------------------------------------
const CASTLES = { square: { towers: 'square', cover: false, shape: 'square', roofs: ['shingle', 'slate'] }, round: { towers: 'round', cover: 'slate', shape: 'round', roofs: ['slate', 'terracotta'] } }
// What stands in its yard, the most needed first: how wide and deep, and what it is.
const WARD = [['guildhall', 2.6, 1.5, 'the hall'], ['temple', 1.1, 1.7, 'the chapel'], ['barn', 1.9, 0.95, 'the stables'], ['warehouse', 1.5, 1, 'the store'], ['house', 1.7, 0.9, 'the barracks'], ['shed', 0.8, 0.7, 'the smithy'], ['house', 1, 0.9], ['barn', 1.5, 0.9], ['shed', 0.7, 0.6], ['house', 1, 0.8], ['shed', 0.7, 0.6]]
// A castle inside an outline, which its walls follow. ways are what comes in, each a
// street or a line, and there is a gate where one crosses the wall. style is `square` or
// `round`, after its towers. density is how much of its yard is built on, ditch gives it
// a moat, or false, and garden is false for none. Its keep stands as far from the gates
// as it can. It keeps its `walls`, `keep`, `buildings` and `ward`, the ground inside, and
// `at(x, y)` finds the building that stands there.
export function castle(area, { ways = [], style = 'square', density = 0.7, ditch = true, garden: grown = true, keep: there = [], clear = [], seed = 1 } = {}) {
  const set = CASTLES[style]
  if (!set) throw new Error(`there is no such castle as ${style}: choose from ${Object.keys(CASTLES).join(', ')}`)
  const ring = clockwise(area), given = waysOf(ways), walls = wall(ring, { closed: true, width: 0.3, towers: set.towers, r: 0.46, every: 3.6, gates: given, cover: set.cover, height: 0.6 }), ward = inset(ring, 0.34)[0], [mx, my] = centre(ring), size = Math.min(2.9, Math.max(1.8, Math.sqrt(Math.abs(bounds(ring)[2] - bounds(ring)[0]) * 0.55)))
  // From each gate to the middle there is always a way.
  const routes = walls.gates.map(({ x, y }) => ({ line: [[x, y], [mx, my]], width: 0.8 })), on = site(ward, { keep: there, clear: [...clear, ...walls.towers.map(({ x, y }) => ({ x, y, r: 0.5 })), { x: mx, y: my, r: 0.8 }], paths: routes, seed }), buildings = [], ground = [plaza(inset(ring, 0.06)[0], { kind: 'earth', seed })]
  const far = ([x, y]) => Math.min(...walls.gates.map((gate) => Math.hypot(gate.x - x, gate.y - y)), 99)
  // The keep, on the ground that is hardest to come at.
  let tower = null
  for (const wide of [size, size * 0.85, size * 0.7]) {
    if (tower) break
    const [l, t, r, b] = bounds(ward), places = []
    for (let x = l; x < r; x += 0.35) for (let y = t; y < b; y += 0.35) { const outline = style === 'round' ? round(x, y, wide / 2, undefined, 20) : box(x, y, wide, wide, lie(ring)[0] * DEG); if (inside(ward, x, y) && on.free(outline, style === 'round' ? 0.1 : 0.34)) places.push({ x, y, outline, room: far([x, y]) + Math.min(1.2, offEdge(ward, [x, y])) * 0.4 }) }
    const best = places.sort((a, b) => b.room - a.room)[0]
    if (best) { const turn = lie(ring)[0] * DEG, h = wide / 2, corners = style === 'round' ? [] : laid([[-h, -h], [h, -h], [h, h], [-h, h]], best.x, best.y, turn); tower = Object.assign(together(turret(best.x, best.y, h, { kind: set.shape, turn, name: 'the keep' }), corners.map(([x, y]) => turret(x, y, h * 0.26, { kind: 'round', name: 'the keep' })).map(({ marks }) => part({ marks: marks.map((one) => ({ ...one, y: best.y + h + 0.05 })) }))), { ...best, kind: 'keep', name: 'the keep', wide, turn }); on.take(...[best.outline, { x: best.x, y: best.y, r: h * 1.2 }]) }
  }
  if (!tower) throw new Error('there is no room for a keep: give the castle more ground, or keep less of it clear')
  // The rest stand with their backs to the wall and face the yard, the hall first.
  const way = course([...ward, ward[0]]), n = Math.floor(way.length / 0.4), spots = Array.from({ length: n }, (_, i) => way.at(((i + 0.5) / n) * way.length))
  for (const [i, [kind, w, d, name]] of WARD.slice(0, Math.max(1, Math.round(WARD.length * density))).entries()) {
    const from = i ? hash(seed, i, 3) : 0, order = i ? spots.map((_, k) => spots[(k + Math.floor(from * n)) % n]) : [...spots].sort((a, b) => Math.hypot(a[0] - tower.x, a[1] - tower.y) - Math.hypot(b[0] - tower.x, b[1] - tower.y))
    for (const [x, y, h] of order) {
      const c = [x - Math.sin(h) * (d / 2 + 0.06), y + Math.cos(h) * (d / 2 + 0.06)], turn = h * DEG, outline = box(...c, w, d, turn)
      if (!on.free(outline, 0.1)) continue
      buildings.push(raise(kind, lotAt(...c, w, d, turn), { cover: set.roofs[i % 2], name, seed: seedAt(...c, seed) })); on.take(outline); break
    }
  }
  const stands = [well(mx, my, { size: 0.36 })]
  if (grown) for (const [x, y, h] of [...spots].sort((a, b) => far(b) - far(a))) { const bed = box(x - Math.sin(h) * 0.85, y + Math.cos(h) * 0.85, 2, 1.3, h * DEG); if (on.free(bed, 0.1)) { ground.push(garden(bed, { kind: 'kitchen' })); on.take(bed); break } }
  for (const { x, y, r } of on.strew(1.5, (luck) => ({ r: 0.2 + luck() * 0.08 }), { share: 0.22, salt: 5 })) stands.push(tree(x, y, r))
  const water = ditch ? moat(ring, { gap: 0.5, width: 0.9, banks: 'earth' }) : null
  return Object.assign(together(water, ground, there, buildings, tower, stands, walls, part({ clear: [{ area: ring }] })), { walls, keep: tower, buildings: [...there, ...buildings], ward, ditch: water, gates: walls.gates, at: finder([...there, ...buildings]) })
}

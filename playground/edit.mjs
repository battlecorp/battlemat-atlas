// Hand edits to a map. Everything on a map is plain data, as core lays it out, so a moved
// tent or an added road is drawn, lit and shaded like all the others.
//
// A thing stands at x, y, or runs through `points`, as a line or round an area. A piece of
// a dungeon covers whole cells as `cells`, [x, y, w, h], or is a door on a `link`.
import { bounds, box, extent, groundOf, inside, laid, moved as shifted, offEdge, plain, round, smooth } from '@battlecorp/battlemat-atlas/core'
import { toolOf } from './kits.mjs'

// keep is the ground that the generator left free for earlier edits. It changes only
// with the layout, so that adding an object never rearranges what is round it. removed has
// indices into the generated objects and placed has objects of one's own. lots has what was
// changed about the buildings of a generated town, each { at, kind, roof, name, empty }.
export const untouched = () => ({ keep: [], removed: [], placed: [], lots: [] })
export const touched = ({ removed, placed, lots = [] }) => !!(removed.length || placed.length || lots.length)

// Places are kept to a hundredth of a cell.
const neat = n => Math.round(n * 100) / 100

// ---- Shapes ------------------------------------------------------------------
// A thing with its points worked out into the line or the area that is drawn.
export function real(thing, curve = smooth) {
  const { points, shape, curved, ...rest } = thing
  if (!points) return thing
  const closed = shape === 'area'
  return { ...rest, [closed ? 'area' : 'line']: curved && points.length > 2 ? curve(points, { ...(closed && { closed }), step: 0.3 }) : points }
}
const along = ({ o, x, y, len }) => o === 'v' ? [[x, y], [x, y + len]] : [[x, y], [x + len, y]]
// The ground under an object, as rings. Small things have a little more, so that they
// can be picked up.
// About how much room words take up, for each hand that they can be written in.
const hands = { realm: [0.95, 0.62], region: [0.62, 0.3], range: [0.56, 0.2], wood: [0.56, 0.08], sea: [0.9, 0.3], water: [0.42, 0.05], city: [0.52, 0.02], town: [0.4, 0.01], note: [0.34, 0], title: [1.4, 0] }
function lettering({ kind, x, y, text = '', note = '', size, hand, scale = 1, turn = 0 }) {
  if (kind === 'title') return [x, y, Math.max(text.length * 0.5, note.length * 0.21, 1) + 1.4, (note ? 1.5 : 0.95) + 1.3]
  const [high, apart] = hands[hand] ?? [size, 0.03], capitals = hand ? apart > 0.1 : false, rows = text.split('\n'), wide = Math.max(...rows.map(row => row.length)) * high * (capitals ? 0.62 + apart : hand ? 0.46 : 0.62)
  return [x, y + (rows.length - 1) * high * scale * 0.56 - high * scale * 0.3, Math.max(0.6, wide * scale), Math.max(0.5, rows.length * high * scale * 1.15), turn]
}
const known = new WeakMap()
export function footprint(thing) {
  if (!known.has(thing)) known.set(thing, groundUnder(thing))
  return known.get(thing)
}
function groundUnder(thing) {
  if (thing.cells) { const [x, y, w, h] = thing.cells; return [thing.round ? round(x + w / 2, y + h / 2, w / 2, h / 2, 32) : box(x + w / 2, y + h / 2, w, h)] }
  if (thing.link) { const [[x, y], [u, v]] = along(thing.link); return [box((x + u) / 2, (y + v) / 2, u - x || 0.5, v - y || 0.5)] }
  const one = real(thing)
  if (one.outline) return [one.outline]
  if (one.area) return [one.area]
  if (one.x === undefined) return groundOf({ ...one, side: undefined, width: Math.max(0.4, one.width ?? 0) })
  if (one.kind === 'label' || one.kind === 'title') return [box(...lettering(one))]
  // A symbol on a regional map stands on its place, and is as wide and high as its feet say.
  if (one.foot) { const [w, h] = one.foot.map(n => Math.max(0.5, n * one.size)); return [box(one.x, one.y - h * 0.46, w, h)] }
  if (one.kind === 'fallen') return [box(one.x, one.y, one.r * 2, 0.6, one.turn)]
  return [round(one.x, one.y, Math.max(0.3, one.r ?? 0))]
}
// The outline to show about an object: its ground, or the two banks of a line.
export function around(thing) {
  const { line, width } = real(thing)
  if (!line || line.length < 2) return footprint(thing)
  const half = Math.max(0.2, (width && width < 4 && thing.kind !== 'river' ? width : 0.4) / 2), left = [], right = []
  line.forEach(([x, y], i) => {
    const [[a, b], [c, d]] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], far = Math.hypot(c - a, d - b) || 1, u = (b - d) / far * half, v = (c - a) / far * half
    left.push([x + u, y + v])
    right.push([x - u, y - v])
  })
  return [[...left, ...right.reverse()]]
}
export const middle = thing => {
  if (thing.x !== undefined) return [thing.x, thing.y]
  const [l, t, r, b] = bounds(footprint(thing).flat())
  return [(l + r) / 2, (t + b) / 2]
}

// ---- What is there -----------------------------------------------------------
const names = { fire: 'Campfire', log: 'Log seat', fallen: 'Fallen tree', rack: 'Weapon rack', boulder: 'Rock', cave: 'Cave mouth', wall: 'Wall', palisade: 'Stakes' }
export function label(thing, medium) {
  const said = thing.tool && toolOf(medium, thing.tool)?.label
  if (said) return said
  const { kind, tree } = thing
  const name = kind === 'tree' ? (tree === 'broadleaf' ? 'tree' : tree + ' tree') : names[kind] ?? kind.replace(/([A-Z])/g, ' $1').toLowerCase()
  return name[0].toUpperCase() + name.slice(1)
}

export const flatten = layouts => layouts.flat(Infinity).flatMap(one => one.things ?? [one])

// Whatever grew or stood where one has since drawn a road, a pool or a wall gives way.
// It is only left out of the picture, and comes back if the road is moved.
function clearings(placed, medium) {
  return placed.filter(thing => thing.points && toolOf(medium, thing.tool)?.clears).flatMap(thing => footprint(thing).map(ring => [ring, bounds(ring)]))
}
export function left(things, { removed, placed }, medium) {
  const cleared = clearings(placed, medium), gone = new Set(removed)
  return things.map((thing, index) => ({ thing, index, own: false })).filter(({ thing, index }) => {
    if (gone.has(index)) return false
    if (!cleared.length || thing.x === undefined) return true
    const room = (thing.r ?? 0.3) * (thing.kind === 'tree' ? 0.35 : 0.6)
    return !cleared.some(([ring, [l, t, r, b]]) => thing.x > l - room && thing.x < r + room && thing.y > t - room && thing.y < b + room
      && (inside(ring, thing.x, thing.y) || offEdge(ring, [thing.x, thing.y]) < room))
  })
}
export const edited = (things, edits, medium) => [...left(things, edits, medium).map(({ thing }) => thing), ...edits.placed.map(one => real(one))]

// Every object that can be picked up, with where it is kept. The ground of a generated
// scene, its roads and water, stays where it is. A building on a lot of a town is known by
// its lot, `at` a place, for the district that it belongs to builds it.
const runs = ['palisade', 'wall', 'bridge'], same = ([a, b], [c, d]) => a === c && b === d
export function objectsOf(things, edits, medium) {
  const empty = (edits.lots ?? []).filter(one => one.empty)
  return [
    ...left(things, edits, medium).filter(({ thing }) => thing.at ? !empty.some(({ at }) => same(at, thing.at)) : thing.x !== undefined || runs.includes(thing.kind))
      .map(one => one.thing.at ? { ...one, lot: one.thing } : one),
    ...edits.placed.map((thing, index) => ({ thing, index, own: true })),
  ]
}
// The topmost object at a place, in the order that `picture` draws them, or else the
// nearest within `slack` cells. Lines lie over areas, and small areas over large ones.
const height = ({ x, kind, points, shape, cells, link }) => link ? 5 : cells ? 0 : points ? (shape === 'area' ? 0 : 1) : x === undefined ? 1 : kind === 'tree' ? 4 : kind === 'roots' ? 2 : 3
const depth = thing => thing.x === undefined ? -extent(footprint(thing)[0]) : thing.x + thing.y
export function pick(objects, [x, y], slack = 0) {
  let best, near = slack
  for (const one of objects) {
    if (!footprint(one.thing).some(ring => inside(ring, x, y))) continue
    const above = best && (height(one.thing) - height(best.thing) || depth(one.thing) - depth(best.thing))
    if (!best || above >= 0) best = one
  }
  if (best && height(best.thing)) return best
  // A door or a stream is easier to reach over the floor or the land that it lies on.
  for (const one of objects) {
    if (best && !height(one.thing)) continue
    const off = Math.min(...footprint(one.thing).map(ring => offEdge(ring, [x, y])))
    if (off < near) [best, near] = [one, off]
  }
  return best
}

// ---- Changes -----------------------------------------------------------------
export const add = (edits, ...things) => ({ ...edits, placed: [...edits.placed, ...things] })
export function remove(edits, { own, index, lot }) {
  if (lot) return relet(edits, lot, { empty: true })
  return own ? { ...edits, placed: edits.placed.filter((_, i) => i !== index) } : { ...edits, removed: [...edits.removed, index] }
}
// A generated object that has been changed becomes one's own, and so outlives its layout.
export function replace(edits, { own, index, lot }, thing) {
  if (lot) return add(relet(edits, lot, { empty: true }), thing)
  return own ? { ...edits, placed: edits.placed.map((one, i) => i === index ? thing : one) } : add(remove(edits, { own, index }), thing)
}
// Another kind or name for a building of a generated town, found again by a place on its lot.
export function relet(edits, { at }, change) {
  const lots = edits.lots ?? [], old = lots.find(one => same(one.at, at))
  return { ...edits, lots: [...lots.filter(one => one !== old), { ...old, at, ...change }] }
}
export function moved(thing, dx, dy) {
  if (thing.cells) { const [x, y, w, h] = thing.cells; return { ...thing, cells: [x + Math.round(dx), y + Math.round(dy), w, h] } }
  if (thing.link) return { ...thing, link: { ...thing.link, x: thing.link.x + Math.round(dx), y: thing.link.y + Math.round(dy) } }
  if (thing.points) return { ...thing, points: thing.points.map(([x, y]) => [neat(x + dx), neat(y + dy)]) }
  const one = shifted(thing, neat(dx), neat(dy))
  if (one.outline?.length !== 4 || one.x === undefined) return one
  // A box is laid out anew, so that it is the very one that its place and size would give.
  const again = outlined(one, ...sizeOf(one))
  return again.outline.every((p, i) => p.every((n, k) => Math.abs(n - one.outline[i][k]) < 1e-6)) ? again : one
}
export const move = (edits, one, dx, dy) => replace(edits, one, moved(one.thing, dx, dy))
// A building taken off its lot, to stand by itself anywhere.
export function freed({ kind, x, y, w, d, turn, name, cover, seed = 1 }) {
  const tool = toolOf('town', kind) ? kind : 'house'
  return outlined({ tool, ...toolOf('town', tool).thing, x, y, turn, seed, ...(name && { name }), ...(cover && { cover }) }, w, d)
}
// Ground is laid in the order that it was put down: to the bottom of the pile, or the top.
export function order(edits, index, top) {
  const placed = edits.placed.toSpliced(index, 1), at = top ? placed.length : 0
  return { edits: { ...edits, placed: placed.toSpliced(at, 0, edits.placed[index]) }, index: at }
}

const outlined = (thing, w, d) => ({ ...thing, outline: box(thing.x, thing.y, w, d, thing.turn) })
// How wide and deep a thing is before it is turned, or its radius twice over.
export function sizeOf({ x, y, outline, turn = 0, w, d, r = 0.3, size }) {
  if (!outline) return [w ?? size ?? r * 2, d ?? size ?? r * 2]
  const [l, t, k, b] = bounds(laid(outline.map(([u, v]) => [u - x, v - y]), 0, 0, -turn))
  return [k - l, b - t].map(n => Math.round(n * 1e6) / 1e6)
}
export function turned(thing, turn) {
  turn = ((Math.round(turn) % 360) + 360) % 360
  return thing.outline ? outlined({ ...thing, turn }, ...sizeOf(thing)) : { ...thing, turn }
}
const limited = (n, low, high) => Math.round(Math.min(high, Math.max(low, n)) * 100) / 100
// Larger or smaller by a factor, with its shape kept.
export function scaled(thing, k, [least, most] = [0.1, 6]) {
  const [w, d] = sizeOf(thing), factor = limited(Math.max(w, d) * k, least, most) / Math.max(w, d), next = { ...thing }
  for (const key of ['r', 'w', 'd', 'size', 'length']) if (typeof next[key] === 'number') next[key] = Math.round(next[key] * factor * 1000) / 1000
  return thing.outline ? outlined(next, w * factor, d * factor) : next
}
// One corner of a line or an area somewhere else, a new one put in, or one taken out.
export const reshaped = (thing, at, point) => ({ ...thing, points: thing.points.map((p, i) => i === at ? point : p) })
export const split = (thing, at, point) => ({ ...thing, points: thing.points.toSpliced(at + 1, 0, point) })
export const least = ({ shape }) => shape === 'area' ? 3 : 2
export const cut = (thing, at) => thing.points.length > least(thing) ? { ...thing, points: thing.points.toSpliced(at, 1) } : thing

// A pinned object stays through a new seed. One's own are pinned until they are let go,
// and a district or a wood keeps the seed that it had.
export const seeded = (medium, thing) => !!toolOf(medium, thing.tool)?.seeded
export const pinned = ({ own, thing }, medium) => seeded(medium, thing) ? thing.fixed !== undefined : own && !thing.loose
export function pin(edits, one, on, medium, seed) {
  const { loose, fixed, ...thing } = one.thing
  if (seeded(medium, thing)) return replace(edits, one, on ? { ...thing, fixed: seed } : thing)
  return replace(edits, one, on ? thing : { ...thing, loose: true })
}
// A new layout is worked out round everything that is pinned. Deleted buildings come back,
// but those with a name or a kind of their own are looked for again.
export function carried({ placed, lots = [] }, medium) {
  const stay = placed.filter(thing => !thing.loose)
  return { keep: stay.filter(thing => !toolOf(medium, thing.tool)?.flat).flatMap(footprint), removed: [], placed: stay, lots: lots.filter(({ empty }) => !empty) }
}

// ---- New things --------------------------------------------------------------
export function create(medium, name, x, y, seed) {
  const { thing, size } = toolOf(medium, name)
  const one = { tool: name, ...thing, x: neat(x), y: neat(y), seed }
  return size ? outlined(one, ...size) : one
}
// Through some points, or round them. A stroke drawn by hand is pared down to what shapes it.
export function drawn(medium, name, points, seed, stroke = false) {
  const { thing, shape } = toolOf(medium, name), closed = shape === 'area'
  if (stroke) points = plain(closed && points.length > 3 ? points.slice(0, -1) : points, 0.12, closed && points.length > 4)
  points = points.filter(([x, y], i) => !i || Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) > 0.05)
  if (points.length < least({ shape })) return
  if (closed && extent(points) < 0.15) return
  return { tool: name, ...thing, shape, points: points.map(p => p.map(neat)), seed }
}

// Things strewn by a brush, `reach` cells to each side of it. Each keeps its distance from
// those already `there` that are about its own size, so that ferns grow under the trees,
// and thick says how close together they stand, from 0 to 1.
const reaches = thing => Math.max(...sizeOf(thing)) / 2
export function strew(medium, name, [x, y], reach, thick, there, luck = Math.random) {
  const tool = toolOf(medium, name), found = [], near = there.filter(one => one.x !== undefined && Math.hypot(one.x - x, one.y - y) < reach + 4)
  const close = 1.9 - thick * 1.25
  for (let i = 0; i < 14; i++) {
    const a = luck() * Math.PI * 2, far = Math.sqrt(luck()) * reach, kind = tool.mix ? tool.mix[Math.floor(luck() * tool.mix.length)] : name
    const spot = create(medium, kind, x + Math.cos(a) * far, y + Math.sin(a) * far, Math.floor(luck() * 1e9) + 1)
    let one = scaled(spot, 0.75 + luck() * 0.5)
    if (one.turn !== undefined && toolOf(medium, kind).spins) one = turned(one, luck() * 360)
    const wide = reaches(one)
    if ([...near, ...found].every(other => reaches(other) < wide * 0.45 || reaches(other) > wide * 3 || Math.hypot(other.x - one.x, other.y - one.y) > (wide + reaches(other)) * close)) found.push(one)
  }
  return found
}
// What a rubber of so many cells passes over. Ground is left alone.
export const rubbed = (objects, [x, y], reach) => objects.filter(({ thing }) => thing.x !== undefined && Math.hypot(thing.x - x, thing.y - y) < reach + Math.min(0.3, thing.r ?? 0.3))
export function wipe(edits, found) {
  const own = new Set(found.filter(one => one.own).map(one => one.index))
  return { ...edits, placed: edits.placed.filter((_, i) => !own.has(i)), removed: [...edits.removed, ...found.filter(one => !one.own && !one.lot).map(one => one.index)] }
}

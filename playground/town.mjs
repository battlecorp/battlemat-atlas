// Towns from the pieces that one draws: districts, roads, water, walls and buildings. Each
// piece goes round whatever was put in its way, so a road drawn through a district becomes
// one of its streets, and a temple set down in it has the houses stand back. They are all
// made by the `library` that it is given, which can be one that keeps an account of it.
import { crossing, meetings, middleOf, neat } from './shapes.mjs'
import * as atlas from '@battlecorp/battlemat-atlas/atlas'
import * as core from '@battlecorp/battlemat-atlas/core'
import * as town from '@battlecorp/battlemat-atlas/town'
import { lettered } from './lettering.mjs'
import { real, sizeOf } from './edit.mjs'

const houses = ['house', 'shop', 'tavern', 'temple', 'townHall', 'guildhall', 'warehouse', 'barn']
const greensOf = ({ fields, orchard, garden, graveyard, trees }) => ({ fields, orchard, garden: (area, { of, ...set }) => garden(area, { kind: of, ...set }), graveyard, trees: (area, { of, ...set }) => trees(area, { kind: of, ...set }) })
const between = ([[x, y], [u, v]]) => ({ x: neat((x + u) / 2), y: neat((y + v) / 2), turn: neat(Math.atan2(v - y, u - x) * 180 / Math.PI), length: neat(Math.hypot(u - x, v - y)) })

// Changes to single lots, for the districts that have a lot there. A new seed can leave
// none at the place, and then the change waits for one.
const inside = (area, [x, y]) => { let odd = false; for (let i = 0, j = area.length - 1; i < area.length; j = i++) { const [a, b] = area[i], [c, d] = area[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) odd = !odd } return odd }
export const changing = lots => ({
  // A district or a block, built twice where something on it was changed.
  relet(make) {
    const plain = make([])
    const change = (lots ?? []).filter(({ at }) => plain.lots.some(({ outline }) => inside(outline, at))).map(({ cover, name, ...one }) => ({ ...one, ...(cover && { cover }), ...(name && { name }) }))
    return change.length ? make(change) : plain
  },
})

// The parts for `townMap`. What cannot be drawn is left out and counted in `failed`.
export function townOf(placed, { seed = 1, lots, library = { atlas, core, town } } = {}) {
  const { atlas, core, town } = library, greens = greensOf(town)
  const { district, village, castle, street, canal, water, wall, moat, plaza, market, bridge, tree, farm, windmill, watermill, turret, well, fountain, monument, haystack, quay, pier, crane, ship, boat } = town
  const pieces = placed.map(one => ({ ...real(one, core.smooth), seed: (one.seed ?? 1) % 9973 + (one.fixed ?? seed) })), { relet } = changing(lots)
  const all = kind => pieces.filter(one => one.kind === kind), parts = new Map(), failed = []
  const make = (one, build) => { try { const made = build(); parts.set(one, made); return made } catch { failed.push(one) } }

  // What the rest must go round comes first.
  for (const one of all('canal')) make(one, () => canal(one.line, { width: one.width, banks: one.banks, seed: one.seed }))
  for (const one of all('water')) make(one, () => water(one.area, { seed: one.seed }))
  for (const one of all('street')) make(one, () => street(one.line, { kind: one.laid, width: one.width, seed: one.seed }))
  for (const one of all('quay')) make(one, () => quay(one.line, { width: one.width, side: +one.side, seed: one.seed }))
  for (const one of pieces) {
    const { kind, x, y, turn = 0, seed } = one, [w, d] = one.outline ? sizeOf(one) : [], look = { turn, seed, ...(w && { w, d }), ...(one.cover && { cover: one.cover }), ...(one.name && { name: one.name }) }
    if (houses.includes(kind)) make(one, () => town[kind](x, y, look))
    if (kind === 'farm') make(one, () => farm(x, y, look))
    if (kind === 'watermill') make(one, () => watermill(x, y, look))
  }
  const roads = all('street').filter(one => parts.has(one)).map(one => ({ line: parts.get(one).course, width: one.width, kind: 'street' }))
  const standing = pieces.filter(one => houses.includes(one.kind) && parts.has(one)).map(one => parts.get(one))
  const wet = [...all('canal').map(one => ({ line: one.line, width: one.width + 0.3 })), ...all('water').map(one => one.area)]
  const squares = all('plaza').filter(one => one.laid !== 'grass').map(one => one.area)
  const reserved = [...pieces.filter(one => one.area && (greens[one.kind] || (one.kind === 'plaza' && one.laid === 'grass') || one.kind === 'castle')).map(one => one.area),
    ...pieces.filter(one => ['farm', 'watermill'].includes(one.kind)).map(one => one.outline), ...pieces.filter(one => ['windmill', 'tower', 'fountain', 'well', 'monument'].includes(one.kind)).map(({ x, y, r }) => ({ x, y, r: r + 0.15 })),
    ...all('ramparts').map(one => ({ line: [...one.area, one.area[0]], width: 0.9 })), ...all('wall').map(one => ({ line: one.line, width: 0.6 }))]
  const quarters = pieces.filter(one => ['district', 'village'].includes(one.kind))
  for (const [i, one] of quarters.entries()) {
    // The later of two that overlap is the one on top.
    const clear = [...wet, ...reserved, ...quarters.slice(i + 1).map(other => other.area)], crossing = roads.filter(({ line }) => line.some(p => inside(one.area, p)) || meetings([...one.area, one.area[0]], line).length)
    const { density, wealth, seed } = one
    if (one.kind === 'village') make(one, () => village(one.area, { lanes: crossing, density, wealth, green: one.green, farmed: one.farmed, keep: standing, clear: [...clear, ...squares], seed }))
    else make(one, () => relet(change => district(one.area, { streets: crossing.length ? crossing : one.streets, lanes: one.streets === 'grid' ? 'grid' : 'medieval', density, wealth, trade: one.trade, paved: one.paved, edges: one.edges, squares, keep: standing, clear, change, seed })))
  }
  for (const one of all('castle')) make(one, () => castle(one.area, { ways: roads, style: one.style, density: one.density, ditch: one.ditch, clear: wet, seed: one.seed }))

  const order = []
  const put = (...kinds) => { for (const one of pieces) if (kinds.includes(one.kind) && parts.has(one)) order.push(parts.get(one)) }
  for (const one of pieces) {
    const { kind, x, y, r, turn = 0, seed } = one
    if (greens[kind]) make(one, () => greens[kind](one.area, { seed, ...(one.of && { of: one.of }) }))
    if (kind === 'plaza') make(one, () => [plaza(one.area, { kind: one.laid, seed }), one.stalls && market(one.area, { seed, clear: pieces.filter(other => ['fountain', 'well', 'monument'].includes(other.kind)).map(other => ({ x: other.x, y: other.y, r: other.r + 0.3 })) })].filter(Boolean))
    if (kind === 'ramparts') make(one, () => [...one.moat ? [moat(one.area)] : [], wall(one.area, { closed: true, towers: one.towers, gates: roads, cover: one.towers === 'bastion' ? false : 'slate' })])
    if (kind === 'wall') make(one, () => wall(one.line, { towers: one.towers, gates: roads }))
    if (kind === 'tree') make(one, () => tree(x, y, r, { kind: one.of, seed }))
    if (kind === 'windmill') make(one, () => windmill(x, y, { turn }))
    if (kind === 'tower') make(one, () => turret(x, y, r, { kind: one.of, turn, ...(one.cover && { cover: one.cover }) }))
    if (kind === 'well') make(one, () => well(x, y))
    if (kind === 'fountain') make(one, () => fountain(x, y, r))
    if (kind === 'monument') make(one, () => monument(x, y, { turn }))
    if (kind === 'haystack') make(one, () => haystack(x, y, r))
    if (kind === 'crane') make(one, () => crane(x, y, turn))
    if (kind === 'ship') make(one, () => ship(x, y, turn, { length: sizeOf(one)[0], sails: one.sails || false, seed }))
    if (kind === 'boat') make(one, () => boat(x, y, turn))
    if (kind === 'pier') make(one, () => { const { turn, length } = between(one.line); return pier(...one.line[0], turn, { length, width: one.width }) })
    if (kind === 'bridge') make(one, () => { const { x, y, turn, length } = between(one.line); return bridge(x, y, turn, { length, width: one.width, kind: one.of, houses: !!one.houses && one.of !== 'timber', seed }) })
  }
  const moats = all('ramparts').filter(one => one.moat && parts.has(one)).map(one => ({ course: parts.get(one)[0].course, width: 0.8 })), ditches = all('castle').filter(one => parts.get(one)?.ditch?.course).map(one => ({ course: parts.get(one).ditch.course, width: 0.8 }))
  put('street', ...Object.keys(greens), 'village', 'district', 'plaza', 'castle')
  // Water runs on through a district, over the paving of its streets and yards.
  const pools = pieces.filter(one => ['water', 'canal'].includes(one.kind) && parts.has(one)).map(one => parts.get(one)), laidOut = layer => pools.map(one => one[layer] ?? '').join('')
  if (pools.length) order.push({ ground: laidOut('banks') + laidOut('water') + laidOut('ground'), clear: pools.flatMap(one => one.clear ?? []) })
  put('quay', 'ramparts', 'wall', ...houses, 'farm', 'watermill', 'windmill', 'tower', 'tree', 'well', 'fountain', 'monument', 'haystack')
  // A road goes over the water that it comes to, unless there is a bridge there already.
  const spans = all('bridge').map(one => between(one.line))
  const brooks = [...all('canal').filter(one => parts.has(one)).map(one => ({ course: parts.get(one).course, width: one.width })), ...moats, ...ditches]
  for (const road of roads) for (const brook of brooks) {
    for (const at of meetings(road.line, brook.course)) {
      if (spans.some(one => Math.hypot(one.x - at[0], one.y - at[1]) < Math.max(1, one.length / 2))) continue
      const near = crossing(road.line, brook.course, at)
      order.push(bridge(...near, { length: brook.width + 0.55, width: road.width * 1.05, kind: road.width < 0.55 ? 'timber' : 'stone' }))
    }
  }
  put('bridge', 'pier', 'crane', 'ship', 'boat')
  const names = pieces.flatMap(one => {
    if (!one.name || ['label', 'title'].includes(one.kind)) return []
    const course = ['street', 'canal', 'quay'].includes(one.kind) && parts.get(one)?.course
    if (course) return [{ kind: 'label', hand: one.kind === 'canal' ? 'water' : 'note', text: one.name, line: course, scale: one.kind === 'canal' ? 1 : 1.1 }]
    const big = ['district', 'village', 'castle'].includes(one.kind), [x, y] = one.x === undefined ? middleOf(one.area ?? one.line) : [one.x, one.y + (one.outline ? sizeOf(one)[1] / 2 : one.r ?? 0.3) + 0.45]
    return [{ kind: 'label', hand: big ? 'region' : 'note', text: one.name, x, y, scale: big ? 0.8 : 1.1 }]
  })
  // So has a building on a lot that was given one.
  for (const { at: [x, y], name, empty } of lots ?? []) if (name && !empty) names.push({ kind: 'label', hand: 'note', text: name, x, y: y + 1, scale: 1.1 })
  for (const one of [...pieces.filter(({ kind }) => ['label', 'title', 'rose', 'scale'].includes(kind)), ...names]) { const made = make(one, () => lettered(one, 30, 'Feet', atlas)); if (made) order.push(made) }
  return { parts: order, failed: failed.length, lots: lotsOf([...parts.values()]) }
}

// The buildings on the lots of some districts, as things that can be picked up. Each has
// the size and the turn to be built again by itself.
export function lotsOf(parts) {
  return parts.flat(Infinity).filter(one => one?.lots && one.buildings).flatMap(({ lots, buildings }) => lots.flatMap(({ outline }) => {
    const at = middleOf(outline), one = buildings.find(({ outline }) => inside(outline, at))
    if (!one) return []
    const [a, b, c, d] = one.lot, [x, y] = middleOf(one.lot), far = ([x, y], [u, v]) => Math.hypot(u - x, v - y)
    return [{ kind: one.kind, outline: one.outline, x, y, at, w: (far(a, b) + far(c, d)) / 2, d: (far(a, d) + far(b, c)) / 2,
      turn: Math.atan2(a[1] - b[1], a[0] - b[0]) * 180 / Math.PI, seed: Math.abs(Math.round(one.seed)) || 1, cover: one.cover, ...(one.name && { name: one.name }) }]
  }))
}

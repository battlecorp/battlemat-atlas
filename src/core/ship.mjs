// How a ship is laid out, for every style to draw the same one: her outline, and each of
// her decks with what stands on it.
//
//   const brig = shipOf({ style: 'brig', seed: 3 })
//   scene(moved(brig, 12, 8, -20))                           under sail: her upper deck and rigging
//   scene(brig.decks.map((deck, i) => moved(deck, 12, 5 + i * 7)))     her decks, one below another
//
// Before she is turned she lies along x with her bow to the east, about her own middle, in
// cells. Port is to the north of her then, and starboard to the south.
import { box, centre, common, groundOf, holds, overlap, severed, within, hull as wrapped } from './polygon.mjs'
import { bounds } from './geometry.mjs'
import { hash, seedAt } from './random.mjs'
import { site, chosen, moved } from './compose.mjs'
import { blob } from './wilds.mjs'
import { flotsamOf } from './sea.mjs'

// How broad a hull is so far along her, from 0 at the stern to 1 at the bow, as
// a part of her beam.
export const breadthAt = (t, { stern = 0.6, fullest = 0.42, entry = 2.3 } = {}) => (t < fullest ? stern + (1 - stern) * Math.sin((Math.max(0, t) / fullest) * (Math.PI / 2)) : (1 - Math.min(1, (t - fullest) / (1 - fullest)) ** entry) ** 0.72)

// The outline of a hull from above, clockwise from her port quarter. stern is how
// broad she is there for her beam, fullest how far along she is broadest, and
// entry how bluff her bow is: near 1 it is fine, and past 2 it is full.
export function hullOf(length, beam, { points = 18, ...lines } = {}) {
  // Points crowd to the bow, where she turns fastest.
  const ts = Array.from({ length: points + 1 }, (_, i) => Math.sin((i / points) * (Math.PI / 2))), side = ts.map((t) => [(t - 0.5) * length, -(beam / 2) * breadthAt(t, lines)])
  return [...side, ...side.slice(0, -1).reverse().map(([x, y]) => [x, -y])]
}

// ---- What kinds there are --------------------------------------------------------
// Where things are along each kind of ship, from 0 at the stern to 1 at the bow. aft and
// fore are where her raised decks end. hatch is the way down for cargo, and ways are the
// ladders, the first from the upper deck. A ship with a lower deck has her cabin there,
// and one without has it in the hold.
export const SHIPS = {
  sloop: { length: 12, beam: 4, lines: { stern: 0.62, fullest: 0.45, entry: 1.9 }, masts: [0.6], aft: 0.23, helm: 0.12, capstan: 0.79, hatch: 0.42, ways: [0.42], guns: 2, lower: false, rig: 'gaff' },
  cog: { length: 15, beam: 5.4, lines: { stern: 0.7, fullest: 0.5, entry: 2.4 }, masts: [0.5], aft: 0.25, fore: 0.85, helm: 0.13, capstan: 0.36, hatch: 0.63, ways: [0.63], guns: 0, lower: false, rig: 'square' },
  brig: { length: 20, beam: 5.8, lines: { stern: 0.62, fullest: 0.44, entry: 2.2 }, masts: [0.42, 0.72], aft: 0.24, fore: 0.83, helm: 0.13, capstan: 0.34, hatch: 0.57, ways: [0.65, 0.49], guns: 4, lower: true, gunned: ['upper'], rig: 'square' },
  galleon: { length: 28, beam: 7.8, lines: { stern: 0.6, fullest: 0.42, entry: 2.3 }, masts: [0.17, 0.46, 0.74], aft: 0.29, fore: 0.82, helm: 0.24, capstan: 0.38, hatch: 0.585, ways: [0.655, 0.505], guns: 6, lower: true, gunned: ['upper', 'lower'], rig: 'square' },
}
const SAILS = ['furled', 'set', 'none'], RAIL = 0.26, GOODS = { crate: 4, barrel: 4, sack: 3, chest: 0.5 }
// What is not made fast to her.
const LOOSE = ['crate', 'barrel', 'sack', 'chest', 'coil', 'stool', 'hammock', 'hole']

// ---- A ship ----------------------------------------------------------------------
// A ship. style is one of SHIPS, and length and beam make her larger or smaller. guns is how
// many she has on a side of each gun deck, or as many of them as there is room for, and
// sails are furled, set or none. She lies about
// 0, 0 unless x, y and turn say where, as `moved` takes them.
//
//   cargo      how full her hold is, from 0 to 1. More of it only adds
//   crew       how many hammocks are slung, the same way
//   condition  1 for sound. Below that her masts come down and her planks give way, and
//              below a third she is in two. Worse only breaks
//
// Gives { style, length, beam, outline, hulls, decks, links, broken, things }. Each of the
// decks is a layout of its own, { name, level, outline, floor, rooms, things }, from the
// upper one down. rooms are { name, area, at }, and links the ladders between decks,
// { from, to, x, y }. hulls is her outline, or two if she is broken. Her own things are
// those of the upper deck.
export function shipOf({ style = 'brig', x = 0, y = 0, turn = 0, length, beam, guns, sails = 'furled', cargo = 0.7, crew = 0.7, condition = 1, seed = 1 } = {}) {
  const set = SHIPS[style]
  if (!set) throw new Error(`there is no such ship as ${style}: choose from ${Object.keys(SHIPS).join(', ')}`)
  if (!SAILS.includes(sails)) throw new Error(`there are no such sails as ${sails}: choose from ${SAILS.join(', ')}`)
  const L = length ?? set.length, B = beam ?? (set.beam / set.length) * L, scale = L / set.length, X = (t) => (t - 0.5) * L, each = guns ?? Math.max(0, Math.round(set.guns * scale)), fate = (i, s) => hash(i, s, seed * 19 + 3), sound = Math.max(0, Math.min(1, condition))
  const least = Math.floor(set.length * 0.7), narrow = 2.6
  if (!(L >= least) || !(B >= narrow)) throw new RangeError(`a ${style} has to be at least ${least} cells long and ${narrow} across`)

  // One deck, as long and as broad as it is for her whole hull there.
  const deck = (name, level, long, broad) => {
    const l = L * long - RAIL * 2, b = B * broad - RAIL * 2, floor = hullOf(l, b, set.lines), outline = hullOf(L * long, B * broad, set.lines), on = site(floor, { seed }), things = [{ kind: 'hull', outline, floor, level, turn: 0, seed: seed * 7 - level }], rooms = []
    const side = (u) => (b / 2) * breadthAt(u / l + 0.5, set.lines)
    // Whether something round has room for all of it, clear of her side.
    const fits = (u, v, r, gap = 0) => u - r > -l / 2 && u + r < l / 2 && Math.min(side(u - r), side(u + r)) - Math.abs(v) > r && on.free([u, v], r + gap)
    const put = (thing, taken = thing) => { on.take(taken); const [u, v] = thing.x === undefined ? (thing.line ?? thing.area)[0] : [thing.x, thing.y]; things.push({ seed: seedAt(u, v, seed), ...thing }) }
    // Something square, w across and d deep, if there is room for it.
    const stand = (kind, u, v, w, d, facing = 0, more = {}, room = 0.04) => { const outline = box(u, v, w, d, facing); if (!on.free(outline, room)) return false; put({ kind, x: u, y: v, w, d, r: Math.min(w, d) / 2, turn: facing, outline, ...more }); return true }
    // The part of the deck from one place along it to another, port or starboard.
    const part = (from, to, low = -B, high = B) => common(floor, [[from, low], [to, low], [to, high], [from, high]])
    const room = (name, from, to, low = -B, high = B) => { const area = part(from, to, low, high), u = (Math.max(from, -l / 2) + Math.min(to, l / 2)) / 2, s = side(u); if (area?.length > 2) rooms.push({ name, area, at: [u, (Math.max(low, -s) + Math.min(high, s)) / 2] }) }
    // A wall across her, with a door in it a way out from the middle, or none.
    const wall = (u, door = 0, w = 0.9) => { const s = side(u), run = (a, b) => { if (b - a > 0.15) put({ kind: 'bulkhead', line: [[u, a], [u, b]], width: 0.16 }) }; if (door === false) return run(-s, s); run(-s, door - w / 2); run(door + w / 2, s); put({ kind: 'door', x: u, y: door, w, d: 0.16, turn: 90, outline: box(u, door, w, 0.16, 90) }, { x: u, y: door, r: 0.6 }) }
    return { name, level, outline, floor, rooms, things, on, side, fits, put, stand, part, room, wall, l, b, from: -l / 2, to: l / 2 }
  }

  // Which masts still stand, and how those lie that do not.
  const masts = set.masts.map((t, i) => { const down = fate(i, 1) > sound * 1.25, way = (fate(i, 2) < 0.5 ? 1 : -1) * (62 + fate(i, 3) * 60), main = set.masts.length < 3 ? i === 0 : i === 1; return { x: X(t), i, down, way, main, r: Math.min(0.36, B * (main ? 0.05 : 0.042)), mizzen: set.masts.length > 2 && i === 0 } })
  // Her ladders keep clear of them.
  const ways = set.ways.map((t) => masts.reduce((u, mast) => { const clear = 0.62 + mast.r * 1.15; return Math.abs(u - mast.x) < clear ? mast.x + Math.sign(u - mast.x) * clear : u }, X(t)))
  // A small ship has lighter guns.
  const hatch = { w: B * 0.26, d: L * 0.075 }, size = Math.max(0.6, Math.min(1, B / 5.4)), gun = { w: 0.66 * size, d: 1.34 * size }
  // Guns in pairs across from each other, spread along a deck. Each pair goes to the nearest
  // place that has room for both, and for them to run back.
  const cannon = (one, from, to) => {
    const pairs = [], out = (u) => Math.min(one.side(u - gun.w / 2), one.side(u + gun.w / 2)) - 0.03 - gun.d / 2
    // On the upper deck they stand clear of the yards, which hang just before the masts.
    const under = (u) => !one.level && set.rig === 'square' && masts.some(({ x, mizzen }) => !mizzen && u > x - 0.29 && u < x + 0.84)
    const fits = (u) => u >= from && u <= to && !under(u) && out(u) - gun.d / 2 > 0.3 && pairs.every((other) => Math.abs(other - u) > gun.w + 0.3) && [-1, 1].every((s) => one.on.free(box(u, s * (out(u) - 0.17), gun.w, gun.d + 0.34), 0.04))
    for (let i = 0; i < each; i++) {
      const wanted = each > 1 ? from + ((to - from) * i) / (each - 1) : (from + to) / 2, u = Array.from({ length: Math.ceil((to - from) / 0.05) }, (_, k) => wanted + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.1).find(fits)
      if (u !== undefined) { pairs.push(u); for (const s of [-1, 1]) one.stand('cannon', u, s * out(u), gun.w, gun.d, s < 0 ? 180 : 0, { size }) }
    }
  }

  // ---- The upper deck, with all that is over it ----
  const upper = deck('Upper deck', 0, 1, 1), aloft = { things: [] }, lines = [], ladders = []
  const castles = [[set.aft, 'Quarterdeck', -1], [set.fore, 'Forecastle', 1]].filter(([t]) => t), steps = []
  for (const [t, name, way] of castles) {
    const u = X(t), s = upper.side(u), w = Math.min(0.9, s * 0.5), v = Math.min(s - w / 2 - 0.12, Math.max(0.5 + w / 2, s * 0.6)), area = way < 0 ? upper.part(-L, u) : upper.part(u, L), rails = [[-s, -v - w / 2], [-v + w / 2, v - w / 2], [v + w / 2, s]].filter(([a, b]) => b - a > 0.1).map(([a, b]) => [[u, a], [u, b]])
    upper.things.push({ kind: 'castle', area, turn: 0, rails, seed: seed * 7 + way })
    way < 0 ? upper.room(name, -L, u) : upper.room(name, u, L)
    for (const k of [-1, 1]) steps.push({ kind: 'steps', x: u - way * 0.5, y: k * v, w, d: 1, r: w / 2, turn: way < 0 ? -90 : 90, outline: box(u - way * 0.5, k * v, w, 1, 90) })
    steps.push(...rails.map((line) => ({ line, width: 0.3 })))
  }
  steps.forEach((one) => (one.kind ? upper.put(one) : upper.on.take(one)))
  const waist = [X(set.aft), set.fore ? X(set.fore) : upper.to - L * 0.12]
  upper.room('Waist', ...waist)
  const small = !set.lower, state = small ? 'open' : 'grate'
  upper.put({ kind: 'hatch', x: small ? ways[0] : X(set.hatch), y: 0, ...(small ? { w: 0.9, d: 1.2 } : hatch), r: hatch.w / 2, turn: 90, state, ...(small ? { to: 1 } : {}), outline: box(small ? ways[0] : X(set.hatch), 0, small ? 0.9 : hatch.w, small ? 1.2 : hatch.d, 90) })
  if (!small) upper.put({ kind: 'hatch', x: ways[0], y: 0, w: 0.9, d: 1.2, r: 0.45, turn: 90, state: 'open', to: 1, outline: box(ways[0], 0, 0.9, 1.2, 90) })
  for (const { x: u, r, down } of masts) upper.put({ kind: 'mast', x: u, y: 0, r, state: down ? 'broken' : 'standing', tall: down ? 0.6 : 9 }, { x: u, y: 0, r: r + 0.12 })
  upper.put({ kind: 'helm', x: X(set.helm), y: 0, r: 0.45, w: 0.95, d: 0.5, turn: -90, outline: box(X(set.helm), 0, 0.95, 0.5, 90) })
  upper.put({ kind: 'capstan', x: X(set.capstan), y: 0, r: Math.min(0.5, B * 0.085) })
  // The guns leave room at the foot of the steps.
  if (each && (!set.gunned || set.gunned.includes('upper'))) cannon(upper, waist[0] + 2, waist[1] - (set.fore ? 2 : 1.2))
  // Her boat lies beside the hatch, if she is broad enough for people to pass it.
  if (B > 7) upper.stand('skiff', X(set.hatch), -(hatch.w / 2 + 0.53), 0.96, 3, 90)
  for (const s of [-1, 1]) for (const { x: u, r } of masts) if (upper.on.free([u - 0.5, s * (r + 0.42)], 0.2)) upper.put({ kind: 'coil', x: u - 0.5, y: s * (r + 0.42), r: 0.2 })
  for (const thing of upper.on.strew(0.8, (luck) => ({ kind: chosen({ barrel: 3, crate: 2, coil: 3, sack: 1 }, luck()), r: 0.26, turn: luck() * 30 - 15 }), { share: (u, v) => (upper.side(u) - Math.abs(v) < 0.7 && u > waist[0] ? 0.16 + cargo * 0.3 : 0), salt: 3 })) if (upper.fits(thing.x, thing.y, thing.r)) upper.put(thing)
  const quarter = upper.side(upper.from + 0.4)
  upper.things.push({ kind: 'lantern', x: -L / 2 + 0.05, y: 0, r: 0.17, lit: sound > 0.5, tall: 0, light: { radius: 5, height: 2.6 }, seed })
  for (const s of [-1, 1]) if (fate(s + 2, 4) < 0.35 + sound) upper.things.push({ kind: 'anchor', x: X(0.87), y: s * (upper.side(X(0.87)) + RAIL + 0.2), r: Math.min(0.75, B * 0.11), turn: s * -90, seed })
  upper.things.push({ kind: 'spar', line: [[X(0.94), 0], [L / 2 + L * 0.15 * (0.45 + 0.55 * Math.min(1, sound * 1.6)), 0]], width: B * 0.05, seed })
  // Her masts, yards and rigging are over all of that.
  const end = [L / 2 + L * 0.145, 0]
  for (const { x: u, i, down, way: falls, main, mizzen, r } of masts) {
    const tall = B * (main ? 1.45 : 1.2), s = upper.side(u) + RAIL * 0.6, canvas = { seed: seed * 11 + i, torn: Math.max(0, 0.85 - sound), sail: sails }
    if (down) {
      // She takes her yard with her as she goes over the side.
      const a = (falls * Math.PI) / 180, on = (far, off = 0) => [u + Math.cos(a) * far - Math.sin(a) * off, Math.sin(a) * far + Math.cos(a) * off], half = B * 0.5
      aloft.things.push({ kind: 'spar', at: [u, 0], line: [on(r + 0.12), on(tall)], width: r * 1.7, broken: true, seed: seed * 5 + i }, { kind: 'yard', at: [u, 0], line: [on(tall * 0.62 - 0.3, -half), on(tall * 0.62 + 0.4, half)], width: r * 0.9, down: true, ...canvas, sail: sails === 'none' ? 'none' : 'furled', torn: 1 })
      continue
    }
    for (const k of [-1, 1]) ladders.push([[u - 0.85, k * s], [u + 0.15, k * s], [u, k * r]])
    const next = masts.find((one) => one.i === i + 1 && !one.down)
    if (sound > 0.45) { lines.push([[u, 0], next ? [next.x, 0] : end]); if (i === 0) for (const k of [-1, 1]) lines.push([[u, 0], [upper.from + 0.3, k * quarter * 0.9]]) }
    if (set.rig === 'gaff') {
      // One long sail behind the mast and one before it, both in line with her.
      aloft.things.push({ kind: 'yard', line: [[u - 0.1, 0], [upper.from - 0.2, sails === 'set' ? 0.9 : 0.12]], width: r, belly: -0.55, ...canvas }, { kind: 'yard', line: [[end[0] - 0.4, 0], [u + 0.3, sails === 'set' ? 0.4 : 0.06]], width: 0.05, belly: -0.5, ...canvas, seed: canvas.seed + 7 })
    } else if (mizzen) aloft.things.push({ kind: 'yard', line: [[u + B * 0.26, -B * 0.16], [u - B * 0.3, B * 0.24]], width: r * 0.8, belly: 0.5, ...canvas })
    else for (const [k, half] of [[0, B * (main ? 0.68 : 0.6)], [1, B * (main ? 0.46 : 0.4)]]) if (!k || set.length > 16) aloft.things.push({ kind: 'yard', line: [[u + 0.12 + k * 0.2, half], [u + 0.12 + k * 0.2, -half]], width: r * (0.95 - k * 0.2), belly: 1.15 - k * 0.25, ...canvas, seed: canvas.seed + k * 5 })
  }
  if (lines.length || ladders.length) aloft.things.unshift({ kind: 'rigging', lines, ladders, seed })

  // ---- The lower deck ----
  const decks = [upper], links = [], post = (one) => {
    // Her masts go down through every deck, and there is a lantern on each.
    for (const { x: u, r } of masts) if (u > one.from + 0.4 && u < one.to - 0.4) { one.put({ kind: 'post', x: u, y: 0, r: r * 1.15 }, { x: u, y: 0, r: r * 1.5 }); one.things.push({ kind: 'lantern', x: u, y: 0, r: 0.13, lit: sound > 0.4, tall: 0, seed }) }
  }, down = (one, u, to) => one.put({ kind: 'hatch', x: u, y: 0, w: 0.9, d: 1.2, r: 0.45, turn: 90, state: 'open', to, outline: box(u, 0, 0.9, 1.2, 90) }), up = (one, u, to) => one.put({ kind: 'ladder', x: u, y: 0, w: 0.9, d: 1.2, r: 0.45, turn: 90, to, outline: box(u, 0, 0.9, 1.2, 90) })
  // The best of her cabins, from the stern to a wall.
  const cabin = (one, to) => {
    const { from, side, stand, room } = one, long = to - from, s = side(from + long / 2), [w, d] = long > 3 ? [0.9, 1.9] : [0.72, 1.7], berth = from + Math.min(long - d / 2 - 0.25, d / 2 + 0.5), roomy = s > 1.7
    one.things.push({ kind: 'panes', line: [[from, -side(from) * 0.82], [from, side(from) * 0.82]], width: 0.12, seed })
    stand('bunk', berth, -(side(berth - d / 2) - w / 2 - 0.05), w, d, 90)
    // The table stands in what is left beside it.
    const u = from + (roomy ? Math.min(1.25, long * 0.4) : long * 0.6), low = 0.17 - (side(berth - d / 2) - w - 0.05), high = side(u - 0.45) - 0.18, broad = Math.min(1.9, high - low), v = Math.max(low + broad / 2, Math.min(high - broad / 2, 0.1))
    stand('table', u, v, broad, 0.85, 90, { laid: 'charts' })
    if (roomy) stand('stool', u + 0.75, v, 0.4, 0.4)
    stand('chest', from + long * 0.62, side(from + long * 0.62) - 0.45, 0.8, 0.55, 0)
    room('Cabin', -L, to)
  }
  // Hammocks in rows along her, slung wherever there is room for one.
  const berths = (one, from, to, reach) => {
    const rows = []; for (let v = 0.88; v < reach; v += 0.62) rows.push(v, -v)
    for (let u = from + 0.85, i = 0; u < to - 0.8; u += 1.75, i++) for (const [k, v] of rows.entries()) if (fate(i * 31 + k, 6) < crew && one.on.free(box(u, v, 0.5, 1.55, 90), 0.02)) one.put({ kind: 'hammock', x: u, y: v, w: 0.5, d: 1.55, r: 0.25, turn: v < 0 ? 90 : -90, slung: fate(i * 31 + k, 9), outline: box(u, v, 0.5, 1.55, 90) })
  }
  // Goods in rows on either side of a way along her keel, which passes her masts to
  // starboard.
  const stow = (one, from, to, share) => {
    for (let u = from + 0.45, i = 0; u < to - 0.33; u += 0.8, i++) for (let v = 0.8, k = 0; v < B; v += 0.76, k++) for (const s of [-1, 1]) {
      const n = i * 53 + k * 7 + s, r = 0.33, p = [u + (fate(n, 12) - 0.5) * 0.05, s * (v + (fate(n, 13) - 0.5) * 0.05)], kind = chosen(GOODS, fate(n, 11))
      if (fate(n, 10) < share && one.fits(...p, r, 0.02) && !(s > 0 && masts.some((mast) => Math.hypot(p[0] - mast.x, p[1]) < mast.r + r + 0.5))) one.put({ kind, x: p[0], y: p[1], r, turn: kind === 'chest' ? (s < 0 ? 0 : 180) : (fate(n, 14) - 0.5) * 12 })
    }
  }
  // Stores in her bow, two by two, and one by one where there is no room for two.
  const fill = (one, from, share, goods, salt) => {
    for (let u = from + 1, i = 0; u < one.to; u += 0.7, i++) { const r = 0.31, wide = [0.36, 1.05].filter((v) => one.fits(u, v, r)); for (const v of wide.length ? wide.flatMap((v) => [-v, v]) : [0]) { const n = salt + i * 9 + Math.round(v * 3); if (fate(n, 10) < share && one.fits(u, v, r)) one.put({ kind: chosen(goods, fate(n, 11)), x: u, y: v, r, turn: (fate(n, 14) - 0.5) * 12 }) } }
  }
  if (set.lower) {
    const lower = deck(set.gunned.includes('lower') ? 'Gun deck' : 'Berth deck', -1, 0.97, 0.97), aft = X(set.aft + 0.005), fore = X(0.85), armed = set.gunned.includes('lower') && each
    post(lower)
    lower.wall(aft, masts[0].x > aft - 1 && masts[0].x < aft + 1 ? 0.9 : 0); lower.wall(fore)
    up(lower, ways[0], 0); down(lower, ways[1], 2)
    lower.put({ kind: 'hatch', x: X(set.hatch), y: 0, ...hatch, r: hatch.w / 2, turn: 90, state: 'grate', outline: box(X(set.hatch), 0, hatch.w, hatch.d, 90) })
    cabin(lower, aft)
    if (armed) cannon(lower, aft + 1.4, fore - 3)
    // They cook as far forward as they can, and eat on either side of it.
    lower.stand('stove', fore - 1.2, 0, 1, 0.95, 90, { lit: sound > 0.4 })
    for (const s of [-1, 1]) lower.stand('table', fore - 1.55, s * (lower.side(fore - 0.85) - 0.38), 0.62, 1.4, 90, { laid: 'supper' })
    lower.room('Galley', fore - 2.4, fore); lower.room(armed ? 'Gun deck' : 'Crew', aft, fore - 2.4); lower.room('Stores', fore, L)
    berths(lower, aft + 0.3, fore - 2.5, lower.side(0) - (armed ? gun.d + 0.21 : 0.2))
    fill(lower, fore, 0.45 + cargo * 0.5, { coil: 2, barrel: 3, crate: 2, sack: 3 }, 900)
    decks.push(lower)
  }

  // ---- The hold ----
  const hold = deck('Hold', small ? -1 : -2, 0.92, small ? 0.9 : 0.84), back = X(small ? 0.27 : 0.25), front = X(small ? 0.77 : 0.8)
  post(hold)
  up(hold, ways.at(-1), decks.length - 1)
  if (small) {
    hold.wall(back, masts[0].x < back + 0.6 ? 0.9 : 0); cabin(hold, back)
    // With no deck for them, her crew sleep in the after part of the hold.
    hold.wall(front); berths(hold, back + 0.1, back + 3.8, hold.side(back + 2) - 0.2); hold.room('Crew', back, back + 3.8); hold.room('Stores', front, L); fill(hold, front, 0.45 + cargo * 0.5, { coil: 2, barrel: 1, sack: 2 }, 1700)
  } else {
    // Powder is kept to port, behind a wall, and whoever is locked up to starboard.
    const s = hold.side(back)
    hold.put({ kind: 'bulkhead', line: [[hold.from, 0], [back, 0]], width: 0.16 }); hold.put({ kind: 'bulkhead', line: [[back, -s], [back, -s * 0.5 - 0.42]], width: 0.16 }); hold.put({ kind: 'bulkhead', line: [[back, -s * 0.5 + 0.42], [back, 0.1]], width: 0.16 })
    hold.put({ kind: 'door', x: back, y: -s * 0.5, w: 0.84, d: 0.16, turn: 90, outline: box(back, -s * 0.5, 0.84, 0.16, 90) }, { x: back, y: -s * 0.5, r: 0.55 }); hold.put({ kind: 'bars', line: [[back, 0.1], [back, s]], width: 0.14 })
    hold.room('Powder', -L, back, -B, 0); hold.room('Cell', -L, back, 0, B)
    for (let i = 0; i < 9; i++) { const u = back - 0.75 - (i % 4) * 0.72, v = -(0.5 + Math.floor(i / 4) * 0.7); if (fate(i, 21) < 0.4 + cargo * 0.6 && hold.fits(u, v, 0.29, 0.03)) hold.put({ kind: 'barrel', x: u, y: v, r: 0.29, powder: true }) }
    hold.stand('bunk', back - 1.7, hold.side(back - 1.7) - 0.55, 0.7, 1.7, 90, { bare: true })
    hold.wall(front); fill(hold, front, 1, { coil: 1 }, 1700); hold.room('Cables', front, L)
  }
  // The cargo leaves a way across, to the powder and the cell.
  stow(hold, back + (small ? 3.8 : 0.6), front - 0.2, cargo); hold.room('Cargo', back + (small ? 3.8 : 0), front)
  decks.push(hold)
  for (const [i, u] of ways.entries()) links.push({ from: i, to: i + 1, x: u, y: 0 })

  // ---- What time and the sea have done ----
  // Every place on a deck has a number, and its planks go when her condition is below it.
  if (sound < 1) for (const one of decks) for (const thing of one.on.strew(1.25, (luck) => ({ kind: 'hole', r: 0.3 + luck() * 0.35 }), { share: (1 - sound) * 0.42, salt: 40 })) one.things.push({ ...thing, turn: 0, area: blob(thing.x, thing.y, thing.r * 1.25, thing.r * 0.8, { seed: thing.seed, rough: 0.4, sides: 9 }) })
  let broken = null
  if (sound < 1 / 3) {
    // She parts where nothing large stands across the break, and her bow swings away.
    const LARGE = ['mast', 'post', 'hatch', 'ladder', 'capstan', 'cannon', 'helm', 'steps', 'stove', 'table', 'bunk', 'skiff', 'door'], large = decks.flatMap((one) => one.things.filter(({ kind }) => LARGE.includes(kind)).flatMap(groundOf)).map(bounds), across = (u) => large.filter(([from, , to]) => from < u + 0.58 && to > u - 0.58).length
    // The nearest place to her middle that has the fewest of them in it.
    const [u] = Array.from({ length: 33 }, (_, i) => X(0.53 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.01)).map((place) => [place, across(place)]).reduce((best, one) => (one[1] < best[1] ? one : best))
    const teeth = Math.round(B * 5), jag = Array.from({ length: teeth + 1 }, (_, i) => [u + (i % 2 ? 1 : -1) * (0.1 + fate(i, 30) * 0.45), (i / teeth - 0.5) * B * 1.2]), swing = (fate(1, 31) < 0.5 ? 1 : -1) * (9 + fate(1, 32) * 9), away = [0.4 + fate(1, 33) * 0.4 + (B / 2) * Math.sin((Math.abs(swing) * Math.PI) / 180), Math.sign(swing) * (0.3 + fate(1, 34) * 0.5)]
    // What is aft of the break in an area, and what is before it.
    const cut = (area) => { const run = within(area, jag).reduce((best, one) => (one.length > best.length ? one : best), []), mid = (p) => p.reduce((sum, [v]) => sum + v / p.length, 0); if (run.length < 2) return mid(area) < u ? [area] : [undefined, area]; const [a, b] = severed(area, run); return mid(a) < mid(b) ? [a, b] : [b, a] }
    const drift = (one) => moved(moved(one, -u, 0), u + away[0], away[1], swing), before = (one) => (one.x ?? one.at?.[0] ?? (one.line ?? one.area ?? one.outline)?.reduce((sum, p, _, all) => sum + p[0] / all.length, 0) ?? 0) < u
    // As far away as it has to be for her halves not to touch.
    const halves = cut(upper.outline); while (overlap(halves[0], drift(halves[1])) > 1e-3) away[0] += 0.12
    broken = { line: jag }
    // What stood at the break has gone through it.
    for (const one of decks) { const floors = cut(one.floor); one.things = one.things.filter((thing) => !LOOSE.includes(thing.kind) || Math.abs(thing.x - u) > 1.4 || groundOf(thing).every((area) => floors.some((floor) => holds(floor, area)))) }
    for (const one of [...decks, aloft]) one.things = one.things.flatMap((thing) => {
      if (thing.kind !== 'hull' && thing.kind !== 'rigging') return [before(thing) ? thing : drift(thing)]
      if (thing.kind === 'rigging') { const near = (ends) => before({ line: ends }), keep = (all, want) => all.filter((ends) => near(ends) === want); return [{ ...thing, lines: [], ladders: keep(thing.ladders, true) }, drift({ ...thing, lines: [], ladders: keep(thing.ladders, false) })].filter((one) => one.ladders.length) }
      const [stern, bow] = cut(thing.outline), [sole, stem] = cut(thing.floor)
      return [{ ...thing, outline: stern, floor: sole, broken: true }, drift({ ...thing, outline: bow, floor: stem, broken: true, seed: thing.seed + 5 })]
    })
    for (const link of links) if (link.x > u) Object.assign(link, drift(link))
    // A room that lay across the break is in two.
    for (const one of decks) one.rooms = one.rooms.flatMap(({ name, area, at }) => { const parts = cut(area), mid = (part) => (parts.length > 1 && parts[0] ? centre(part) : at); return parts.flatMap((part, i) => (part ? [i ? drift({ name, area: part, at: mid(part) }) : { name, area: part, at: mid(part) }] : [])) })
  }
  // What has gone overboard floats about her.
  const hulls = upper.things.filter((one) => one.kind === 'hull').map((one) => one.outline)
  if (sound < 0.8) { const wide = L / 2 + 3, deep = B / 2 + 3; upper.things.unshift(...flotsamOf([[-wide, -deep], [wide, -deep], [wide, deep], [-wide, deep]], { keep: hulls, density: (u, v) => (0.8 - sound) * 1.1 * Math.max(0, 1 - Math.hypot(u / wide, v / deep) ** 2 * 0.9), seed: seed + 60 }).things) }

  upper.things.push(...aloft.things)
  const first = broken ? wrapped(hulls.flat()) : upper.outline
  const layouts = decks.map(({ name, level, outline, floor, rooms, things }, i) => ({ name, level, outline: i ? outline : first, floor, rooms, things }))
  return moved({ x: 0, y: 0, turn: 0, style, length: L, beam: B, outline: first, hulls, decks: layouts, links, broken, things: layouts[0].things }, x, y, turn)
}

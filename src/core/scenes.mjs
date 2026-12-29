// Layouts of what people build and leave: a camp about its fire, the stalls of a market
// and a temple, whole or in ruins. They are plain data, as wilds.mjs has it, for any style
// that can draw such things. All is in cells, and what has a front has it down the page
// at turn 0.
//
// Everything has a number of its own from 0 to 1, taken from its place. Tents and stalls
// come in the order of those numbers as density grows, so more only adds to them. Things
// break in that order as condition falls, so worse only breaks. Small things give way.
import { mix, inside, nearest, course, meetings } from './geometry.mjs'
import { box, round, centre, lie, laid, inset, meets, offEdge } from './polygon.mjs'
import { hash, noise, seedAt } from './random.mjs'
import { site, chosen } from './compose.mjs'
import { blob, BIOMES } from './wilds.mjs'

const DEG = 180 / Math.PI
// How far to turn something at one place for its front to face another.
const towards = ([ax, ay], [bx, by]) => Math.atan2(by - ay, bx - ax) * DEG - 90
const pickOf = (table, name, what) => { if (!table[name]) throw new Error(`there is no such ${what} as ${name}: choose from ${Object.keys(table).join(', ')}`); return table[name] }
// The free place nearest to one that is wanted, with some room about it.
function openNear(on, [x, y], room, what) {
  if (on.free([x, y], room)) return [x, y]
  for (let far = 0.4; far < 14; far += 0.4) for (let i = 0, n = Math.ceil(far * 8); i < n; i++) { const a = (i / n) * Math.PI * 2, p = [x + Math.cos(a) * far, y + Math.sin(a) * far]; if (on.free(p, room)) return p }
  throw new Error(`there is no room for ${what}: it needs ${room} cells about it that nothing else has`)
}
// Those of some places that come below a share, in the order of their numbers.
const ranked = (places, number, share) => places.map((one) => [number(one), one]).filter(([n]) => n < share).sort(([a], [b]) => a - b).map(([, one]) => one)
// Where ways come in over an outline, each as [x, y, heading inwards in degrees].
const entries = (area, paths) => paths.flatMap(({ line }) => meetings([...area, area[0]], line).map(([x, y]) => { const [mx, my] = centre(area); return [x, y, Math.atan2(my - y, mx - x) * DEG] }))

// ---- Camps -------------------------------------------------------------------
// How each kind of people makes camp: how its tents stand, what they are like, what is
// about, by weight, and what it is kept with.
export const CAMPS = {
  bandits: { rows: false, tents: { ridge: 5, lean: 4 }, colors: ['#a3895c', '#84804f', '#96694c', '#8a7c62'], goods: { crate: 3, barrel: 4, sack: 4, chest: 2 }, worn: 0.6, fence: 'stakes', rack: true },
  soldiers: { rows: true, tents: { ridge: 1 }, colors: ['#d6c8a4', '#cdbd96'], trim: '#8a2a22', goods: { crate: 4, barrel: 3, sack: 2 }, worn: 0.05, fence: 'palisade', rack: true, chief: 'bell' },
  travellers: { rows: false, tents: { ridge: 3, bell: 2 }, colors: ['#b98a4a', '#5f7f86', '#9a5a4a', '#c2b184'], goods: { crate: 2, barrel: 2, sack: 4 }, worn: 0.25, wagons: 0.5 },
}
const TENT = { ridge: [1.9, 2.5], lean: [2, 1.5], bell: [2.7, 2.7] }

// A camp on a piece of ground, about its fire. style is one of CAMPS, density how full it
// is, and condition how well it is kept: below a half its fire is out, and its tents come
// down one by one. hearth is where the fire is to be, and paths are ways in, which stay
// open and have a gate if there is a fence. keep, paths and clear are as `site` has them.
// Gives { area, hearth, entrances, things }.
export function campOf(area, { style = 'bandits', density = 0.7, condition = 0.9, hearth, paths = [], keep = [], clear = [], seed = 1 } = {}) {
  const set = pickOf(CAMPS, style, 'camp'), walled = set.fence === 'palisade', ring = walled ? inset(area, 0.35)[0] ?? area : area, on = site(walled ? inset(ring, 0.25)[0] ?? ring : ring, { keep, paths, clear, seed }), things = [], entrances = entries(area, paths)
  const put = (thing, taken = thing) => { on.take(taken); things.push({ seed: seedAt(thing.x ?? 0, thing.y ?? 0, seed), ...thing }) }, fate = (x, y, s) => hash(Math.round(x * 10), Math.round(y * 10), seed * 17 + s)
  const fire = openNear(on, hearth ?? centre(area), 0.9, 'a fire')
  // Boots have worn the ground bare round it. Everything else stands on that.
  things.push({ kind: 'trodden', area: blob(...fire, 2.7, 2.3, { seed }), seed: seed * 7 + 1 })
  put({ kind: 'fire', x: fire[0], y: fire[1], r: 0.5, lit: condition >= 0.5 }, { x: fire[0], y: fire[1], r: 0.95 })
  const tent = (kind, x, y, turn, more) => {
    const [w, d] = TENT[kind], outline = box(x, y, w, d, turn)
    if (!on.free(outline, 0.22)) return false
    put({ kind: 'tent', tent: kind, x, y, w, d, turn, outline, color: set.colors[Math.floor(fate(x, y, 2) * set.colors.length)], trim: set.trim, worn: set.worn * fate(x, y, 3), down: fate(x, y, 4) > condition * 1.25, ...more }); return true
  }
  const [heading] = lie(area), along = [Math.cos(heading), Math.sin(heading)], spot = (u, v) => [fire[0] + along[0] * u - along[1] * v, fire[1] + along[1] * u + along[0] * v]
  const wide = Math.max(...area.map(([x, y]) => Math.hypot(x - fire[0], y - fire[1])))
  // Whoever leads has the best tent, at the head of the fire.
  if (set.chief) for (const [u, v] of [[-4.2, 0], [4.2, 0], [0, -4], [0, 4]]) { const [x, y] = spot(u, v); if (tent(set.chief, x, y, towards([x, y], fire), { down: fate(x, y, 4) > condition * 1.25 + 0.3 })) break }
  // Weapons by the fire's edge.
  if (set.rack) for (const a of [0.6, 2.4, 3.9, 5.4]) { const p = [fire[0] + Math.cos(a) * 3, fire[1] + Math.sin(a) * 2.7], turn = towards(p, fire), outline = box(...p, 1.7, 0.45, turn); if (on.free(outline, 0.12)) { put({ kind: 'rack', x: p[0], y: p[1], w: 1.7, turn, outline }); break } }
  // Tents, in rows on either side of the fire or in rings about it. Every place for one
  // has its own number, and those below the density are used. In a ring each stands as
  // near to the fire as there is room for it. Places are as far apart as the widest that
  // may stand there, so that no two want the same ground.
  const places = [], each = Math.max(...Object.keys(set.tents).map((kind) => TENT[kind][0]), set.wagons ? 2.4 : 0) + 0.5
  if (set.rows) for (let k = 0; k < 5; k++) for (const side of [-1, 1]) for (let i = -9; i <= 9; i++) places.push({ at: () => [spot(i * 2.3, side * (3.4 + k * 2.9))], turn: () => heading * DEG + (side > 0 ? 180 : 0), key: spot(i * 2.3, side * (3.4 + k * 2.9)), stray: 0 })
  else for (let k = 0; 3.4 + k * 3 < wide; k++) { const far = 3.4 + k * 3, n = Math.floor((far * 2 * Math.PI) / each), from = hash(k, seed, 8); for (let i = 0; i < n; i++) { const a = ((i + from) / n) * Math.PI * 2, out = (r) => [fire[0] + Math.cos(a) * r, fire[1] + Math.sin(a) * r]; places.push({ at: () => [0, 0.35, 0.7, 1.05, 1.4].map((more) => out(far + more)), turn: (p) => towards(p, fire), key: out(far), stray: 14 }) } }
  for (const { at, turn, key: [x, y], stray } of ranked(places, ({ key }) => fate(...key, 1), density)) {
    const wagon = set.wagons && fate(x, y, 10) < set.wagons, kind = chosen(set.tents, fate(x, y, 11)), swing = (fate(x, y, 12) - 0.5) * stray
    const [w, d] = wagon ? [2.4, 1.35] : TENT[kind], faced = (p) => turn(p) + swing, place = at().find((p) => on.free(box(...p, w, d, faced(p)), 0.22))
    if (!place) continue
    if (!wagon) tent(kind, ...place, faced(place))
    else put({ kind: 'cart', x: place[0], y: place[1], turn: faced(place), outline: box(...place, w, d, faced(place)) })
  }
  // Seats about the fire, with a gap to come in by.
  const seats = 5
  for (let i = 0; i < seats; i++) { const a = ((i + fate(...fire, 5)) / seats) * Math.PI * 2, x = fire[0] + Math.cos(a) * 1.7, y = fire[1] + Math.sin(a) * 1.6, turn = a * DEG + 90; if (hash(i, seed, 6) < 0.35 + density * 0.5 && on.free(box(x, y, 1.3, 0.4, turn), 0.05)) put({ kind: 'log', x, y, r: 0.62, turn, outline: box(x, y, 1.3, 0.4, turn) }) }
  // Stakes round it, open where the ways come in.
  if (set.fence) {
    const way = course([...ring, ring[0]]), step = 0.3, near = (p) => Math.min(...paths.map((path) => nearest(path.line, p)[2] - path.width / 2), Infinity)
    let run = []
    const close = () => { if (run.length > 2) things.push({ kind: 'palisade', line: run, gone: Math.max(0, 0.9 - condition) * 0.7, seed: seedAt(...run[0], seed) }); run = [] }
    for (let s = 0; s <= way.length; s += step) { const [x, y] = way.at(s), gap = near([x, y]); if (gap > 0.35 && (walled || gap < 2.6)) run.push([x, y]); else close() }
    close()
    if (walled) for (const [x, y, h] of entrances) { const a = h / DEG; for (const side of [1, -1]) { const p = [x + Math.cos(a) * 1.7 - Math.sin(a) * side * 2.1, y + Math.sin(a) * 1.7 + Math.cos(a) * side * 2.1], outline = box(...p, 1.7, 1.7, h - 90); if (on.free(outline, 0.1)) { put({ kind: 'lookout', x: p[0], y: p[1], r: 0.85, turn: h - 90, outline, flag: '#8a2a22' }); break } } }
  }
  // Light where the ways come in, and beds by the fire.
  for (const [x, y, h] of entrances) for (const side of [-1, 1]) { const a = h / DEG, p = [x + Math.cos(a) * 0.5 - Math.sin(a) * side * 1.05, y + Math.sin(a) * 0.5 + Math.cos(a) * side * 1.05]; if (on.free(p, 0.12)) put({ kind: 'torch', x: p[0], y: p[1], r: 0.15, lit: condition >= 0.5 }) }
  for (let i = 0; i < 9; i++) { const a = ((i + 0.5 + hash(seed, 13, 1)) / 9) * Math.PI * 2, p = [fire[0] + Math.cos(a) * 2.75, fire[1] + Math.sin(a) * 2.6], turn = towards(fire, p), outline = box(...p, 0.7, 1.6, turn); if (hash(i, seed, 14) < density * 0.5 && on.free(outline, 0.08)) put({ kind: 'bedroll', x: p[0], y: p[1], turn, outline }) }
  // Stores, piled beside the tents and not about the fire, and weeds where nobody walks
  // any more.
  on.take(...things.filter((one) => one.kind === 'palisade').map(({ line }) => ({ line, r: 0.16 })))
  const homes = things.filter((one) => one.kind === 'tent' || one.kind === 'cart')
  for (const thing of on.strew(0.86, (luck) => ({ kind: chosen(set.goods, luck()), r: 0.36, turn: luck() * 90 - 45 }), { share: (x, y) => { const off = Math.min(...homes.map((one) => offEdge(one.outline, [x, y])), 9); return Math.hypot(x - fire[0], y - fire[1]) < 2.8 ? 0 : off < 0.95 ? density * 0.8 : 0.05 }, salt: 15 })) put(thing)
  const wild = Math.max(0, 0.75 - condition)
  for (const thing of on.strew(0.9, (luck) => ({ kind: chosen({ tussock: 5, fern: 3, bush: 1 }, luck()), r: 0.16 + luck() * 0.2, tint: luck() }), { share: wild, salt: 16 })) put(thing)
  return { area, hearth: fire, entrances, things }
}

// ---- Markets -----------------------------------------------------------------
// What is sold where there is little money and where there is a great deal, by weight,
// the share of sellers who have only a cloth on the ground, and what stands in the middle.
export const TRADES = {
  poor: { goods: { bread: 4, fruit: 4, fish: 3, pots: 3 }, ground: 0.45, middle: 'well' },
  modest: { goods: { bread: 3, fruit: 4, fish: 3, pots: 3, cloth: 3, arms: 1 }, ground: 0.12, middle: 'well' },
  rich: { goods: { fruit: 2, cloth: 5, arms: 3, potions: 3, pots: 1, bread: 1 }, ground: 0, middle: 'fountain' },
}
// A market on a square. style is `rows`, with lanes between stalls that stand back to
// back, or `ring`, round the edge and facing in. density is how many of the places are
// taken, wealth one of TRADES, and middle what stands there: well, fountain, statue or
// false for nothing. Every stall has open ground before its counter. Gives { area,
// middle, things }, with what the square is paved with among the things unless it is false.
export function marketOf(area, { style = 'rows', density = 0.8, wealth = 'modest', middle, paving = 'cobbles', aisle = 1.7, paths = [], keep = [], clear = [], seed = 1 } = {}) {
  const set = pickOf(TRADES, wealth, 'trade'), on = site(area, { keep, paths, clear, seed }), things = [], [w, d] = [2, 1.35], [heading, long, wide] = lie(area), turned = heading * DEG, [cx, cy] = centre(area)
  if (!['rows', 'ring'].includes(style)) throw new Error(`there is no such market as ${style}: choose from rows, ring`)
  const fate = (x, y, s) => hash(Math.round(x * 10), Math.round(y * 10), seed * 19 + s), put = (thing, ...taken) => { on.take(...(taken.length ? taken : [thing])); things.push({ seed: seedAt(thing.x, thing.y, seed), ...thing }) }
  if (paving) things.push({ kind: 'paving', area, laid: paving, seed })
  const what = middle ?? set.middle
  let heart = null
  if (what) { const r = what === 'fountain' ? 1.05 : what === 'well' ? 0.7 : 0.55; heart = openNear(on, [cx, cy], r + 0.4, `a ${what}`); put({ kind: what, x: heart[0], y: heart[1], r }, { x: heart[0], y: heart[1], r: r + 0.9 }) }
  const places = [], spot = (u, v) => laid([[u, v]], cx, cy, turned)[0]
  if (style === 'rows') {
    // Lanes run the long way of the square, with a counter on either side of each.
    const pitch = d * 2 + 0.25 + aisle, lanes = Math.max(1, Math.floor((wide + 0.25) / pitch)), across = Math.floor((long + 0.4) / (w + 0.35))
    for (let k = 0; k < lanes; k++) for (const side of [-1, 1]) for (let i = 0; i < across; i++) { if (across > 6 && i % 5 === 4) continue; places.push([spot((i - (across - 1) / 2) * (w + 0.35), (k - (lanes - 1) / 2) * pitch + side * (aisle / 2 + d / 2)), turned + (side > 0 ? 180 : 0)]) }
  } else {
    const ring = inset(area, d / 2 + 0.2)[0], way = course([...ring, ring[0]]), n = Math.floor(way.length / (w + 0.5))
    for (let i = 0; i < n; i++) { const [x, y, h] = way.at(((i + 0.5) / n) * way.length), turn = h * DEG, front = laid([[0, 1]], x, y, turn)[0]; places.push([[x, y], inside(area, ...front) && offEdge(area, front) > offEdge(area, [x, y]) ? turn : turn + 180]) }
  }
  const stands = []
  for (const [[x, y], turn] of ranked(places, ([[x, y]]) => fate(x, y, 1), density)) {
    const goods = chosen(set.goods, fate(x, y, 2)), low = fate(x, y, 3) < set.ground, outline = low ? box(x, y, 1.4, 1, turn) : box(x, y, w, d, turn), before = laid([[-w / 2, d / 2], [w / 2, d / 2], [w / 2, d / 2 + 0.75], [-w / 2, d / 2 + 0.75]], x, y, turn)
    if (!on.free(outline, 0.04) || !on.free(laid([[0, d / 2 + 0.6]], x, y, turn)[0]) || stands.some((one) => meets(one.outline, before) || (one.front && meets(one.front, outline)))) continue
    stands.push({ outline, front: low ? null : before }); put(low ? { kind: 'blanket', x, y, w: 1.4, d: 1, turn, goods, outline } : { kind: 'stall', x, y, w, d, turn, goods, outline, front: before }, outline)
  }
  // Nothing is put down before a counter, or in a lane.
  on.take(...things.filter((one) => one.front).map((one) => one.front))
  for (const thing of on.strew(0.8, (luck) => ({ kind: chosen({ crate: 3, barrel: 4, sack: 4 }, luck()), r: 0.34, turn: luck() * 40 - 20 }), { share: (x, y) => density * 0.5 * (things.some((one) => one.kind === 'stall' && Math.hypot(one.x - x, one.y - y) < 1.75) ? 1 : 0.06), salt: 5 })) put(thing)
  for (const thing of on.strew(3.4, (luck, x, y) => ({ kind: 'cart', r: 1.25, turn: turned + (luck() < 0.5 ? 0 : 90), x, y }), { share: density * 0.6, salt: 6 })) { const outline = box(thing.x, thing.y, 2.4, 1.35, thing.turn); if (on.free(outline, 0.1)) put({ ...thing, outline }, outline) }
  return { area, middle: heart, things }
}

// ---- Temples -----------------------------------------------------------------
const TEMPLES = ['columned', 'round', 'hall']
// A temple about x, y, with its door to the front. style is `columned`, a room inside a
// ring of columns, `round`, or `hall`, with a nave between two rows of them. w and d are
// its floor. condition runs from 1, whole, to 0, and age is how far the woods have come
// back into it. Nothing falls or grows on the way from the door to the altar, or on what
// is in keep. Gives { outline, floor, altar, entrance, way, things }, with entrance as
// [x, y, heading outwards in degrees].
export function templeOf(x, y, { style = 'columned', w = style === 'round' ? 8 : 7, d = style === 'round' ? w : 10, turn = 0, condition = 0.45, age = 0.5, biome = 'woodland', keep = [], seed = 1 } = {}) {
  if (!TEMPLES.includes(style)) throw new Error(`there is no such temple as ${style}: choose from ${TEMPLES.join(', ')}`)
  const set = pickOf(BIOMES, biome, 'country'), at = (u, v) => laid([[u, v]], x, y, turn)[0], quad = (u, v, a, b) => laid([[u - a / 2, v - b / 2], [u + a / 2, v - b / 2], [u + a / 2, v + b / 2], [u - a / 2, v + b / 2]], x, y, turn), things = [], pillars = [], walls = [], tread = 0.3, steps = style === 'hall' ? 1 : 2
  const floor = style === 'round' ? laid(round(0, 0, w / 2, d / 2, 36), x, y, turn) : quad(0, 0, w, d), outline = style === 'round' ? laid(round(0, 0, w / 2 + tread * steps, d / 2 + tread * steps, 36), x, y, turn) : quad(0, 0, w + tread * steps * 2, d + tread * steps * 2), add = (thing) => { things.push({ seed: seedAt(thing.x ?? x, thing.y ?? y, seed), ...thing }); return thing }
  // How far gone something is, from how strong it is: 0 or less and it stands.
  const gone = (i, s, strong = 0) => hash(i, s, seed * 23) * (1 - strong) - condition
  add({ kind: 'podium', area: floor, steps, tread }); add({ kind: 'paving', area: floor, laid: 'flags', gone: Math.max(0, 0.72 - condition) * 0.9 })
  let altar = at(0, -d / 2 + 2), doors = 1.7
  if (style === 'columned') {
    // An even number along the front, so that there is a way in down the middle.
    const across = Math.max(1, Math.round(((w - 1) / 1.7 - 1) / 2)) * 2 + 1, down = Math.max(2, Math.round((d - 1) / 1.7)), a = (w - 1) / across, b = (d - 1) / down
    for (let i = 0; i <= across; i++) for (const v of [-1, 1]) pillars.push([-w / 2 + 0.5 + i * a, v * (d / 2 - 0.5)])
    for (let j = 1; j < down; j++) for (const u of [-1, 1]) pillars.push([u * (w / 2 - 0.5), -d / 2 + 0.5 + j * b])
    const cw = w - 3.4, front = d / 2 - 2.3, back = -d / 2 + 1.7
    walls.push([[-doors / 2, front], [-cw / 2, front], [-cw / 2, back], [cw / 2, back], [cw / 2, front], [doors / 2, front]]); altar = at(0, back + 1.75)
    add({ kind: 'statue', x: at(0, back + 0.75)[0], y: at(0, back + 0.75)[1], r: 0.4, turn })
  } else if (style === 'round') {
    // With a wider gap where the way comes in.
    const n = Math.max(8, Math.round((w * Math.PI) / 2.1 / 2) * 2), open = Math.asin(Math.min(0.9, 1.05 / (w / 2 - 0.55)))
    for (let i = 0; i < n; i++) { const q = Math.PI / 2 + open + (i / (n - 1)) * (Math.PI - open) * 2; pillars.push([Math.cos(q) * (w / 2 - 0.55), Math.sin(q) * (d / 2 - 0.55)]) }
    altar = at(0, 0); for (const u of [-1.7, 1.7]) add({ kind: 'brazier', x: at(u, 0)[0], y: at(u, 0)[1], r: 0.35, lit: condition > 0.7 })
  } else {
    walls.push([[-doors / 2, d / 2 - 0.25], [-w / 2 + 0.25, d / 2 - 0.25], [-w / 2 + 0.25, -d / 2 + 0.25], [w / 2 - 0.25, -d / 2 + 0.25], [w / 2 - 0.25, d / 2 - 0.25], [doors / 2, d / 2 - 0.25]])
    const rows = Math.max(2, Math.round((d - 3.4) / 1.9))
    for (let j = 0; j < rows; j++) for (const u of [-1, 1]) pillars.push([u * w * 0.26, d / 2 - 1.7 - (j * (d - 4.6)) / (rows - 1)])
    add({ kind: 'dais', area: quad(0, -d / 2 + 1.9, w * 0.62, 2.5), steps: 1, tread: 0.22 }); altar = at(0, -d / 2 + 2.1); add({ kind: 'statue', x: at(0, -d / 2 + 1.1)[0], y: at(0, -d / 2 + 1.1)[1], r: 0.4, turn })
  }
  add({ kind: 'altar', x: altar[0], y: altar[1], w: 1.5, d: 0.75, turn, outline: box(...altar, 1.5, 0.75, turn) })
  // The way in, which stays open, and what has to be left whole.
  const door = at(0, d / 2 + tread * steps), way = { line: [at(0, d / 2 + 1.6), mix(altar, door, 0.45 / Math.hypot(door[0] - altar[0], door[1] - altar[1]))], width: 1.3 }, on = site(outline, { keep: [...keep, way, { x: altar[0], y: altar[1], r: 1 }, ...things.filter((one) => one.r)], seed }), loose = []
  const heap = (px, py, r, s) => { if (on.free([px, py], r * 0.5)) loose.push({ kind: 'rubble', x: px, y: py, r, n: 5 + Math.floor(hash(s, 4, seed) * 6), seed: seedAt(px, py, seed) }) }
  // Walls go in lengths, and what is next to a gap is likely to have gone with it. Their
  // corners last longest.
  for (const [k, corners] of walls.entries()) for (let i = 0; i < corners.length - 1; i++) {
    const [a, b] = [corners[i], corners[i + 1]], far = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(far / 0.9)), point = (t) => at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), states = Array.from({ length: n }, (_, j) => { const [mx, my] = point((j + 0.5) / n), firm = (j === 0 && i > 0) || (j === n - 1 && i < corners.length - 2) ? 0.3 : 0, lost = noise(mx * 0.5 + 7, my * 0.5 + 7, seed) * 0.7 + hash(i * 40 + j, k, seed) * 0.3 - firm - condition; return lost <= 0 ? 'standing' : lost < 0.24 ? 'low' : 'gone' })
    for (let j = 0; j < n;) { let e = j; while (e < n && states[e] === states[j]) e++; if (states[j] !== 'gone') add({ kind: 'wall', line: [point(j / n), point(e / n)], width: 0.5, low: states[j] === 'low' }); for (let g = j; g < e; g++) if (states[g] !== 'standing') heap(...point((g + 0.3 + hash(g, i, seed + 2) * 0.4) / n), 0.42, i * 40 + g); j = e }
  }
  const r = style === 'hall' ? 0.3 : 0.34
  on.take(...things.filter((one) => one.kind === 'wall'), ...pillars.map(([u, v]) => { const [px, py] = at(u, v); return { x: px, y: py, r: r * 1.3 } }))
  for (const [i, [u, v]] of pillars.entries()) {
    const [px, py] = at(u, v), lost = gone(i, 3), one = { kind: 'column', x: px, y: py, r, turn, seed: seedAt(px, py, seed) }
    if (lost <= 0) { things.push({ ...one, state: 'standing' }); continue }
    // One that came down lies whichever way there was room, or is all in pieces.
    let lying = null
    if (lost > 0.22) { const from = Math.floor(hash(i, 5, seed) * 12), long = r * 7; for (let k = 0; k < 12 && !lying; k++) { const h = from * 30 + k * 150, a = h / DEG, area = box(px + Math.cos(a) * (long / 2 + r * 1.5), py + Math.sin(a) * (long / 2 + r * 1.5), long, r * 2, h); if (clearOf(on, area, [px, py], r)) lying = { fall: h, length: long, outline: area } } }
    things.push({ ...one, state: lying ? 'fallen' : 'broken', ...(lying ? { fall: lying.fall, length: lying.length } : {}) })
    if (lying) on.take(lying.outline); else heap(px + 0.5, py + 0.4, 0.4, i)
  }
  things.push(...loose)
  // What has grown up since. It keeps off the way in too.
  const grown = age * Math.min(1, (1 - condition) * 1.5), weeds = on.strew(0.85, (luck) => ({ kind: chosen(set.low, luck()), r: 0.16 + luck() * 0.24, tint: luck() }), { share: grown * 0.5, salt: 21 })
  for (const patch of on.strew(2, (luck) => ({ kind: 'moss', r: 0.5 + luck() * 0.5 }), { share: grown * 0.8, salt: 22 })) things.push({ kind: 'moss', area: blob(patch.x, patch.y, patch.r, patch.r * 0.8, { seed: patch.seed }), seed: patch.seed })
  things.push(...on.take(on.strew(3.2, (luck) => ({ kind: 'tree', tree: chosen(set.trees, luck()), r: 0.5 + luck() * 0.4, hue: set.char }), { share: grown * 0.35, salt: 23 })), ...weeds)
  return { outline, floor, altar, entrance: [...door, turn + 90], way, things }
}
// Whether something can lie where it fell: clear of all but the thing it fell from.
const clearOf = (on, [a, b, c, d], from, r) => [[a, b], [d, c], [mix(a, d, 0.5), mix(b, c, 0.5)]].every(([p, q]) => [0, 0.2, 0.4, 0.6, 0.8, 1].every((t) => { const at = mix(p, q, t); return on.free(at) || Math.hypot(at[0] - from[0], at[1] - from[1]) < r * 2.2 }))

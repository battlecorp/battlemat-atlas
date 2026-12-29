// The buildings of a town from above, each on a lot of its own with its front to
// the street.
//
// A building is a part, as everything drawn for a map of lands is (part.mjs), so
// it can be set down on any map. It also keeps what it was drawn from, for a
// town to be laid out round it:
//
//   kind      one of KINDS                 door    [x, y], in the middle of its way in
//   outline   the ground it stands on      front   the side that is on the street, [a, b]
//   wings     the same as convex pieces    lot     the four corners it was given
//   cover     what its roof is laid with
import { INK, pt, f, blot, quill } from '../ink/pen.mjs'
import { rng, seedAt } from '../core/random.mjs'
import { mix, bounds } from '../core/geometry.mjs'
import { box, centre, hull, round } from '../core/polygon.mjs'
import { trace } from '../atlas/geometry.mjs'
import { part } from '../atlas/part.mjs'
import { roof, dome, terrace, chimney, dormer, flag } from './roofs.mjs'

const apart = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay)
const way = ([ax, ay], [bx, by]) => Math.atan2(by - ay, bx - ax)
const fill = (list, color, w = 1, ink = INK) => `<path d="${trace(list, true)}" fill="${color}"${w ? ` stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`
const pick = (r, list) => list[Math.floor(r() * list.length)]

// ---- What a building throws and holds --------------------------------------
// Where the light puts the shade of something a cell tall. It comes from the
// north-west.
export const SHADE = [0.62, 0.78]
// The shade of convex pieces so tall, to lie on the ground under everything
// that stands. It is black, and the map lets the ground through it.
export const shadeOf = (pieces, tall) => `<path d="${pieces.map((piece) => trace(hull([...piece, ...piece.map(([x, y]) => [x + SHADE[0] * tall, y + SHADE[1] * tall])]), true)).join('')}"/>`

// ---- Kinds ----------------------------------------------------------------
// Each says how wide its front is and how far back it goes, at the least and
// the most, how tall it is, and how it is laid out. The plan is given a frame to
// work in: `at(u, v)` is a place on the lot, u along the front from 0 to 1 and v
// from the front to the back, `wing(u0, v0, u1, v1)` four corners of it, and w
// and d its size in cells. It gives the wings that stand there, and what is drawn
// before the roofs and after them.
const single = ({ wing, w, d, r }, o) => {
  // A long plot has a lower range behind the front one.
  if (d / w > 1.45 && r() < 0.45) {
    const k = 0.56 + r() * 0.1, left = r() < 0.5, back = left ? wing(0, k, 0.58, 1) : wing(0.42, k, 1, 1)
    return { wings: [{ at: wing(0, 0, 1, k), ridge: 'across', ...o }, { at: back, into: Math.min(w * 0.29, (d * k) / 2) * 0.96, cover: o.cover }] }
  }
  return { wings: [{ at: wing(0, 0, 1, 1), ridge: r() < 0.18 && w < d * 1.3 && d < w * 1.3 ? (w > d ? 'back' : 'across') : undefined, ...o }] }
}
const stacks = ({ at, turn, r }, wings, count) => {
  // Chimneys stand by the ends of a ridge, a little to one side of it.
  let s = ''
  for (let i = 0; i < count; i++) {
    const { at: [a, b, c, d], ridge } = wings[i % wings.length], back = ridge ? ridge === 'back' : apart(a, d) > apart(a, b), p = back ? [mix(a, b, 0.5), mix(d, c, 0.5)] : [mix(a, d, 0.5), mix(b, c, 0.5)], t = i % 2 ? 0.8 + r() * 0.08 : 0.12 + r() * 0.1, on = mix(...p, t), off = (r() < 0.5 ? -1 : 1) * 0.07, h = way(...p) + Math.PI / 2
    s += chimney(on[0] + Math.cos(h) * off, on[1] + Math.sin(h) * off, turn, 0.095 + r() * 0.025)
  }
  return s
}
const CLOTHS = [['#b5523c', '#f0e4c8'], ['#5b7d8c', '#f0e4c8'], ['#c99a3c', '#f3ead2'], ['#6f8a5a', '#f0e4c8']]
// Cloth on a frame over the street, in stripes.
export function awning([a, b], deep = 0.17, { colors = CLOTHS[0], stripes } = {}) {
  const n = stripes ?? Math.max(4, Math.round(apart(a, b) / 0.09)), h = way(a, b) - Math.PI / 2, out = [Math.cos(h) * deep, Math.sin(h) * deep], low = ([x, y]) => [x + out[0], y + out[1]]
  let s = `<path d="${trace([a, b, low(b), low(a)].map(([x, y]) => [x + 0.05, y + 0.06]), true)}" fill="#2a1a10" opacity=".28"/>`
  for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n); s += `<path d="${trace([p, q, low(q), low(p)], true)}" fill="${colors[i % 2]}"/>` }
  return s + `<path d="${trace([a, b, low(b), low(a)], true)}" fill="none" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>`
}
// A board on a bracket over the street.
const signboard = ([x, y], heading, color) => { const out = (k) => [x + Math.cos(heading) * k, y + Math.sin(heading) * k]; return `<path d="M${pt(x, y).map(f).join(' ')}L${pt(...out(0.2)).map(f).join(' ')}" stroke="${INK}" stroke-width="1.8"/>` + fill(box(...out(0.16), 0.13, 0.07, (heading * 180) / Math.PI + 90), color, 1.1) }
const casks = (list) => list.map(([x, y]) => `<path d="${trace(round(x, y, 0.055, 0.055, 9), true)}" fill="#9a6f45" stroke="${INK}" stroke-width=".9"/>` + blot(x, y, 0.014)).join('')
const crates = (list) => list.map(([x, y, turn, size = 0.12]) => fill(box(x, y, size, size, turn), '#b08a5a', 0.9) + `<path d="M${trace(box(x, y, size, size, turn).filter((_, i) => i % 2 === 0)).slice(1)}" stroke="${INK}" stroke-width=".7"/>`).join('')

const KINDS = {
  house: { wide: [0.62, 0.98], deep: [0.95, 1.5], tall: 0.3, covers: ['terracotta', 'terracotta', 'slate', 'shingle'], plan(g, o) { const { wings } = single(g, o); return { wings, over: stacks(g, wings, g.w * g.d > 1.15 ? 2 : 1) } } },
  shop: { wide: [0.72, 1.05], deep: [0.95, 1.5], tall: 0.32, covers: ['terracotta', 'terracotta', 'slate'], plan(g, o) {
    const { wings } = single(g, o), side = g.r() < 0.5 ? 0.1 : 0.9
    return { wings, under: awning([g.at(0.14, 0.02), g.at(0.86, 0.02)], 0.16 + g.r() * 0.05, { colors: pick(g.r, CLOTHS) }) + signboard(g.at(side, 0), g.out, pick(g.r, ['#c99a3c', '#b5523c', '#5b7d8c'])), over: stacks(g, wings, 1) }
  } },
  tavern: { wide: [1.5, 1.9], deep: [1.5, 2.1], tall: 0.36, covers: ['terracotta', 'shingle'], plan(g, o) {
    // A range along the street, one or two behind it, and a yard between. Where
    // there is no room for that it is a house with a sign.
    if (g.w < 1.15) { const { wings } = single(g, o); return { wings, under: signboard(g.at(0.5, 0), g.out, '#c99a3c'), over: stacks(g, wings, 2) } }
    const { at, wing, w, d, r } = g, k = 0.46, both = w > 1.65 || r() < 0.4, flip = r() < 0.5, u = 0.32, into = Math.min(w * u, d * k) * 0.48
    const wings = [{ at: wing(0, 0, 1, k), ridge: 'across', ...o }, ...(both || !flip ? [{ at: wing(0, k, u, 1), into, cover: o.cover }] : []), ...(both || flip ? [{ at: wing(1 - u, k, 1, both ? 0.86 : 1), into, cover: o.cover }] : [])]
    const left = both || !flip ? u : 0, right = both || flip ? 1 - u : 1, yard = wing(left, k, right, both ? 0.86 : 1), x = (left + right) / 2
    return { wings, yard, under: fill(yard, '#dccca4', 0) + casks([at(x, 0.62), at(x + 0.07, 0.64), at(x + 0.02, 0.7)]) + signboard(at(flip ? 0.24 : 0.76, 0), g.out, '#c99a3c'), over: stacks(g, wings, wings.length + 1) }
  } },
  warehouse: { wide: [1.3, 2], deep: [1.8, 2.7], tall: 0.42, covers: ['slate', 'shingle', 'slate'], plan(g, o) {
    // One roof, or two side by side, with lights in them, and a hoist over the door.
    const { at, wing, w, r } = g, two = w > 1.62, wings = two ? [{ at: wing(0, 0, 0.5, 1), ridge: 'back', ...o }, { at: wing(0.5, 0, 1, 1), ridge: 'back', ...o }] : [{ at: wing(0, 0, 1, 1), ridge: 'back', ...o }]
    const lights = [], span = two ? 0.25 : 0.5
    for (const m of two ? [0.25, 0.75] : [0.5]) for (const v of [0.22, 0.5, 0.78]) for (const side of [-1, 1]) { const u = m + side * span * 0.5, su = 0.07 / w, sv = 0.1 / g.d; lights.push(fill([at(u - su, v - sv), at(u + su, v - sv), at(u + su, v + sv), at(u - su, v + sv)], side * Math.cos(g.turn) < 0 ? '#e9efe9' : '#9fb0b4', 0.9)) }
    const [x, y] = at(0.5, 0), out = (k, off = 0) => [x + Math.cos(g.out) * k + Math.cos(g.turn) * off, y + Math.sin(g.out) * k + Math.sin(g.turn) * off]
    return { wings, under: crates([[...out(0.12, 0.24), 12 + r() * 30], [...out(0.13, 0.37), r() * 40, 0.1], [...out(0.24, 0.3), r() * 60, 0.1]]), over: lights.join('') + `<path d="${quill([out(-0.12), out(0.17)], 3)}" fill="${INK}"/>` }
  } },
  guildhall: { grand: true, wide: [1.9, 2.5], deep: [1.5, 2], tall: 0.55, covers: ['slate', 'slate', 'terracotta'], plan(g, o) {
    // A great roof with a gabled porch, windows in it, and a turret with a flag.
    const { at, wing, w, d, r } = g, dress = { shape: 'hipped', ...o }, back = g.turn + Math.PI / 2
    const windows = [0.22, 0.4, 0.6, 0.78].map((u) => dormer(...at(u, 0.27), back + Math.PI, o.cover, 0.2) + dormer(...at(u, 0.85), back, o.cover, 0.2)).join('')
    const mid = at(0.5, 0.56), s = 0.32, turret = box(...mid, s, s, (g.turn * 180) / Math.PI)
    return { wings: [{ at: wing(0, 0.12, 1, 1), ridge: 'across', ...dress }, { at: [at(0.65, 0.12), at(0.35, 0.12), at(0.35, 0), at(0.65, 0)], into: Math.min(w * 0.15, d * 0.4), cover: o.cover }], over: windows + fill(turret.map(([x, y]) => [x + 0.09, y + 0.11]), '#1c120a55', 0) + roof(turret, { shape: 'pyramid', cover: 'copper' }) + flag(...mid, pick(r, ['#a8402e', '#3d5f78', '#c99a3c']), 0.34) }
  } },
  temple: { grand: true, wide: [1.7, 2.3], deep: [2.4, 3.2], tall: 0.6, covers: ['lead', 'copper'], plan(g, o) {
    // Steps and a porch of columns, a nave with arms, an apse, and a dome where
    // they cross.
    const { at, wing, w, d } = g, n = 0.22, cross = 0.56, arm = 0.17, dress = { ...o }
    const apse = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return at(0.5 + Math.cos(a) * n * 0.8, 0.88 + Math.sin(a) * 0.12) })
    const steps = [0, 0.02, 0.04].map((v, i) => fill(wing(0.5 - n - 0.09 + i * 0.02, v, 0.5 + n + 0.09 - i * 0.02, 0.12), ['#d8cdb0', '#e2d8bd', '#ece3cb'][i], 0.9)).join('')
    let columns = ''
    for (let i = 0; i < 6; i++) { const [x, y] = at(0.5 - n + (n * 2 * (i + 0.5)) / 6, 0.075); columns += `<path d="${trace(round(x, y, 0.04, 0.04, 9), true)}" fill="#f4eedc" stroke="${INK}" stroke-width=".9"/>` }
    return {
      wings: [{ at: wing(0.02, cross - arm, 0.98, cross + arm), ridge: 'across', shape: 'hipped', cover: o.cover, seed: 3 }, { at: wing(0.5 - n, 0.11, 0.5 + n, 0.9), ridge: 'back', ...dress, seed: 3 }],
      more: [wing(0.5 - n - 0.09, 0, 0.5 + n + 0.09, 0.12), apse],
      under: steps + columns + `<path d="${trace(apse, true)}" fill="${o.cover === 'copper' ? '#7fa995' : '#a2abaa'}" stroke="${INK}" stroke-width="1.4"/>`,
      over: `<path d="${trace(round(...at(0.5, cross), Math.min(w * 0.29, d * 0.2), undefined, 24).map(([x, y]) => [x + 0.1, y + 0.13]), true)}" fill="#1c120a" opacity=".33"/>` + dome(...at(0.5, cross), Math.min(w * 0.29, d * 0.2), { cover: o.cover === 'copper' ? 'lead' : 'copper' }),
    }
  } },
  townHall: { grand: true, wide: [2.4, 3.2], deep: [1.7, 2.3], tall: 0.5, covers: ['slate', 'terracotta'], plan(g, o) {
    // Two wings about a forecourt, a clock turret, and steps to the door.
    const { at, wing, w, d } = g, u = 0.27, k = 0.48, dress = { shape: 'hipped', ...o }, mid = at(0.5, 0.74), s = 0.36, turret = box(...mid, s, s, (g.turn * 180) / Math.PI), back = g.turn + Math.PI / 2
    const windows = [0.33, 0.42, 0.58, 0.67].map((x) => dormer(...at(x, 0.58), back + Math.PI, o.cover, 0.18)).join('')
    return {
      wings: [{ at: wing(0, 0, u, 1), ridge: 'back', ...dress }, { at: wing(1 - u, 0, 1, 1), ridge: 'back', ...dress }, { at: wing(u - 0.06, k, 1 - u + 0.06, 1), ridge: 'across', ...dress }], yard: wing(u, 0, 1 - u, k),
      under: fill(wing(u, 0, 1 - u, k), '#d9cdae', 0) + fill(wing(0.41, k - 0.1, 0.59, k), '#ece3cb', 0.9) + fill(wing(0.41, k - 0.05, 0.59, k), '#f4eedc', 0.9),
      over: windows + fill(turret.map(([x, y]) => [x + 0.1, y + 0.13]), '#1c120a55', 0) + terrace(turret, { fill: '#d8cba9' }) + roof(box(...mid, s * 0.62, s * 0.62, (g.turn * 180) / Math.PI), { shape: 'pyramid', cover: 'copper' }) + flag(...mid, '#3d5f78', 0.34),
    }
  } },
  barn: { wide: [1, 1.4], deep: [1.6, 2.4], tall: 0.34, covers: ['thatch', 'shingle'], plan(g, o) { const { wing, at, d } = g; return { wings: [{ at: wing(0, 0, 1, 1), ridge: 'back', ...o }], under: fill([at(0.3, -0.06 / d), at(0.7, -0.06 / d), at(0.7, 0.05), at(0.3, 0.05)], '#7a5a3c', 0.9) } } },
  shed: { wide: [0.4, 0.7], deep: [0.4, 0.7], tall: 0.18, covers: ['shingle', 'thatch', 'terracotta'], plan: ({ wing }, o) => ({ wings: [{ at: wing(0, 0, 1, 1), ...o }] }) },
}
// How wide, deep and tall a kind of building is, what is laid on it, and its plan.
export const kindOf = (kind) => { if (!KINDS[kind]) throw new Error(`there is no such building as ${kind}: choose from ${Object.keys(KINDS).join(', ')}`); return KINDS[kind] }

// The words for a roof that say both its shape and what it is laid with.
const ROOFS = { gabled: { shape: 'gabled' }, hipped: { shape: 'hipped' }, pyramid: { shape: 'pyramid' }, thatched: { shape: 'hipped', cover: 'thatch' }, tiled: { cover: 'terracotta' }, slated: { cover: 'slate' } }
const roofOf = (roof) => { if (!roof) return {}; if (!ROOFS[roof]) throw new Error(`there is no such roof as ${roof}: choose from ${Object.keys(ROOFS).join(', ')}`); return ROOFS[roof] }

// A building of some kind on a lot, [a, b, c, d] clockwise with its front from a
// to b. It fills the lot, whatever the shape of that. roof is gabled, hipped,
// pyramid, thatched, tiled or slated, and cover one of COVERS, either of which
// it chooses for itself if it is not told.
export function raise(kind, lot, { roof: said, cover, name, tall, seed = seedAt(...centre(lot)), ...own } = {}) {
  const type = kindOf(kind), r = rng(seed), [a, b, c, d] = lot, told = roofOf(said)
  const at = (u, v) => mix(mix(a, b, u), mix(d, c, u), v), turn = way(a, b) + Math.PI
  const g = { at, wing: (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], w: (apart(a, b) + apart(d, c)) / 2, d: (apart(a, d) + apart(b, c)) / 2, r, turn, out: way(at(0.5, 0.5), at(0.5, 0)), ...own }
  const laid = cover ?? told.cover ?? pick(r, type.covers), high = tall ?? type.tall, plan = type.plan(g, { cover: laid, ...(told.shape && { shape: told.shape }) })
  const wings = [...plan.wings.map((wing) => wing.at), ...(plan.more ?? [])], roofs = plan.wings.map(({ at: corners, seed: own = seed, ...set }) => roof(corners, { ...set, seed: own })).join('')
  const all = wings.flat(), [left, top, right, bottom] = bounds(all), outline = plan.outline ?? (wings.length > 1 && !plan.yard ? hull(all) : wings.length > 1 ? hull([...all, ...plan.yard]) : wings[0])
  return Object.assign(part({
    marks: [{ x: (left + right) / 2, y: bottom, w: right - left, h: bottom - top, svg: (plan.under ?? '') + roofs + (plan.over ?? ''), shade: shadeOf(wings, high) }],
    clear: [{ area: outline, of: { name: name ? `"${name}"` : `a ${kind}` } }],
  }), { kind, lot, outline, wings, front: [a, b], door: at(0.5, 0), cover: laid, name, seed })
}
// The four corners of a lot about x, y, w wide on the street and d deep. It
// faces south until it is turned.
export const lotAt = (x, y, w, d, turn = 0) => { const [back, other, right, left] = box(x, y, w, d, turn); return [right, left, back, other] }
const placed = (kind, w, d) => (x, y, { w: wide = w, d: deep = d, turn = 0, ...set } = {}) => raise(kind, lotAt(x, y, wide, deep, turn), set)

// ---- One at a time ---------------------------------------------------------
// Each stands about x, y with its front to the south, or as far round from there
// as `turn` says, clockwise in degrees. w is how wide it is on the street and d
// how deep. The rest of the options are those of `raise`.
export const house = placed('house', 0.85, 1.2)
export const shop = placed('shop', 0.95, 1.25)
export const tavern = placed('tavern', 1.75, 1.8)
export const warehouse = placed('warehouse', 1.5, 2.3)
export const guildhall = placed('guildhall', 2.2, 1.75)
export const temple = placed('temple', 2, 2.8)
export const townHall = placed('townHall', 2.9, 2)
export const barn = placed('barn', 1.15, 1.9)
export const shed = placed('shed', 0.55, 0.6)

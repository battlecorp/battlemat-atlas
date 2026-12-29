// What stands out of doors in pen and ink, seen from above: trees and stones, camps and
// markets, columns and old walls. A thing with a front has it down the page at turn 0.
// Sizes are in cells, and what is left to chance comes from the place.
import { INK, PAPER, FLOOR, pt, f, line, poly, circle, blot, flick, polar, TAU } from './pen.mjs'
import { rubble } from './props.mjs'
import { hash, seedAt, idOf } from '../core/random.mjs'
import { mix, course, inside } from '../core/geometry.mjs'
import { box, laid, lie, centre, offEdge } from '../core/polygon.mjs'

const known = (name, all, what) => { if (!all.includes(name)) throw new Error(`there is no such ${what} as ${name}: choose from ${all.join(', ')}`) }
// A piece drawn about its own middle, by where its points come on the sheet.
const about = (x, y, turn) => (...points) => laid(points, x, y, turn)
const at = ([x, y]) => pt(x, y).map(f).join(' ')
const ink = (d, fill = INK) => `<path d="${d}" fill="${fill}"/>`

// ---- Growth and stones -------------------------------------------------------
export const CROWNS = ['broadleaf', 'oak', 'birch', 'willow', 'acacia', 'mangrove', 'fir', 'palm', 'dead']
// A tree from above: clumps of leaves round the edge, with shade on the side away from
// the light. An oak shows its boughs, a birch is dotted and an acacia flat on top. A fir
// is a star, a palm its fronds, and a dead tree bare boughs.
export function crown(x, y, r, { kind = 'broadleaf', seed = seedAt(x, y) } = {}) {
  known(kind, CROWNS, 'tree')
  const turn = hash(seed, 1) * TAU
  if (kind === 'dead') return Array.from({ length: 6 }, (_, i) => { const a = turn + (i / 6) * TAU + (hash(seed, i, 2) - 0.5) * 0.7, long = r * (0.75 + hash(seed, i, 3) * 0.35), knee = polar(x, y, long * 0.5, a + 0.12); return line([[x, y], knee, polar(x, y, long, a - 0.1)], { w: 2.2, waver: 1.2 }) + line([knee, polar(...knee, long * 0.4, a + 0.75)], { w: 1.4 }) + line([polar(x, y, long * 0.72, a), polar(...polar(x, y, long * 0.72, a), long * 0.25, a - 0.8)], { w: 1 }) }).join('') + blot(x, y, r * 0.09)
  if (kind === 'fir') { const star = (R, n = 11) => Array.from({ length: n * 2 }, (_, i) => polar(x, y, R * (i % 2 ? 0.66 : 0.95 + hash(seed, i, 4) * 0.12), turn + (i / n / 2) * TAU)); return poly(star(r), { fill: PAPER, w: 1.9, waver: 0.3 }) + poly(star(r * 0.56, 9), { w: 1.2, waver: 0.2 }) + ink(Array.from({ length: 9 }, (_, i) => flick(polar(x, y, r * 0.66, -0.35 + i * 0.24), polar(x, y, r * 0.86, -0.35 + i * 0.24), 1.6)).join('')) + blot(x, y, r * 0.07) }
  if (kind === 'palm') { let s = ''; for (let i = 0; i < 8; i++) { const a = turn + (i / 8) * TAU, tip = polar(x, y, r * (0.86 + hash(seed, i, 5) * 0.2), a + 0.16), knee = polar(x, y, r * 0.55, a); s += line([[x, y], knee, tip], { w: 1.8, waver: 0.4 }); for (const t of [0.35, 0.55, 0.75, 0.92]) { const p = t < 0.6 ? mix([x, y], knee, t / 0.6) : mix(knee, tip, (t - 0.6) / 0.4); for (const k of [-1, 1]) s += ink(flick(p, polar(...p, r * 0.24 * (1.25 - t), a + k * 1), 1.4)) } } return s + blot(x, y, r * 0.1) }
  const n = Math.max(7, Math.round(r * ({ birch: 11, oak: 5.4, acacia: 9 }[kind] ?? 7.5))), rim = Array.from({ length: n }, (_, i) => polar(x, y, r * (0.86 + hash(seed, i, 6) * 0.14), turn + ((i + (hash(seed, i, 7) - 0.5) * 0.4) / n) * TAU)), bumps = (points, closed) => points.map((p, i) => { const q = points[(i + 1) % points.length], R = f(Math.hypot(q[0] - p[0], q[1] - p[1]) * 50 * 0.58); return i === points.length - 1 && !closed ? '' : `${i ? '' : `M${at(p)}`}A${R} ${R} 0 0 1 ${at(q)}` }).join('')
  let s = `<path d="${bumps(rim, true)}Z" fill="${PAPER}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`
  if (kind === 'willow') return s + ink(Array.from({ length: 22 }, (_, i) => { const a = turn + (i / 22) * TAU, from = 0.2 + hash(seed, i, 8) * 0.25; return flick(polar(x, y, r * from, a), polar(x, y, r * (0.72 + hash(seed, i, 9) * 0.16), a + 0.12), 1.5, 0.1) }).join('')) + blot(x, y, r * 0.06)
  // Shade: the same clumps again inside its lower right.
  const shade = `<path d="${[0.72, 0.47].map((k, j) => bumps(Array.from({ length: 5 - j }, (_, i) => polar(x, y, r * k, -0.45 + i * (0.52 + j * 0.12))))).join('')}" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>`
  if (kind === 'birch') return s + Array.from({ length: Math.round(9 + r * 8) }, (_, i) => blot(...polar(x, y, r * (0.3 + hash(seed, i, 8) * 0.52), -0.7 + hash(seed, i, 9) * 2.6), 0.024)).join('') + blot(x, y, r * 0.06)
  if (kind === 'acacia') return s + circle(x, y, r * 0.58, { w: 1.1, dash: '7 6' }) + ink(Array.from({ length: 18 }, (_, i) => { const a = turn + (i / 18) * TAU; return flick(polar(x, y, r * 0.84, a), polar(x, y, r * 0.66, a), 1.2) }).join('')) + blot(x, y, r * 0.06)
  if (kind === 'oak') s += [0, 1, 2, 3, 4].map((i) => line([[x, y], polar(x, y, r * (0.4 + hash(seed, i, 8) * 0.2), turn + (i / 5) * TAU)], { w: 1.4, waver: 1 })).join('')
  if (kind === 'mangrove') s = ink(Array.from({ length: 16 }, (_, i) => { const a = turn + (i / 16) * TAU; return flick(polar(x, y, r * 0.7, a), polar(x, y, r * (1.16 + hash(seed, i, 8) * 0.2), a + (hash(seed, i, 9) - 0.5) * 0.3), 1.8) }).join('')) + s
  return s + shade + blot(x - r * 0.06, y - r * 0.04, r * 0.06)
}
export const SPRIGS = ['fern', 'bush', 'heath', 'tussock', 'reeds', 'flowers']
// Low growth: a few strokes for each plant.
export function sprig(x, y, r = 0.3, { kind = 'fern', seed = seedAt(x, y) } = {}) {
  known(kind, SPRIGS, 'plant')
  if (kind === 'bush') return crown(x, y, r * 0.95, { seed })
  if (kind === 'heath') { const tips = Array.from({ length: 7 }, (_, i) => polar(x, y + r * 0.4, r * (0.6 + hash(seed, i, 2) * 0.5), -Math.PI / 2 + (i / 6 - 0.5) * 2.4)); return ink(tips.map((tip) => flick([x, y + r * 0.4], tip, 1.3)).join('')) + tips.map((tip) => blot(...tip, 0.035)).join('') }
  if (kind === 'flowers') return Array.from({ length: 5 }, (_, i) => circle(...polar(x, y, r * (0.3 + hash(seed, i, 2) * 0.7), hash(seed, i, 3) * TAU), 0.05, { fill: FLOOR, w: 1.1, n: 6 })).join('')
  const n = kind === 'fern' ? 8 : 7, up = kind !== 'fern'
  return ink(Array.from({ length: n }, (_, i) => { const a = up ? -Math.PI / 2 + (i / (n - 1) - 0.5) * (kind === 'reeds' ? 0.9 : 2.1) : (i / n) * TAU + hash(seed, 4), from = up ? [x + (i / (n - 1) - 0.5) * r * 0.7, y] : [x, y]; return flick(from, polar(...from, r * (0.8 + hash(seed, i, 5) * 0.4), a), 1.7, up ? 0.06 : 0.16) }).join('')) + (kind === 'reeds' ? [1, 3, 5].map((i) => { const [u, v] = [x + (i / 6 - 0.5) * r * 0.7, y]; return blot(...polar(u, v, r * 0.95, -Math.PI / 2 + (i / 6 - 0.5) * 0.9), 0.035, { squash: 2 }) }).join('') : '')
}
// A stone with a few faces to it, dark along its lower right.
export function boulder(x, y, r = 0.4, { seed = seedAt(x, y) } = {}) {
  const n = 7, rim = Array.from({ length: n }, (_, i) => polar(x, y, r * (0.82 + hash(seed, i, 2) * 0.3), (i / n) * TAU + hash(seed, 3) * 1.2)), peak = [x - r * 0.18, y - r * 0.2]
  const dark = rim.map((p, i) => [p, rim[(i + 1) % n]]).filter(([p, q]) => (p[0] + q[0]) / 2 - x + (p[1] + q[1]) / 2 - y > r * 0.35)
  return poly(rim, { fill: FLOOR, w: 2, waver: 0.4 }) + [0, 2, 4].map((i) => line([peak, rim[i]], { w: 1.1, waver: 0.3 })).join('') + ink(dark.flatMap(([p, q]) => [0.2, 0.5, 0.8].map((t) => { const m = mix(p, q, t); return flick(m, mix(m, peak, 0.42), 1.5) })).join(''))
}
// A felled trunk, with the rings at one end.
export const log = (x, y, turn = 0, length = 1.2, thick = 0.26) => { const on = about(x, y, turn), h = length / 2, t = thick / 2; return poly(on([-h, -t], [h, -t], [h, t], [-h, t]), { fill: FLOOR, w: 1.9 }) + line(on([-h * 0.6, t * 0.25], [h * 0.3, t * 0.25]), { w: 0.9 }) + line(on([-h * 0.1, -t * 0.35], [h * 0.7, -t * 0.35]), { w: 0.9 }) + circle(...on([h, 0])[0], t * 0.92, { fill: FLOOR, w: 1.5, n: 9 }) + blot(...on([h, 0])[0], t * 0.25) }

// A bridge of planks from one place to another, on two beams or slung on ropes.
export function footbridge([ax, ay], [bx, by], { width = 1, ropes = false, seed = seedAt(ax, ay) } = {}) {
  const long = Math.hypot(bx - ax, by - ay), on = about((ax + bx) / 2, (ay + by) / 2, (Math.atan2(by - ay, bx - ax) * 180) / Math.PI), n = Math.max(3, Math.round(long / 0.21)), half = width / 2, sag = ropes ? half * 0.2 : 0
  const planks = Array.from({ length: n }, (_, i) => { const u = ((i + 0.5) / n - 0.5) * long, k = half * (0.95 + hash(seed, i, 2) * 0.1) - sag * Math.cos((u / long) * Math.PI), s = (hash(seed, i, 3) - 0.5) * 0.05, w = (long / n) * 0.46; return poly(on([u - w, -k + s], [u + w, -k - s], [u + w, k - s], [u - w, k + s]), { fill: FLOOR, w: 1.3, waver: 0.3 }) }).join('')
  const ends = [-1, 1].flatMap((k) => [-1, 1].map((j) => [(j * long) / 2, k * half * 0.94]))
  return planks + [-1, 1].map((k) => line(on([-long / 2, k * half * 0.94], [0, k * (half * 0.94 - sag)], [long / 2, k * half * 0.94]), { w: ropes ? 1.8 : 3.4, waver: 0.5 })).join('') + on(...ends).map((p) => blot(...p, 0.07)).join('')
}

// ---- Camps -------------------------------------------------------------------
const TENTS = ['ridge', 'bell', 'lean']
// A tent with its door to the front, or with down the heap that is left of it.
export function shelter(x, y, turn = 0, { kind = 'ridge', w = 1.9, d = 2.5, down = false, seed = seedAt(x, y) } = {}) {
  known(kind, TENTS, 'tent')
  const on = about(x, y, turn), [a, b] = [w / 2, d / 2]
  if (down) { const rim = on(...Array.from({ length: 11 }, (_, i) => { const q = (i / 11) * TAU, k = 0.7 + hash(seed, i, 2) * 0.35; return [Math.cos(q) * a * k, Math.sin(q) * b * k * 0.85] })), top = on([-a * 0.15, b * 0.1])[0]; return line(on([-a, -b * 0.6], [a * 0.7, b * 0.9]), { w: 3 }) + poly(rim, { fill: FLOOR, w: 2 }) + [0, 2, 3, 5, 7, 8, 10].map((i) => line([mix(top, rim[i], 0.15), mix(top, rim[i], 0.8)], { w: 1.1 })).join('') }
  const ropes = (points) => points.map(([u, v]) => { const long = Math.hypot(u, v), out = [u + (u / long) * 0.28, v + (v / long) * 0.28]; return line(on([u, v], out), { w: 0.9, waver: 0 }) + blot(...on(out)[0], 0.035) }).join('')
  if (kind === 'bell') { const rim = on(...Array.from({ length: 12 }, (_, i) => { const q = ((i + 0.5) / 12) * TAU + Math.PI / 2; return [Math.cos(q) * a, Math.sin(q) * b] })), mid = [x, y]; return ropes([1, 3, 5, 7, 9].map((i) => { const q = (i / 10) * TAU; return [Math.cos(q) * a, Math.sin(q) * b] })) + poly(rim, { fill: FLOOR, w: 2.2 }) + rim.map((p) => line([mix(mid, p, 0.12), p], { w: 1, waver: 0.3 })).join('') + poly([on([0, b * 0.34])[0], mix(rim[11], rim[0], 0.12), mix(rim[11], rim[0], 0.88)], { fill: INK, w: 1.2 }) + blot(x, y, 0.09) }
  const shade = (u) => ink(Array.from({ length: Math.round(d / 0.17) }, (_, i) => { const v = -b + 0.12 + i * 0.17; return flick(on([u, v])[0], on([u * 0.45, v])[0], 1.2) }).join(''))
  if (kind === 'lean') return ropes([[-a, b], [a, b]]) + poly(on([-a, -b], [a, -b], [a, b], [-a, b]), { fill: FLOOR, w: 2 }) + [-0.5, 0, 0.5].map((t) => line(on([a * t, -b * 0.9], [a * t, b * 0.7]), { w: 0.9 })).join('') + line(on([-a, b], [a, b]), { w: 3.6 })
  // The slope away from the light is the one with strokes on it.
  const h = (turn * Math.PI) / 180, away = Math.cos(h) + Math.sin(h) > 0 ? 1 : -1
  return ropes([[-a, -b], [a, -b], [a, b], [-a, b]]) + poly(on([-a, -b], [a, -b], [a, b], [-a, b]), { fill: FLOOR, w: 2.2 }) + shade(away * a) + line(on([0, -b - 0.08], [0, b + 0.08]), { w: 1.8 }) + poly(on([0, b * 0.5], [-a * 0.32, b], [a * 0.32, b]), { fill: INK, w: 1.2, waver: 0.2 })
}
export const bedroll = (x, y, turn = 0) => { const on = about(x, y, turn); return poly(on([-0.33, -0.78], [0.33, -0.78], [0.33, 0.78], [-0.33, 0.78]), { fill: FLOOR, w: 1.8 }) + poly(on([-0.22, -0.7], [0.22, -0.7], [0.22, -0.46], [-0.22, -0.46]), { w: 1 }) + line(on([-0.33, -0.3], [0.33, -0.36]), { w: 1.2 }) }
// A wall of stakes along a line, with a share of them gone.
export const palisade = (points, { post = 0.24, gone = 0, seed = seedAt(...points[0]) } = {}) => { const way = course(points), n = Math.max(2, Math.round(way.length / post)); return Array.from({ length: n + 1 }, (_, i) => { const [x, y] = way.at((i / n) * way.length); return hash(seed, i, 6) < gone ? '' : circle(x, y, post * 0.47, { fill: FLOOR, w: 1.7, n: 7, waver: 0.2 }) + blot(x + 0.02, y + 0.02, 0.03) }).join('') }
// A lookout on legs, with its ladder down the front.
export const lookout = (x, y, turn = 0, size = 1.7) => { const on = about(x, y, turn), s = size / 2; return poly(on([-0.18, s], [0.18, s], [0.18, s + 0.7], [-0.18, s + 0.7]), { fill: FLOOR, w: 1.4 }) + [0.15, 0.35, 0.55].map((v) => line(on([-0.18, s + v], [0.18, s + v]), { w: 1.2, waver: 0 })).join('') + poly(on([-s, -s], [s, -s], [s, s], [-s, s]), { fill: FLOOR, w: 2.4 }) + [-0.6, -0.2, 0.2, 0.6].map((t) => line(on([-s * 0.86, s * t], [s * 0.86, s * t]), { w: 1 })).join('') + poly(on([-s * 0.86, -s * 0.86], [s * 0.86, -s * 0.86], [s * 0.86, s * 0.86], [-s * 0.86, s * 0.86]), { w: 1.2 }) + on([-s, -s], [s, -s], [s, s], [-s, s]).map(([u, v]) => blot(u, v, 0.1)).join('') }
export const torch = (x, y, { lit = true } = {}) => blot(x, y, 0.09) + (lit ? ink(Array.from({ length: 6 }, (_, i) => flick(polar(x, y, 0.17, (i / 6) * TAU), polar(x, y, 0.34, (i / 6) * TAU), 1.6)).join('')) : circle(x, y, 0.15, { w: 1, n: 8 }))
// A handcart, with its shafts to the west at turn 0.
export const cart = (x, y, turn = 0) => { const on = about(x, y, turn); return line(on([-0.5, -0.24], [-1.16, -0.2], [-1.16, 0.2], [-0.5, 0.24]), { w: 1.8 }) + [-1, 1].map((k) => poly(on([0, k * 0.52], [0.7, k * 0.52], [0.7, k * 0.68], [0, k * 0.68]), { fill: INK, w: 1.2 })).join('') + poly(on([-0.5, -0.5], [1.14, -0.5], [1.14, 0.5], [-0.5, 0.5]), { fill: FLOOR, w: 2.1 }) + [-0.24, 0, 0.24].map((v) => line(on([-0.42, v], [1.06, v]), { w: 1 })).join('') }
export const rack = (x, y, w = 1.7, turn = 0) => { const on = about(x, y, turn), n = Math.max(3, Math.round(w / 0.36)); return Array.from({ length: n }, (_, i) => { const u = -w / 2 + ((i + 0.5) / n) * w, long = i % 2 ? 0.42 : 0.62; return line(on([u, -0.14], [u, long]), { w: 1.8, waver: 0 }) + (i % 2 ? line(on([u - 0.08, 0.1], [u + 0.08, 0.1]), { w: 1.8, waver: 0 }) : poly(on([u - 0.06, long], [u, long + 0.18], [u + 0.06, long]), { fill: INK, w: 1, waver: 0 })) }).join('') + poly(on([-w / 2, -0.2], [w / 2, -0.2], [w / 2, -0.04], [-w / 2, -0.04]), { fill: FLOOR, w: 1.8 }) }

// ---- Markets -----------------------------------------------------------------
// A stall with its counter to the front and a striped awning over the rest.
export function stall(x, y, turn = 0, { w = 2, d = 1.35, seed = seedAt(x, y) } = {}) {
  const on = about(x, y, turn), [a, b] = [w / 2, d / 2], n = Math.max(4, Math.round(w / 0.26)), edge = b - 0.4
  return poly(on([-a, edge], [a, edge], [a, b], [-a, b]), { fill: FLOOR, w: 2 }) + Array.from({ length: Math.round(w / 0.24) }, (_, i) => circle(...on([-a + 0.14 + i * 0.24, b - 0.17 + (hash(seed, i, 3) - 0.5) * 0.1])[0], 0.055 + hash(seed, i, 4) * 0.03, { fill: hash(seed, i, 5) < 0.3 ? INK : FLOOR, w: 1, n: 7 })).join('') + poly(on([-a - 0.05, -b], [a + 0.05, -b], [a + 0.05, edge], [-a - 0.05, edge]), { fill: FLOOR, w: 2.1 }) + Array.from({ length: n }, (_, i) => (i % 2 ? poly(on([-a + (i / n) * w, -b + 0.03], [-a + ((i + 1) / n) * w, -b + 0.03], [-a + ((i + 1) / n) * w, edge - 0.03], [-a + (i / n) * w, edge - 0.03]), { fill: '#b7a67f', w: 1 }) : '')).join('')
}
export const blanket = (x, y, turn = 0, { w = 1.4, d = 1, seed = seedAt(x, y) } = {}) => { const on = about(x, y, turn), [a, b] = [w / 2, d / 2]; return poly(on([-a, -b], [a, -b], [a, b], [-a, b]), { fill: FLOOR, w: 1.7 }) + poly(on([-a + 0.1, -b + 0.1], [a - 0.1, -b + 0.1], [a - 0.1, b - 0.1], [-a + 0.1, b - 0.1]), { w: 1, dash: '5 4' }) + Array.from({ length: 6 }, (_, i) => circle(...on([-a + 0.3 + (i % 3) * (w - 0.6) * 0.5, -b * 0.36 + Math.floor(i / 3) * b * 0.72])[0], 0.07 + hash(seed, i, 2) * 0.04, { fill: FLOOR, w: 1.2, n: 8 })).join('') }
// Stones round water: a fountain with its spout in the middle, or a well with its beam.
const kerb = (x, y, r, thick) => circle(x, y, r, { fill: FLOOR, w: 2.3 }) + circle(x, y, r - thick, { fill: '#cfc4a4', w: 1.6 }) + Array.from({ length: Math.round(r * 13) }, (_, i, all) => { const a = (i / Math.round(r * 13)) * TAU; return line([polar(x, y, r - thick, a), polar(x, y, r, a)], { w: 1.1, waver: 0 }) }).join('')
export const fountain = (x, y, r = 1) => kerb(x, y, r, 0.2) + [0.42, 0.6].map((k, i) => circle(x, y, r * k, { w: 1, dash: `${7 + i * 4} 6` })).join('') + circle(x, y, r * 0.2, { fill: FLOOR, w: 1.8 }) + blot(x, y, r * 0.08)
export const well = (x, y, r = 0.55) => kerb(x, y, r, 0.16) + blot(x, y, r * 0.42) + poly([[x - r * 1.2, y - 0.06], [x + r * 1.2, y - 0.06], [x + r * 1.2, y + 0.06], [x - r * 1.2, y + 0.06]], { fill: FLOOR, w: 1.6 })

// ---- Stonework ---------------------------------------------------------------
const STATES = ['standing', 'broken', 'fallen']
// A column on its base: whole, broken off, or lying the way that `turn` says, clockwise
// from the east in degrees.
export function column(x, y, r = 0.34, { state = 'standing', turn = 30, length = r * 8, seed = seedAt(x, y) } = {}) {
  known(state, STATES, 'state of a column')
  const b = r * 1.3, base = poly(box(x, y, b * 2, b * 2), { fill: FLOOR, w: 1.8 })
  if (state === 'standing') return base + circle(x, y, r, { fill: INK, w: 1.5 }) + circle(x - r * 0.08, y - r * 0.08, r * 0.62, { fill: FLOOR, w: 1 })
  const stump = circle(x, y, r * 0.95, { fill: FLOOR, w: 1.7 }) + poly(Array.from({ length: 7 }, (_, i) => polar(x, y, r * (0.4 + hash(seed, i, 2) * 0.4), (i / 7) * TAU)), { w: 1.2, waver: 0.2 })
  if (state === 'broken') return base + stump + rubble(x + r * 0.7, y + r * 0.9, r * 1.3, 6, Math.floor(hash(seed, 1) * 99))
  const n = Math.max(2, Math.round(length / (r * 2.1))), one = length / n
  return base + stump + Array.from({ length: n }, (_, i) => { const [cx, cy] = laid([[r * 1.5 + (i + 0.5) * one * 1.03, (hash(seed, i, 3) - 0.5) * r * (0.2 + i * 0.16)]], x, y, turn)[0], on = about(cx, cy, turn + (hash(seed, i, 4) - 0.5) * (8 + i * 6)), h = one * 0.46; return poly(on([-h, -r], [h, -r], [h, r], [-h, r]), { fill: FLOOR, w: 1.9 }) + [-0.5, 0, 0.42, 0.72].map((t) => line(on([-h * 0.8, r * t], [h * 0.8, r * t]), { w: t > 0.2 ? 1.5 : 0.9, waver: 0.2 })).join('') }).join('')
}
// A floor of flagstones in an outline. gone is the share of them that is missing.
export function paved(area, { size = 0.8, gone = 0, seed = seedAt(...centre(area)) } = {}) {
  const turn = ((((lie(area)[0] * 180) / Math.PI + 45) % 90) + 90) % 90 - 45, [cx, cy] = centre(area), back = laid(area.map(([x, y]) => [x - cx, y - cy]), 0, 0, -turn), us = back.map(([u]) => u), vs = back.map(([, v]) => v), [l, t, k, b] = [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)], rows = Math.max(1, Math.round((b - t) / size)), cols = Math.max(1, Math.round((k - l) / size)), high = (b - t) / rows, wide = (k - l) / cols
  let stones = ''
  for (let j = 0; j < rows; j++) for (let i = j % 2 ? -1 : 0; i < cols; i++) {
    const joint = (n) => (n <= 0 ? l : n >= cols ? k : l + (n + (j % 2 ? 0.5 : 0) + (hash(n, j, seed) - 0.5) * 0.4) * wide), [p, q, top, foot] = [joint(i) + 0.03, joint(i + 1) - 0.03, t + j * high + 0.03, t + (j + 1) * high - 0.03], [mx, my] = laid([[(p + q) / 2, (top + foot) / 2]], cx, cy, turn)[0]
    if (q - p < 0.05 || (!inside(area, mx, my) && offEdge(area, [mx, my]) > size) || hash(i * 31 + j, 7, seed) < gone) continue
    const corners = laid([[p, top], [q, top], [q, foot], [p, foot]], cx, cy, turn)
    stones += poly(corners, { fill: FLOOR, w: 1, waver: 0.5 })
    if (hash(i, j, seed + 3) < 0.05 + gone * 0.5) stones += line([mix(corners[0], corners[1], hash(i, j, seed + 4)), [mx, my], mix(corners[2], corners[3], hash(i, j, seed + 5))], { w: 0.9 })
  }
  const d = `M${area.map(at).join('L')}Z`, id = idOf('flags', d)
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})" opacity=".62">${stones}</g>`
}
// The steps up to a raised floor, round the outside of it.
export function podium(area, { steps = 2, tread = 0.3 } = {}) {
  const d = `M${area.map(at).join('L')}Z`, step = (k, by, color) => `<path d="${d}" fill="${color}" stroke="${color}" stroke-width="${f((k * tread * 2) * 50 + by)}"/>`
  return `<g stroke-linejoin="miter">${Array.from({ length: steps + 1 }, (_, i) => step(steps - i, i ? 2.6 : 4.6, INK) + step(steps - i, i ? 0 : -0.4, FLOOR)).join('')}</g>`
}
// A wall along a line: solid ink, or with low the outline of what is left of it.
export function stoneWall(points, width = 0.5, { low = false } = {}) {
  const d = `M${points.map(at).join('L')}`, seed = seedAt(...points[0])
  if (!low) return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(width * 50)}" stroke-linejoin="miter"/>`
  const way = course(points), n = Math.max(1, Math.round(way.length / 0.42))
  return `<g>${Array.from({ length: n * 2 }, (_, i) => { const [x, y, h] = way.at(((Math.floor(i / 2) + 0.5) / n) * way.length), side = i % 2 ? 0.25 : -0.25; return hash(seed, i, 3) < 0.22 ? '' : poly(laid(box(0, 0, 0.36, width * 0.44), x - Math.sin(h) * side * width, y + Math.cos(h) * side * width, (h * 180) / Math.PI + (hash(seed, i, 4) - 0.5) * 14), { fill: FLOOR, w: 1.6, waver: 0.3 }) }).join('')}</g>`
}

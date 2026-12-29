// The sea in pen and ink: waves, shoals and reefs, a whirlpool, the wake of a ship and what
// floats after a wreck. They go under the ships. Sizes are in cells, and what is left to
// chance comes from the place.
import { INK, FLOOR, pt, f, line, poly, circle, blot, flick, quill, polar, TAU } from './pen.mjs'
import { WASH } from './props.mjs'
import { boulder } from './outdoors.mjs'
import { spar } from './ships.mjs'
import { hash, seedAt } from '../core/random.mjs'
import { scatter, course, inside, smooth } from '../core/geometry.mjs'
import { laid } from '../core/polygon.mjs'
import { CORALS } from '../core/sea.mjs'

const known = (name, all, what) => { if (!all.includes(name)) throw new Error(`there is no such ${what} as ${name}: choose from ${all.join(', ')}`) }
const luck = (x, y, s) => hash(Math.round(x * 50), Math.round(y * 50), s), ink = (d, fill = INK) => (d ? `<path d="${d}" fill="${fill}"/>` : ''), at = ([x, y]) => pt(x, y).map(f).join(' ')

// Waves over an area, which run the way `heading` says, clockwise from the east in degrees.
// height is how high they stand, from 0 to 1, and density how close they come.
export function waves(area, { heading = 90, height = 0.5, density = 1, seed = 4 } = {}) {
  let d = ''
  for (const [x, y] of scatter(area, 1.35 / Math.sqrt(density), { seed, stray: 0.8 })) {
    // Two or three hollows with a crest between them, and a shorter line under each.
    const a = heading - 90 + (luck(x, y, 1) - 0.5) * 16, wide = (0.32 + luck(x, y, 2) * 0.4) * (0.75 + height * 0.7), deep = 0.06 + height * 0.12, n = 2 + (luck(x, y, 3) < height ? 1 : 0), on = (...points) => laid(points, x, y, a)
    const hollow = (k, from = 0, to = 1, low = 0) => Array.from({ length: 7 }, (_, i) => { const t = from + ((to - from) * i) / 6; return [((k + t) / n - 0.5) * 2 * wide, Math.sin(t * Math.PI) * deep + low] }), crest = on(...Array.from({ length: n }, (_, k) => hollow(k)).flat())
    if (!crest.every((p) => inside(area, ...p))) continue
    d += quill(crest, [0.6, 2, 0.6])
    for (let k = 0; k < n; k++) if (luck(x + k, y, 5) < 0.3 + height * 0.7) d += quill(on(...hollow(k, 0.2, 0.62 + luck(x + k, y, 6) * 0.2, 0.07 + height * 0.05)), [0.4, 1.3, 0.4])
  }
  return `<g opacity=".72">${ink(d)}</g>`
}
// Where the bottom comes near enough to be seen: a dotted edge, and dots inside it.
export function shoal(area, { seed = 6 } = {}) {
  const edge = smooth(area, { closed: true, step: 0.2 }), dots = scatter(area, 0.42, { seed, stray: 0.9 }).filter(([x, y]) => luck(x, y, seed) < 0.7).map(([x, y]) => blot(x, y, 0.018 + luck(x, y, seed + 1) * 0.02)).join('')
  return `<path d="M${edge.map(at).join('L')}Z" fill="${WASH}" fill-opacity=".09" stroke="${INK}" stroke-width="1.7" stroke-dasharray="1 7" stroke-linecap="round"/><g opacity=".7">${dots}</g>`
}
// Broken rings of water about a place.
const rings = (x, y, r, seed, count = 2) => Array.from({ length: count }, (_, k) => Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU + luck(x, y, seed + k) * TAU, far = r * (1.24 + k * 0.3), to = a + 0.5 + luck(x + i, y, seed + k + 3) * 0.6; return line([0, 0.33, 0.67, 1].map((t) => polar(x, y, far, a + (to - a) * t)), { w: 1.2 - k * 0.2, waver: 0.2, opacity: 0.8 }) }).join('')).join('')
// A rock that breaks the water, or with awash one that the sea runs over.
export const seaRock = (x, y, r = 0.4, { awash = false, seed = seedAt(x, y) } = {}) => rings(x, y, r, 7, r > 0.3 ? 2 : 1) + (awash ? poly(Array.from({ length: 8 }, (_, i) => polar(x, y, r * (0.8 + hash(seed, i, 2) * 0.28), (i / 8) * TAU)), { w: 1.5, dash: '5 5', waver: 0.4 }) + line([[x - r * 0.5, y], [x - r * 0.2, y - r * 0.2], [x + r * 0.15, y], [x + r * 0.5, y - r * 0.18]], { w: 1.3 }) : boulder(x, y, r, { seed }))
// A head of coral. form is one of CORALS, and turn is the way a fan faces.
export function coral(x, y, r = 0.36, { seed = seedAt(x, y), form = CORALS[Math.floor(hash(seed, 1) * CORALS.length)], turn = hash(seed, 3) * 360 } = {}) {
  known(form, CORALS, 'coral')
  if (form === 'brain') return circle(x, y, r * 0.9, { fill: FLOOR, w: 1.6, rough: 0.12 }) + [0.62, 0.34].map((k) => line(Array.from({ length: 15 }, (_, i) => polar(x, y, r * (k + (i % 2 ? 0.1 : -0.06)), (i / 14) * TAU + hash(seed, 2))), { w: 1.1, waver: 0 })).join('')
  const fan = form === 'fan', n = 7, spread = fan ? 2.4 : TAU, from = ((turn + 90) / 360) * TAU - (fan ? (spread * (n - 1)) / n / 2 : 0)
  return Array.from({ length: n }, (_, i) => { const a = from + (i / n) * spread, long = r * (0.7 + hash(seed, i, 4) * 0.35), knee = polar(x, y, long * 0.55, a); return line([[x, y], knee, polar(...knee, long * 0.45, a - 0.42)], { w: 2, waver: 0.2 }) + line([knee, polar(...knee, long * 0.42, a + 0.45)], { w: 1.6, waver: 0 }) }).join('') + blot(x, y, r * 0.12)
}
// A whirlpool, as deep as `depth` says from 0 to 1, that turns with the clock or with spin
// of -1 against it.
export function whirlpool(x, y, r = 3, { depth = 0.8, spin = 1, seed = seedAt(x, y) } = {}) {
  const place = (t, a) => polar(x, y, r * (1 - t) ** 1.2, a + spin * (t * 2 + t ** 3 * 4.6)), n = Math.round(16 + r * 9)
  let d = ''
  for (let i = 0; i < n; i++) { const a = ((i + hash(seed, i, 1) * 0.8) / n) * TAU, from = hash(seed, i, 2) * 0.62, to = Math.min(0.9, from + 0.16 + hash(seed, i, 3) * 0.24); d += quill(Array.from({ length: 10 }, (_, k) => place(from + ((to - from) * k) / 9, a)), [0.6, 1.6 + from * 2.6, 0.8]) }
  return circle(x, y, r * 0.98, { w: 1.3, dash: '12 9', waver: 2 }) + `<circle cx="${at([x, y]).split(' ')[0]}" cy="${at([x, y]).split(' ')[1]}" r="${f(r * 50 * 0.6)}" fill="${WASH}" opacity=".16"/>` + ink(d) + circle(x, y, r * 0.09 * (0.5 + depth), { fill: INK, w: 2, rough: 0.1 })
}
// What a ship under way leaves: lines that spread from her sides, and broken water behind
// her along a line that ends at her stern. width is how broad she is, and speed goes from
// 0 to 1.
export function wake(points, width = 3, { speed = 0.6, outline } = {}) {
  const way = course(points), n = way.length, off = (s, by) => { const [x, y, a] = way.at(Math.max(0, Math.min(n, s))); return [x - Math.sin(a) * by, y + Math.cos(a) * by] }, wide = (s) => width * (0.34 + ((n - s) / Math.max(1, n)) * (0.5 + speed * 0.5))
  let d = ''
  for (const k of [-1, 1]) for (const [j, s] of way.every(0.62).slice(0, -1).map((_, i) => [i, n - i * 0.62])) { const [x, y] = off(s, 0), old = s / n; if (luck(x, y, k + 3) < 0.35 + old * 0.65 && s > 0.7) d += quill([off(s, k * wide(s)), off(s - 0.25, k * wide(s - 0.25) * 1.02), off(s - 0.55, k * wide(s - 0.55))], [0.6, 2.2 * old + 0.5, 0.5]); if (j % 2 && luck(x, y, k + 9) < old) d += quill([off(s, k * wide(s) * 0.4), off(s - 0.3, k * wide(s) * 0.46), off(s - 0.6, k * wide(s) * 0.42)], [0.5, 1.5, 0.5]) }
  // Along her sides the sea lies in lines like those of the hull.
  return ink(d) + (outline ? line([...outline, outline[0]].map(([x, y], _, all) => { const [cx, cy] = [all.reduce((sum, p) => sum + p[0], 0) / all.length, all.reduce((sum, p) => sum + p[1], 0) / all.length], far = Math.hypot(x - cx, y - cy); return [x + ((x - cx) / far) * 0.26, y + ((y - cy) / far) * 0.26] }), { w: 1.2, dash: '16 8 5 9', waver: 0.6, opacity: 0.75 }) : '')
}
const DRIFT = ['plank', 'barrel', 'crate', 'spar', 'cloth']
// Something afloat after a wreck: a plank, barrel, crate, spar or cloth.
export function flotsam(x, y, turn = 0, { what = 'plank', size = 0.4, seed = seedAt(x, y) } = {}) {
  known(what, DRIFT, 'flotsam')
  const on = (...points) => laid(points, x, y, turn), S = size, lap = (v, k = 1) => line(on([-S * 1.1 * k, v], [-S * 0.4 * k, v + 0.05], [S * 0.3 * k, v - 0.02], [S * 1.1 * k, v + 0.03]), { w: 1.1, waver: 0.6, opacity: 0.75 })
  if (what === 'plank') return poly(on([-S, -0.09], [-S * 0.86, 0], [-S * 1.02, 0.09], [S * 0.92, 0.09], [S * 1.04, 0.01], [S * 0.9, -0.09]), { fill: FLOOR, w: 1.6 }) + line(on([-S * 0.6, 0], [S * 0.5, 0.01]), { w: 0.8 }) + lap(0.2, 0.8)
  if (what === 'barrel') return poly(on([-S * 0.9, -S * 0.5], [0, -S * 0.72], [S * 0.9, -S * 0.5], [S * 0.9, S * 0.5], [0, S * 0.72], [-S * 0.9, S * 0.5]), { fill: FLOOR, w: 1.8 }) + [-0.5, 0.5].map((k) => line(on([k * S, -S * 0.6], [k * S, S * 0.6]), { w: 1.8 })).join('') + lap(S * 0.98)
  if (what === 'crate') return poly(on([-S * 0.8, -S * 0.8], [S * 0.8, -S * 0.8], [S * 0.8, S * 0.8], [-S * 0.8, S * 0.8]), { fill: FLOOR, w: 1.9 }) + line(on([-S * 0.8, -S * 0.8], [S * 0.8, S * 0.8]), { w: 1.4 }) + lap(S * 1.02)
  if (what === 'spar') return spar(on([-S, 0], [S, 0]), 0.14, { broken: true, seed }) + lap(0.22, 0.8)
  return poly(Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU, k = S * (0.7 + hash(seed, i, 2) * 0.5); return on([Math.cos(a) * k, Math.sin(a) * k * 0.76])[0] }), { fill: FLOOR, w: 1.6, waver: 1 }) + line(on([-S * 0.5, -S * 0.1], [0, -S * 0.26], [S * 0.5, 0]), { w: 1.1 }) + lap(S * 0.86, 0.8)
}

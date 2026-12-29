// Ships in pen and ink, as a plan of their decks. What is over a deck, her yards and sails,
// is dashed, so that the deck can be read through it. A thing with a front has it down the
// page at turn 0. Sizes are in cells, and what is left to chance comes from the place.
import { INK, PAPER, FLOOR, pt, f, line, poly, circle, blot, flick, polar, TAU } from './pen.mjs'
import { WASH, table } from './props.mjs'
import { hash, seedAt } from '../core/random.mjs'
import { mix, course, smooth } from '../core/geometry.mjs'
import { laid, strokes, centre } from '../core/polygon.mjs'
import { hullOf } from '../core/ship.mjs'

const known = (name, all, what) => { if (!all.includes(name)) throw new Error(`there is no such ${what} as ${name}: choose from ${all.join(', ')}`) }
const about = (x, y, turn = 0) => (...points) => laid(points, x, y, turn), ink = (d, fill = INK) => `<path d="${d}" fill="${fill}"/>`, at = ([x, y]) => pt(x, y).map(f).join(' ')
// The corners of a box w across and d deep about 0, 0.
const box = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]
// Long thin strokes over a deck for its planks, with the end of one here and there.
const planks = (area, turn, gap = 0.31) => {
  const runs = strokes(area, (turn * Math.PI) / 180, gap), a = ((turn + 90) * Math.PI) / 180
  return `<path d="${runs.map(([p, q]) => `M${at(p)}L${at(q)}`).join('')}${runs.flatMap(([p, q]) => { const long = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(long / 3.2); return Array.from({ length: n }, (_, i) => { const e = mix(p, q, (i + 0.2 + hash(Math.round(p[1] * 40), i, 3) * 0.7) / n); return `M${at(e)}L${at([e[0] + Math.cos(a) * gap, e[1] + Math.sin(a) * gap])}` }) }).join('')}" fill="none" stroke="${INK}" stroke-width=".9" opacity=".38"/>`
}

// ---- Hulls and decks -----------------------------------------------------------
// A hull from above: her outline, and the floor inside it. Her timbers show between them.
export function hull(outline, floor, { turn = 0, level = 0 } = {}) {
  const ring = course([...outline, outline[0]]), ribs = ring.every(level < 0 ? 0.42 : 0.7).slice(0, -1).map(([x, y, a]) => `M${at([x, y])}L${at([x - Math.sin(a) * 0.3, y + Math.cos(a) * 0.3])}`).join('')
  return poly(outline, { fill: level < 0 ? '#cdbb96' : PAPER, w: 4.6, waver: 0.6 }) + `<path d="${ribs}" stroke="${INK}" stroke-width="${level < 0 ? 2.4 : 1.4}"/>` + poly(floor, { fill: FLOOR, w: 2.4, waver: 0.5 }) + planks(floor, turn)
}
// A deck raised over the rest, with rails where nobody goes down.
export function raisedDeck(area, { turn = 0, rails = [] } = {}) {
  const [cx, cy] = centre(area)
  return poly(area, { fill: FLOOR, w: 2.2, waver: 0.5 }) + planks(area, turn) + rails.map((rail) => {
    // Strokes down from the edge show which side is the lower.
    const [a, b] = [rail[0], rail.at(-1)], h = Math.atan2(b[1] - a[1], b[0] - a[0]), side = Math.sign((b[0] - a[0]) * (cy - a[1]) - (b[1] - a[1]) * (cx - a[0])) || 1, places = course(rail)
    return ink(places.every(0.12).map(([x, y], i) => flick([x, y], polar(x, y, i % 2 ? 0.3 : 0.19, h - (side * Math.PI) / 2), 1.5)).join('')) + line(rail, { w: 3.6 }) + places.every(0.42).map(([x, y]) => blot(x, y, 0.062)).join('')
  }).join('')
}
// Where a deck has given way.
export function hole(area, { turn = 0, seed = 3 } = {}) {
  const a = (turn * Math.PI) / 180, rim = area.flatMap((p, i) => [0, 0.5].map((t, k) => { const [x, y] = mix(p, area[(i + 1) % area.length], t), by = (k ? 1 : -1) * (0.04 + hash(seed, i, k) * 0.15); return [x + Math.cos(a) * by, y + Math.sin(a) * by] }))
  return poly(rim, { fill: '#17110c', w: 1.8, waver: 0 })
}

// ---- Ways up and down ------------------------------------------------------------
const HATCHES = ['open', 'grate', 'closed']
// A hatch w across and d deep: open, with a ladder down it, under a grating, or closed.
export function hatch(x, y, turn = 0, { state = 'closed', w = 1.2, d = 1.2 } = {}) {
  known(state, HATCHES, 'hatch')
  const on = about(x, y, turn), inner = box(w - 0.14, d - 0.14), frame = poly(on(...box(w, d)), { fill: FLOOR, w: 2.6 }), bar = (a, b, o) => line(on(a, b), { w: 1.2, waver: 0.2, ...o })
  let s = ''
  if (state === 'open') { s = poly(on(...inner), { fill: '#17110c', w: 1.4 }); for (const k of [-1, 1]) s += bar([k * w * 0.25, -d * 0.42], [k * w * 0.25, d * 0.42], { ink: PAPER, w: 1.8 }); for (let i = 0; i < 6; i++) s += bar([-w * 0.25, (i / 5 - 0.5) * d * 0.72], [w * 0.25, (i / 5 - 0.5) * d * 0.72], { ink: PAPER, w: 2 }) } else if (state === 'grate') {
    for (let u = -w / 2 + 0.2; u < w / 2 - 0.1; u += 0.17) s += bar([u, -d / 2 + 0.07], [u, d / 2 - 0.07], { w: 1.8 })
    for (let v = -d / 2 + 0.2; v < d / 2 - 0.1; v += 0.17) s += bar([-w / 2 + 0.07, v], [w / 2 - 0.07, v], { w: 1.8 })
    s += poly(on(...inner), { w: 1.4 })
  } else { for (let u = -w / 2 + 0.26; u < w / 2 - 0.1; u += 0.22) s += bar([u, -d / 2 + 0.07], [u, d / 2 - 0.07], { w: 0.9 }); s += poly(on(...inner), { w: 1.4 }) + circle(x, y, 0.09, { w: 1.6, n: 9 }) }
  return frame + s
}
// A ladder that goes up from here, with its foot to the front.
export function ladder(x, y, turn = 0, { w = 0.9, d = 1.2 } = {}) {
  const on = about(x, y, turn), k = w * 0.32, h = d / 2
  return poly(on([-k, -h], [k, -h], [k * 0.9, h], [-k * 0.9, h]), { fill: FLOOR, w: 0.8, opacity: 0.9 }) + Array.from({ length: 7 }, (_, i) => { const v = (i / 6 - 0.5) * d * 0.84; return line(on([-k, v], [k, v]), { w: 1.7, waver: 0.2 }) }).join('') + [-1, 1].map((s) => line(on([s * k, -h], [s * k * 0.9, h]), { w: 3 })).join('') + ink([-1, 1].map((s) => flick(on([s * k * 0.5, -h - 0.05])[0], on([0, -h - 0.26])[0], 2.4)).join(''))
}
// A flight of a few steps, w across and d deep, with its foot to the front.
export function steps(x, y, turn = 0, { w = 0.9, d = 1, n = 5 } = {}) {
  const on = about(x, y, turn)
  return poly(on(...box(w, d)), { fill: FLOOR, w: 2.2 }) + Array.from({ length: n - 1 }, (_, i) => { const v = -d / 2 + ((i + 1) / n) * d; return line(on([-w / 2, v], [w / 2, v]), { w: 1.2 + i * 0.12, waver: 0.3 }) }).join('')
}

// ---- Masts, sails and rigging ------------------------------------------------------
const MASTS = ['standing', 'broken', 'below']
// A mast through a deck: standing, broken off, or as it is below, where it only passes.
export function mast(x, y, r = 0.24, { state = 'standing', seed = seedAt(x, y) } = {}) {
  known(state, MASTS, 'mast')
  if (state === 'broken') { const rim = Array.from({ length: 16 }, (_, i) => polar(x, y, r * (i % 2 ? 0.55 + hash(seed, i, 2) * 0.2 : 1 + hash(seed, i, 3) * 0.3), (i / 16) * TAU)); return circle(x, y, r * 1.36, { fill: FLOOR, w: 1.6 }) + poly(rim, { fill: FLOOR, w: 1.8, waver: 0 }) + blot(x, y, r * 0.3) }
  return circle(x, y, r * 1.36, { fill: FLOOR, w: 1.6 }) + (state === 'below' ? circle(x, y, r, { fill: '#8f7d60', w: 2.2 }) + blot(x, y, r * 0.3) : circle(x, y, r, { fill: INK, w: 1.4 }) + circle(x - r * 0.12, y - r * 0.12, r * 0.42, { fill: FLOOR, w: 0.8, n: 9 }))
}
// A spar from its butt to its tip: a bowsprit, or with broken a mast that has come down.
export function spar(points, width = 0.26, { broken = false, seed = 1 } = {}) {
  const [a, b] = [points[0], points.at(-1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]), on = about(...a, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI), k = width / 2, butt = broken ? Array.from({ length: 7 }, (_, i) => [i % 2 ? 0.05 : -0.12 - hash(seed, i, 4) * 0.22, k * (1 - i / 3)]) : [[0, k], [0, -k]]
  return poly(on(...butt, [long * 0.5, -k * 0.94], [long, -k * 0.5], [long, k * 0.5], [long * 0.5, k * 0.94]), { fill: FLOOR, w: 2.2, waver: 0.4 }) + Array.from({ length: Math.floor(long / 1.3) }, (_, i) => { const u = 0.7 + i * 1.3, half = k * (u < long / 2 ? 0.96 : 0.94 - 0.44 * (u / long - 0.5) * 2); return line(on([u, -half], [u, half]), { w: 2, waver: 0 }) }).join('') + line(on([0.2, k * 0.36], [long * 0.8, k * 0.24]), { w: 0.9, waver: 0.5 })
}
const SAILS = ['none', 'furled', 'set']
// A yard from one end to the other, overhead, with a sail on it that is furled or set. A
// sail that is set fills to the right of the line, or with belly less than 0 to the left.
// down is for one that has fallen, which is no longer overhead.
export function yard(points, { width = 0.2, sail = 'none', belly = 1, down = false } = {}) {
  known(sail, SAILS, 'sail')
  const [a, b] = [points[0], points.at(-1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, on = about(...a, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI), k = Math.max(0.05, width * 0.42), wood = down ? poly(on([0, -k * 0.5], [long / 2, -k], [long, -k * 0.5], [long, k * 0.5], [long / 2, k], [0, k * 0.5]), { fill: FLOOR, w: 1.8 }) : [-1, 1].map((s) => line(on([0, s * k * 0.5], [long / 2, s * k], [long, s * k * 0.5]), { w: 1.7, dash: '11 5', waver: 0.4 })).join('')
  if (sail === 'none') return wood
  if (sail === 'furled') { const n = Math.max(5, Math.round(long / 0.42)), roll = on(...Array.from({ length: n * 2 + 1 }, (_, i) => { const t = 0.05 + (i / (n * 2)) * 0.9; return [t * long, k + (i % 2 ? 0.19 : 0.08) * Math.sin(Math.PI * t) ** 0.4] })); return wood + line(smooth(roll, { step: 0.09 }), { w: 1.3, waver: 0, dash: down ? undefined : '8 4' }) }
  const foot = on(...Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [t * long, belly * Math.sin(Math.PI * t) ** 0.62] }))
  return `<path d="M${foot.map(at).join('L')}Z" fill="${WASH}" fill-opacity=".1"/>` + line(foot, { w: 1.9, dash: '11 6', waver: 0.4 }) + Array.from({ length: Math.floor(long / 1.1) }, (_, i) => { const t = (i + 0.75) / Math.floor(long / 1.1 + 0.5); return t < 0.96 ? line(on([t * long, 0], [t * long, belly * Math.sin(Math.PI * t) ** 0.62]), { w: 0.8, dash: '4 6', waver: 0.3 }) : '' }).join('') + wood
}
// Her standing rigging: stays, each a line, and ladders of rope from two places at her side
// to one at the mast, as [near, far, top].
export const rigging = (lines = [], ladders = []) => lines.map((one) => line(one, { w: 1, dash: '3 6', waver: 0.4 })).join('') + ladders.map(([near, far, top]) => [0, 0.5, 1].map((t) => line([mix(near, far, t), top], { w: 0.9, waver: 0.3 })).join('') + [0.08, 0.19, 0.32, 0.47, 0.65].map((t) => line([mix(near, top, t), mix(far, top, t)], { w: 0.9, waver: 0 })).join('')).join('')

// ---- Guns and gear -------------------------------------------------------------------
// A gun on its carriage, with the muzzle to the front. It is two cells long, or as many
// times that as size says.
export function cannon(x, y, turn = 0, { size = 1 } = {}) {
  const on = (...points) => about(x, y, turn)(...points.map(([u, v]) => [u * size, v * size]))
  return [[-0.3, -0.36], [0.3, -0.36], [-0.27, 0.18], [0.27, 0.18]].map(([u, v]) => poly(on([u - 0.06, v - 0.11], [u + 0.06, v - 0.11], [u + 0.06, v + 0.11], [u - 0.06, v + 0.11]), { fill: INK, w: 1 })).join('') + poly(on([-0.25, -0.48], [0.25, -0.48], [0.19, 0.32], [-0.19, 0.32]), { fill: FLOOR, w: 1.9 }) + poly(on([-0.14, -0.58], [0.14, -0.58], [0.1, 1], [-0.1, 1]), { fill: INK, w: 1.6 }) + circle(...on([0, -0.65])[0], 0.07 * size, { fill: INK, w: 1, n: 8 }) + line(on([-0.045, -0.46], [-0.03, 0.84]), { w: 1.5, ink: PAPER, waver: 0 }) + line(on([-0.13, 0.94], [0.13, 0.94]), { w: 2.4 })
}
// A wheel on its stand.
export function helm(x, y, turn = 0) {
  const on = about(x, y, turn), spokes = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * TAU; return line(on([Math.cos(a) * 0.08, Math.sin(a) * 0.08], [Math.cos(a) * 0.5, Math.sin(a) * 0.5]), { w: 1.7, waver: 0 }) }).join('')
  return poly(on(...box(0.36, 0.72)), { fill: FLOOR, w: 1.6 }) + circle(x, y, 0.36, { fill: FLOOR, w: 2 }) + circle(x, y, 0.27, { w: 1.1 }) + spokes + circle(x, y, 0.08, { fill: INK, w: 1, n: 8 })
}
// A capstan with its bars in.
export const capstan = (x, y, r = 0.5) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU + 0.26; return line([polar(x, y, r * 0.4, a), polar(x, y, r * 1.2, a)], { w: 3, waver: 0 }) }).join('') + circle(x, y, r * 0.6, { fill: FLOOR, w: 2.2 }) + circle(x, y, r * 0.36, { w: 1.3 }) + blot(x, y, r * 0.14)
// An anchor, with its ring up the page and its arms to the front.
export function anchor(x, y, turn = 0, size = 0.6) {
  const on = about(x, y, turn), S = size, arc = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.12 + (i / 8) * 0.76); return [Math.cos(a) * S * 0.66, S * 0.2 + Math.sin(a) * S * 0.7] })
  return line(on([0, -S * 0.7], [0, S * 0.88]), { w: 3.6, waver: 0.2 }) + line(on(...arc), { w: 3.6, waver: 0 }) + [arc[0], arc.at(-1)].map(([u, v]) => { const k = Math.sign(u); return poly(on([u - k * S * 0.22, v + S * 0.06], [u + k * S * 0.04, v - S * 0.24], [u + k * S * 0.18, v + S * 0.12]), { fill: INK, w: 1.2, waver: 0 }) }).join('') + line(on([-S * 0.42, -S * 0.5], [S * 0.42, -S * 0.5]), { w: 4.4, waver: 0.2 }) + circle(...on([0, -S * 0.84])[0], S * 0.14, { w: 2, n: 9 })
}
// Rope in a coil.
export const coil = (x, y, r = 0.26, { seed = seedAt(x, y) } = {}) => { const a = hash(seed, 5) * TAU; return circle(x, y, r, { fill: FLOOR, w: 1.8, n: 14 }) + [0.74, 0.48].map((k) => circle(x, y, r * k, { w: 1.3, n: 12 })).join('') + line([polar(x, y, r, a), polar(x, y, r * 1.3, a + 0.4), polar(x, y, r * 1.55, a + 0.3)], { w: 1.7, waver: 0.4 }) }
// A ship's boat with her bow to the front. oars are laid in her, or out over the water.
export function skiff(x, y, turn = 0, { length = 3, beam = length * 0.33, oars = 'in' } = {}) {
  if (oars) known(oars, ['in', 'out'], 'way to have oars')
  const lines = { stern: 0.55, fullest: 0.48, entry: 1.9, points: 9 }, on = about(x, y, turn), hulled = (k, j) => on(...hullOf(length * k, beam * j, lines).map(([u, v]) => [-v, u]))
  return (oars === 'out' ? [-1, 1].map((s) => line(on([s * beam * 0.2, 0], [s * beam * 1.5, -length * 0.22]), { w: 1.8 }) + poly(on([s * beam * 1.42, -length * 0.235], [s * beam * 1.78, -length * 0.31], [s * beam * 1.8, -length * 0.24], [s * beam * 1.46, -length * 0.19]), { fill: FLOOR, w: 1.4 })).join('') : '') + poly(hulled(1, 1), { fill: FLOOR, w: 2.4 }) + poly(hulled(0.92, 0.78), { w: 1.1 }) + [-0.26, 0, 0.24].map((t) => poly(on([-beam * 0.4, t * length - 0.09], [beam * 0.4, t * length - 0.09], [beam * 0.4, t * length + 0.09], [-beam * 0.4, t * length + 0.09]), { fill: FLOOR, w: 1.4 })).join('') + (oars === 'in' ? [-1, 1].map((s) => line(on([s * beam * 0.14, -length * 0.38], [s * beam * 0.17, length * 0.34]), { w: 1.6 })).join('') : '')
}
// A plank to go aboard by, from one place to another, with cleats across it.
export function gangplank(a, b, { width = 0.6 } = {}) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), on = about(...a, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI), k = width / 2
  return poly(on([0, -k], [long, -k], [long, k], [0, k]), { fill: FLOOR, w: 2.2 }) + line(on([0, 0], [long, 0]), { w: 1.1 }) + Array.from({ length: Math.floor(long / 0.36) }, (_, i) => line(on([0.2 + i * 0.36, -k * 0.86], [0.2 + i * 0.36, k * 0.86]), { w: 2, waver: 0.2 })).join('')
}
// A rope from one place to a hook that has caught at another.
export function grapnel(a, b) {
  const h = Math.atan2(b[1] - a[1], b[0] - a[0]), long = Math.hypot(b[0] - a[0], b[1] - a[1]), on = about(...b, (h * 180) / Math.PI), slack = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [a[0] + (b[0] - a[0]) * t - Math.sin(h) * Math.sin(Math.PI * t) * long * 0.05, a[1] + (b[1] - a[1]) * t + Math.cos(h) * Math.sin(Math.PI * t) * long * 0.05] })
  return line(slack, { w: 1.6, waver: 0.3 }) + line(on([-0.16, 0], [0.12, 0]), { w: 2.8, waver: 0 }) + [-1, 1].map((k) => line(on([0.12, 0], [0.1, k * 0.15], [-0.06, k * 0.2]), { w: 2.2, waver: 0 })).join('')
}
// A lantern, with rays round it if it burns.
export const lantern = (x, y, { size: r = 0.15, lit = true } = {}) => circle(x, y, r, { fill: FLOOR, w: 1.8, n: 10 }) + blot(x, y, r * 0.4) + (lit ? ink(Array.from({ length: 8 }, (_, i) => flick(polar(x, y, r * 1.5, (i / 8) * TAU + 0.2), polar(x, y, r * (i % 2 ? 2.2 : 2.8), (i / 8) * TAU + 0.2), 1.6)).join('')) : '')

// ---- Below decks -----------------------------------------------------------------------
// A wall of boards along a line.
export const bulkhead = (points, { width = 0.16 } = {}) => line(points, { w: width * 40, cap: 'butt', waver: 0.4 })
// A door across a gap w wide.
export const cabinDoor = (x, y, turn = 0, { w = 0.9 } = {}) => { const on = about(x, y, turn); return poly(on(...box(w, 0.17)), { fill: FLOOR, w: 1.8 }) + line(on([w * 0.3, -0.08], [w * 0.3, 0.08]), { w: 1.6, waver: 0 }) }
// Iron bars along a line.
export const bars = (points, { gap = 0.22 } = {}) => line(points, { w: 1.3 }) + course(points).every(gap).map(([x, y]) => blot(x, y, 0.055)).join('')
// The windows across her stern, along a line.
export const panes = (points, { width = 0.12 } = {}) => { const way = course(points), n = Math.max(2, Math.round(way.length / 0.42)); return line(points, { w: width * 50 + 3, cap: 'butt' }) + line(points, { w: width * 50 - 1, ink: PAPER, cap: 'butt' }) + Array.from({ length: n + 1 }, (_, i) => { const [x, y, a] = way.at((i / n) * way.length), k = width * 0.6; return line([[x - Math.sin(a) * k, y + Math.cos(a) * k], [x + Math.sin(a) * k, y - Math.cos(a) * k]], { w: 1.8, waver: 0 }) }).join('') }
// A bed built of boards, with its head up the page, or with bare only the boards.
export function bunk(x, y, turn = 0, { w = 0.9, d = 1.9, bare = false } = {}) {
  const on = about(x, y, turn), frame = poly(on(...box(w, d)), { fill: FLOOR, w: 2.2 })
  if (bare) return frame + [-0.25, 0, 0.25].map((k) => line(on([k * w, -d / 2], [k * w, d / 2]), { w: 1 })).join('')
  return frame + poly(on([-w * 0.34, -d * 0.44], [w * 0.34, -d * 0.44], [w * 0.34, -d * 0.27], [-w * 0.34, -d * 0.27]), { fill: FLOOR, w: 1.4 }) + line(on([-w / 2, -d * 0.18], [w / 2, -d * 0.2]), { w: 1.6 }) + line(on([-w / 2, -d * 0.11], [w / 2, -d * 0.13]), { w: 1 }) + ink([-0.2, 0.05, 0.28].map((k) => flick(on([k * w, d * 0.46])[0], on([k * w * 0.8, d * 0.12])[0], 1.3, 0.05)).join(''))
}
// A hammock from one hook to another, with its head up the page.
export function hammock(x, y, turn = 0, { w = 0.5, d = 1.55 } = {}) {
  const on = about(x, y, turn), side = (k) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [k * (w / 2) * Math.sin(Math.PI * t) ** 0.8, (t - 0.5) * d * 0.82] })
  return line(on([0, -d / 2], [0, d / 2]), { w: 1.4 }) + poly(on(...side(1), ...side(-1).reverse().slice(1, -1)), { fill: FLOOR, w: 1.8, waver: 0.2 }) + circle(...on([0, -d * 0.2])[0], w * 0.17, { w: 1.1, n: 8 }) + line(on([-w * 0.42, -d * 0.02], [w * 0.42, -d * 0.04]), { w: 1.2, waver: 0.3 })
}
// The stove that a crew is fed from, with its fire to the front.
export function stove(x, y, turn = 0, { w = 1, d = 0.95, lit = true } = {}) {
  const on = about(x, y, turn)
  return poly(on(...box(w, d)), { fill: FLOOR, w: 2.4 }) + poly(on([-w * 0.38, -d * 0.36], [w * 0.38, -d * 0.36], [w * 0.38, d * 0.18], [-w * 0.38, d * 0.18]), { w: 1.3 }) + circle(...on([-w * 0.14, -d * 0.09])[0], w * 0.17, { fill: FLOOR, w: 1.8, n: 11 }) + circle(...on([w * 0.2, -d * 0.12])[0], w * 0.09, { fill: INK, w: 1, n: 8 }) + poly(on([-w * 0.24, d * 0.28], [w * 0.24, d * 0.28], [w * 0.24, d * 0.42], [-w * 0.24, d * 0.42]), { fill: INK, w: 1.2 }) + (lit ? ink([-0.2, 0, 0.2].map((k) => flick(on([k * w, d * 0.56])[0], on([k * w * 1.5, d * 0.56 + 0.24])[0], 1.7)).join('')) : '')
}
const SPREADS = ['bare', 'charts', 'supper']
// A table w across and d deep, bare or laid with charts or with supper.
export function laidTable(x, y, turn = 0, { w = 1.5, d = 0.8, laid: spread = 'bare' } = {}) {
  known(spread, SPREADS, 'way to lay a table')
  const on = about(x, y, turn), long = Math.max(w, d), seats = Math.max(2, Math.round(long / 0.5)), along = (u, v) => (w >= d ? [u, v] : [v, u]), top = `<g transform="rotate(${f(turn)} ${at([x, y])})">${table(x - w / 2, y - d / 2, w, d)}</g>`
  if (spread === 'charts') return top + poly(on(...[[-long * 0.36, -0.2], [long * 0.12, -0.25], [long * 0.15, 0.17], [-long * 0.33, 0.22]].map(([u, v]) => along(u, v))), { fill: PAPER, w: 1.3 }) + line(on(...[[-long * 0.28, 0.06], [-long * 0.16, -0.08], [-long * 0.04, 0.04], [long * 0.07, -0.08]].map(([u, v]) => along(u, v))), { w: 1.1, waver: 1.5 }) + circle(...on(along(long * 0.32, 0.02))[0], 0.09, { fill: FLOOR, w: 1.4, n: 9 })
  return top + (spread === 'supper' ? Array.from({ length: seats }, (_, i) => circle(...on(along(((i + 0.5) / seats - 0.5) * long * 0.86, i % 2 ? 0.08 : -0.08))[0], 0.11, { fill: FLOOR, w: 1.4, n: 10 })).join('') : '')
}

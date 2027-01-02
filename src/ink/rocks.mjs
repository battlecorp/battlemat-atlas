// Broken ground in pen and ink: ledges, ravines and fissures, scree, streams, and the
// mouths of caves. Strokes run down a slope from its edge, as an engraver draws one. What
// is ragged is so by the place, and not by what else is on the sheet. Sizes are in cells.
import { INK, PAPER, FLOOR, pt, f, line, poly, flick, polar, TAU } from './pen.mjs'
import { boulder } from './outdoors.mjs'
import { hash } from '../core/random.mjs'
import { smooth, flowing, craggy, course, scatter, beside } from '../core/geometry.mjs'
import { laid } from '../core/polygon.mjs'

const at = ([x, y]) => pt(x, y).map(f).join(' '), trace = (points, closed) => `M${points.map(at).join('L')}${closed ? 'Z' : ''}`
const luck = (x, y, s) => hash(Math.round(x * 50), Math.round(y * 50), s)
// A smooth line broken as rock breaks.
const broken = (points, rough, seed) => craggy(flowing(points), { rough, step: 0.16, seed })
// Strokes down from an edge to one side of it, long and short by turns. They follow the
// run of it, and not every notch.
function strokes(edge, side, long, seed, { every = 0.13, w = 1.9 } = {}) {
  const on = course(edge).every(every), wide = 3
  return on.map(([x, y], i) => {
    const a = on[Math.max(0, i - wide)], b = on[Math.min(on.length - 1, i + wide)], h = Math.atan2(b[1] - a[1], b[0] - a[0]) + (side * Math.PI) / 2 + (luck(x, y, seed) - 0.5) * 0.34
    return flick([x, y], polar(x, y, long * (i % 2 ? 1 : 0.58) * (0.8 + luck(x, y, seed + 1) * 0.35), h), w, 0.06)
  }).join('')
}

// The lower step of a ledge goes where its edge does, but has notches of its own: those
// of the edge would cross each other so far out. Each point is off the mean of seven.
function under(edge, off, rough, seed) {
  const on = course(edge).every(0.16), n = on.length - 1, ring = Math.hypot(on[0][0] - on[n][0], on[0][1] - on[n][1]) < 0.01
  if (ring && n < 3) return null // A tiny closed contour cannot support a second tier.
  const even = on.map((_, i) => { const k = ring ? 3 : Math.min(3, i, n - i), near = Array.from({ length: k * 2 + 1 }, (_, j) => on[ring ? (i + j - k + n) % n : i + j - k]); return [0, 1].map((axis) => near.reduce((sum, p) => sum + p[axis], 0) / near.length) })
  const line = beside(even, off)
  return craggy(ring ? [...line.slice(0, -1), line[0]] : line, { rough: rough * 0.2, step: 0.16, seed })
}

// A rock shelf along a line: the ground drops to the right of it, or to the left with
// side -1. drop is how much of the sheet its face takes, and past 0.7 it comes down in
// two steps.
export function ledge(points, { side = 1, drop = 0.5, rough = 0.45, seed = 5 } = {}) {
  const edge = broken(points, rough, seed), tiers = drop > 0.7 ? 2 : 1, lower = tiers > 1 ? under(edge, (side * drop) / 2, rough, seed + 7) : null
  const step = (one, w, s) => `<path d="${strokes(one, side, drop / tiers, seed + s)}" fill="${INK}"/><path d="${trace(one)}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
  return (lower ? step(lower, 1.8, 4) : '') + step(edge, 3.4, 2)
}

// A cleft along a line, `width` across, black as a chasm is indoors. A point may carry a
// third number, how wide it is there for the whole. floor is 'dark', or 'water' for a
// torrent at the bottom.
export function ravine(points, width = 2, { floor = 'dark', rough = 0.4, seed = 3 } = {}) {
  const way = smooth(points.map(([x, y, w = 1]) => [x, y, w])), run = course(way), rim = (side) => broken(way.map(([x, y, w], i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], h = Math.atan2(b[1] - a[1], b[0] - a[0]) + (side * Math.PI) / 2; return polar(x, y, (w * width) / 2, h) }), rough, seed + side)
  const right = rim(1), left = rim(-1), hole = trace([...left, ...[...right].reverse()], true)
  const torrent = floor === 'water' ? [-0.12, 0, 0.12].map((k, i) => line(beside(way.map(([x, y]) => [x, y]), width * k), { w: i === 1 ? 2.2 : 1.4, ink: PAPER, opacity: 0.8, dash: i === 1 ? '16 7 5 9' : '9 11', waver: 0.6 })).join('') : ''
  return `<path d="${hole}" fill="#17110c" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>${run.length > 0.5 ? torrent : ''}<path d="${strokes(left, 1, width * 0.3, seed + 5, { every: 0.17, w: 1.7 })}${strokes(right, -1, width * 0.2, seed + 6, { every: 0.17, w: 1.7 })}" fill="${PAPER}" opacity=".78"/>`
}

// A crack in the ground along a line, no wider than `width` and closed at its ends, with
// lesser ones running from it.
export function fissure(points, width = 0.3, { branches = 1, seed = 9 } = {}) {
  const crack = (line, wide, s) => { const way = broken(line, 1.1, s), n = way.length - 1, side = (k) => way.map(([x, y], i) => { const [ax, ay] = way[Math.max(0, i - 1)], [bx, by] = way[Math.min(n, i + 1)], h = Math.atan2(by - ay, bx - ax) + (k * Math.PI) / 2; return polar(x, y, (wide / 2) * Math.min(1, Math.sin((i / n) * Math.PI) * 1.7) * (0.6 + luck(x, y, s) * 0.6), h) }); return trace([...side(-1), ...side(1).reverse()], true) }
  const run = course(smooth(points)), n = Math.round(run.length * 0.8 * branches)
  return `<path d="${crack(points, width, seed)}${Array.from({ length: n }, (_, i) => { const [x, y, a] = run.at(run.length * (0.12 + ((i + luck(i, 1, seed)) / n) * 0.76)), turn = a + (luck(x, y, seed + 2) < 0.5 ? -1 : 1) * (0.5 + luck(x, y, seed + 3) * 0.7), long = 0.4 + luck(x, y, seed + 4) * (0.5 + width * 2), knee = polar(x, y, long * 0.5, turn); return crack([[x, y], knee, polar(...knee, long * 0.6, turn + (luck(x, y, seed + 5) - 0.5) * 1.2)], width * 0.4, seed + 11 + i) }).join('')}" fill="${INK}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`
}

// Loose stones over an area. They lie the way `fall` says in degrees, 90 being down the
// sheet, and the larger have rolled the farthest.
export function scree(area, { fall = 90, size = 0.1, seed = 4 } = {}) {
  const a = (fall * Math.PI) / 180, down = ([x, y]) => x * Math.cos(a) + y * Math.sin(a), ends = area.map(down), top = Math.min(...ends), long = Math.max(...ends) - top || 1
  let d = '', dark = ''
  for (const [x, y] of scatter(area, 0.27, { seed, stray: 0.9 })) {
    const t = (down([x, y]) - top) / long, s = size * (0.45 + t * 0.9) * (0.7 + luck(x, y, seed) * 0.7), n = 5, turn = luck(x, y, seed + 1) * TAU, ring = Array.from({ length: n }, (_, i) => polar(x, y, s * (0.75 + luck(x + i, y, seed + 2) * 0.4), turn + (i / n) * TAU))
    if (luck(x, y, seed + 3) > 0.55 + t * 0.4) continue
    d += trace(ring, true); if (s > size * 0.8) dark += flick([x + s * 0.3, y + s * 0.8], [x + s * 0.9, y + s * 0.3], 1.8)
  }
  return `<path d="${d}" fill="${FLOOR}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/><path d="${dark}" fill="${INK}"/>`
}

// A stream along a line, `width` across: its two banks, with the run of the water
// between them.
export function stream(points, width = 1, { seed = 6 } = {}) {
  const way = smooth(points), bank = (k) => beside(way, k * width), on = course(way), body = [...bank(-0.5), ...bank(0.5).reverse()]
  let flow = ''
  for (let s = 0.2, i = 0; s < on.length - 0.5; s += 0.34, i++) { const [x, y, h] = on.at(s), off = (luck(x, y, seed) - 0.5) * width * 0.7, long = 0.28 + luck(x, y, seed + 1) * 0.42, [u, v, g] = on.at(Math.min(on.length, s + long)); flow += `M${at(polar(x, y, off, h + Math.PI / 2))}L${at(polar(u, v, off, g + Math.PI / 2))}` }
  return `<path d="${trace(body, true)}" fill="#5b4a36" fill-opacity=".17"/>${line(bank(-0.5), { w: 2 })}${line(bank(0.5), { w: 2 })}<path d="${flow}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>`
}

// The mouth of a cave at x, y, in a mass of rock. It opens down the sheet, or the way
// `turn` says, and is `width` across.
export function caveMouth(x, y, turn = 0, width = 1.4, { depth = 1.1, seed = 7 } = {}) {
  const w = width / 2, on = (points) => laid(points, x, y, turn), n = 9, ring = (k, jag) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (0.96 + (1.08 * i) / n), end = i === 0 || i === n ? 0.7 : 1, j = 1 + (hash(i, seed, Math.round(k * 10)) - 0.5) * jag; return [Math.cos(a) * (w + k * end) * j, Math.sin(a) * (depth + k * 0.85 * end) * j + 0.12] })
  const inner = ring(0.04, 0.12), outer = ring(0.85, 0.26), faces = inner.flatMap((p, i) => (i && i < n ? [line(on([p, outer[i]]), { w: 1.2, waver: 0.4 })] : [])).join('')
  const hatch = outer.slice(0, -1).map((p, i) => { const q = outer[i + 1]; return [0.2, 0.45, 0.7].map((t) => { const m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], [a, b] = on([m, [m[0] * 0.82, m[1] * 0.82]]); return flick(a, b, 1.5) }).join('') }).join('')
  return poly(on([...outer, [w * 1.02, 0.14], [-w * 1.02, 0.14]]), { fill: FLOOR, w: 2.6, waver: 0.5 }) + faces + `<path d="${hatch}" fill="${INK}"/>` + poly(on([...inner, [w * 0.9, 0.16], [-w * 0.9, 0.16]]), { fill: '#17110c', w: 2.4, waver: 0.6 }) + [-1, 1].map((k) => { const [[u, v]] = on([[k * (w + 0.28), 0.28]]); return boulder(u, v, 0.24) }).join('')
}

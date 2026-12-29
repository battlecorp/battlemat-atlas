// Streets and open places from above, and what stands in them.
import { INK, pt, f, flick } from '../ink/pen.mjs'
import { rng, hash, noise, seedAt } from '../core/random.mjs'
import { mix, course, smooth, inside } from '../core/geometry.mjs'
import { box, round, centre, lie, strokes, inset, groundOf, offEdge } from '../core/polygon.mjs'
import { blend } from '../core/color.mjs'
import { trace } from '../atlas/geometry.mjs'
import { part, together } from '../atlas/part.mjs'
import { shadeOf } from './buildings.mjs'

const at = ([x, y]) => pt(x, y).map(f).join(' ')
const apart = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay)

// ---- What they are laid with ----------------------------------------------
export const PAVED = {
  cobbles: { fill: '#eadfc4', ink: '#b3a07a' },
  flags: { fill: '#ece4d0', ink: '#a89a7c' },
  earth: { fill: '#dfcfa6', ink: '#a58955' },
}
const pavedOf = (kind) => { if (!PAVED[kind]) throw new Error(`there is no such paving as ${kind}: choose from ${Object.keys(PAVED).join(', ')}`); return PAVED[kind] }
// The marks of a paving, strewn where the pen felt like it: here a few stones,
// there none. `spots` are places as [x, y, heading].
function stones(spots, kind, seed) {
  const { ink } = pavedOf(kind)
  let d = '', ruts = ''
  for (const [x, y, turn = 0] of spots) {
    const i = Math.round(x * 50), j = Math.round(y * 50), luck = hash(i, j, seed), c = Math.cos(turn), s = Math.sin(turn), on = (u, v) => [x + u * c - v * s, y + u * s + v * c]
    if (kind === 'cobbles') {
      // Little arcs side by side, each a stone's near edge, in rows like bricks.
      const n = 1 + Math.floor(luck * 3)
      for (let k = 0; k < n; k++) for (const row of [0, 1]) if (row ? k < n - 1 || luck > 0.7 : true) { const u = (k + row * 0.5 - (n - 1) / 2) * 0.075, v = row * 0.062; d += `M${at(on(v, u - 0.028))}Q${at(on(v + 0.045, u))} ${at(on(v, u + 0.028))}` }
    } else if (kind === 'flags') d += `M${at(on(0, -0.09))}L${at(on(0, 0.09))}` + (luck < 0.5 ? `M${at(on(0, 0.02))}L${at(on(0.13, 0.02))}` : `M${at(on(-0.13, -0.03))}L${at(on(0, -0.03))}`)
    else if (luck < 0.45) d += `M${at(on(0, 0))}L${at(on(0.012, 0.01))}`
    else ruts += flick(on(0, 0), on(0.1 + luck * 0.14, 0), 1.2, 0.05)
  }
  return `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${kind === 'earth' ? 2 : 1}" stroke-linecap="round" opacity=".8"/>${ruts && `<path d="${ruts}" fill="${ink}" opacity=".6"/>`}`
}
// The marks along a street, more of them by its sides than down the middle.
export function paving(line, width, { kind = 'cobbles', seed = 1 } = {}) {
  const road = course(line), spots = []
  for (let s = 0.1, i = 0; s < road.length; s += 0.17, i++) {
    const [x, y, turn] = road.at(s)
    for (const side of [-1, 1]) {
      const k = hash(Math.round(x * 40), Math.round(y * 40), seed + side), off = side * (width / 2) * (kind === 'earth' ? 0.3 + k * 0.3 : 1 - k * k * 0.9)
      if (noise(x * 1.3 + side * 9, y * 1.3, seed) + k * 0.4 > 0.8) spots.push([x - Math.sin(turn) * off, y + Math.cos(turn) * off, turn])
    }
  }
  return stones(spots, kind, seed)
}

// ---- Streets ---------------------------------------------------------------
// A street of its own along some points, width cells across: cobbles, flags or
// earth. Its line is kept as `course`.
export function street(points, { width = 0.46, kind = 'cobbles', seed = 1, bend = true } = {}) {
  const { fill, ink } = pavedOf(kind), line = bend ? smooth(points, { step: 0.2 }) : points, d = trace(line), stroke = (w, color) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f(w)}" stroke-linejoin="round" stroke-linecap="butt"/>`
  return Object.assign(part({ ground: stroke(width * 50 + 2, kind === 'earth' ? blend(fill, ink, 0.4) : INK) + stroke(width * 50, fill) + paving(line, width, { kind, seed }), clear: [{ line, r: width / 2 }] }), { course: line, line, width, kind: 'street' })
}
// Steps up a lane, from the foot of them to the top.
export function steps(points, { width = 0.4, tread = 0.085 } = {}) {
  const road = course(points), rise = road.every(tread), across = ([x, y, h], v) => [x - Math.sin(h) * v * width, y + Math.cos(h) * v * width]
  let faces = '', d = ''
  rise.slice(1).forEach((q, i) => { const p = rise[i], t = i / (rise.length - 1); faces += `<path d="${trace([across(p, -0.5), across(q, -0.5), across(q, 0.5), across(p, 0.5)], true)}" fill="${blend('#b9ab88', '#f4ecd6', t)}"/>`; d += `M${at(across(p, -0.5))}L${at(across(p, 0.5))}` })
  const wall = (v) => trace(rise.map((p) => across(p, v)))
  return Object.assign(part({ ways: `${faces}<path d="${d}" fill="none" stroke="${INK}" stroke-width=".9" opacity=".75"/><path d="${wall(-0.5)}${wall(0.5)}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`, clear: [{ line: points, r: width / 2 }] }), { line: points, width, kind: 'street' })
}

// ---- Open places ----------------------------------------------------------
// A square, or any open place, laid with cobbles, flags or earth, or grass for a
// green.
export function plaza(area, { kind = 'flags', seed = 1 } = {}) {
  if (kind === 'grass') return part({ ground: `<path d="${trace(area, true)}" fill="#bcc48d" stroke="#6d6236" stroke-width="1"/>`, clear: [{ area }] })
  const { fill, ink } = pavedOf(kind), [h] = lie(area), luck = (x, y, k) => hash(Math.round(x * 50), Math.round(y * 50), seed + k)
  let d = ''
  if (kind === 'flags') strokes(area, h, 0.26).forEach(([p, q], i) => {
    const long = apart(p, q)
    for (let t = 0; t < long; t += 0.4) { const [x, y] = mix(p, q, t / long); if (noise(x * 0.9, y * 0.9, seed) + luck(x, y, 1) * 0.3 > 0.5) d += `M${at([x, y])}L${at(mix(p, q, Math.min(1, (t + 0.4) / long)))}`; if (noise(x * 0.9, y * 0.9, seed) + luck(x, y, 2) * 0.3 > 0.52) { const on = mix(p, q, Math.min(1, (t + (i % 2) * 0.2) / long)), to = [on[0] - Math.sin(h) * 0.26, on[1] + Math.cos(h) * 0.26]; if (inside(area, ...to)) d += `M${at(on)}L${at(to)}` } }
  })
  const spots = kind === 'flags' ? [] : strokes(area, h, 0.24).flatMap(([p, q]) => { const long = apart(p, q), out = []; for (let t = 0.12; t < long - 0.1; t += 0.26) { const [x, y] = mix(p, q, t / long); if (noise(x * 0.8, y * 0.8, seed) + luck(x, y, 3) * 0.5 > 0.78 && box(x, y, 0.3, 0.3).every((on) => inside(area, ...on))) out.push([x, y, h]) } return out })
  return part({ ground: `<path d="${trace(area, true)}" fill="${blend(fill, '#ffffff', 0.12)}" stroke="#6b5836" stroke-width=".9"/>${d && `<path d="${d}" fill="none" stroke="${ink}" stroke-width=".9" opacity=".7"/>`}${spots.length ? stones(spots, kind, seed) : ''}`, clear: [{ area }] })
}

const WATER = '#9fbfc4'
const disc = (x, y, r, fill, w = 1, n = 18, ink = INK) => `<path d="${trace(round(x, y, r, r, n), true)}" fill="${fill}"${w ? ` stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`
// What stands on one place in a street or a square: its picture, how far it
// reaches from its middle, and the shade of it.
const standing = (x, y, r, svg, shade, name) => part({ marks: [{ x, y: y + r, w: r * 2, h: r * 2, svg, shade: shade }], clear: [{ x, y, r, of: { name } }] })

// A fountain about x, y: a basin of stone with eight sides, and a pillar that
// spills into it.
export function fountain(x, y, r = 0.5) {
  let rings = ''
  for (const k of [0.62, 0.46]) rings += trace(round(x, y, r * k, r * k, 20), true)
  let jets = ''
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.3; jets += flick([x + Math.cos(a) * r * 0.16, y + Math.sin(a) * r * 0.16], [x + Math.cos(a + 0.25) * r * 0.42, y + Math.sin(a + 0.25) * r * 0.42], 1.6, 0.15) }
  return standing(x, y, r, disc(x, y, r, '#ded3b8', 1.6, 8) + disc(x, y, r * 0.8, WATER, 1.1, 8) + `<path d="${rings}" fill="none" stroke="#557c86" stroke-width=".8"/><path d="${jets}" fill="#f3f7f2"/>` + disc(x, y, r * 0.2, '#e9dfc6', 1.2, 12) + disc(x, y, r * 0.08, '#c99a3c', 0.8, 8), shadeOf([round(x, y, r, r, 8)], 0.12) + shadeOf([round(x, y, r * 0.16, undefined, 10)], 0.4), 'a fountain')
}
// A well about x, y, with a bucket on its beam.
export const well = (x, y, { size = 0.34, turn = 20 } = {}) => {
  const c = Math.cos((turn * Math.PI) / 180) * size * 0.56, s = Math.sin((turn * Math.PI) / 180) * size * 0.56
  return standing(x, y, size * 0.6, disc(x, y, size * 0.5, '#d6cbae', 1.5, 14) + disc(x, y, size * 0.33, '#41646c', 1, 14) + `<path d="M${at([x - c, y - s])}L${at([x + c, y + s])}" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M${at([x - c, y - s])}L${at([x + c, y + s])}" stroke="#a28363" stroke-width="1.8" stroke-linecap="round"/>` + disc(x + c * 0.1, y + s * 0.1, size * 0.11, '#8a6a48', 1, 9), shadeOf([round(x, y, size * 0.5, undefined, 12)], 0.16), 'a well')
}
// A statue on a plinth, on so many steps.
export const monument = (x, y, { size = 0.5, tiers = 3, turn = 0, color = '#8aa79a' } = {}) => standing(x, y, size * 0.75, Array.from({ length: tiers }, (_, i) => `<path d="${trace(box(x, y, size * (1.3 - i * 0.26), size * (1.3 - i * 0.26), turn), true)}" fill="${blend('#cbbf9f', '#f4ecd6', i / tiers)}" stroke="${INK}" stroke-width="1"/>`).join('') + disc(x, y, size * 0.2, color, 1.2, 12) + disc(x - size * 0.03, y - size * 0.05, size * 0.09, blend(color, '#ffffff', 0.35), 0.8, 9), shadeOf([box(x, y, size * 1.3, size * 1.3, turn)], 0.1) + shadeOf([round(x, y, size * 0.18, undefined, 10)], 0.7), 'a monument')

const TILTS = [['#b5523c', '#f0e4c8'], ['#5b7d8c', '#f0e4c8'], ['#c99a3c', '#f3ead2'], ['#6f8a5a', '#f0e4c8'], ['#8d6f93', '#efe6d2']]
const GOODS = ['#b4483a', '#c99a3c', '#6f8a3e', '#d8c9a4', '#8a5a3c']
// A market stall under a striped tilt, about x, y, with its goods to the south
// until it is turned.
export function stall(x, y, { turn = 0, w = 0.5, d = 0.34, colors, seed = seedAt(x, y) } = {}) {
  const r = rng(seed), tilt = box(x, y, w, d, turn), cloth = colors ?? TILTS[Math.floor(r() * TILTS.length)], n = Math.max(4, Math.round(w / 0.09)), [a, b, c, e] = tilt, m = mix(a, e, 0.5), k = mix(b, c, 0.5)
  const board = box(x, y, w * 0.94, 0.12, turn).map(([u, v]) => { const h = ((turn + 90) * Math.PI) / 180; return [u + Math.cos(h) * (d / 2 + 0.05), v + Math.sin(h) * (d / 2 + 0.05)] })
  let s = `<path d="${trace(board, true)}" fill="#b08a5a" stroke="${INK}" stroke-width=".9"/>`
  for (let i = 0, count = Math.round(w / 0.1); i < count; i++) { const [gx, gy] = mix(mix(board[0], board[3], 0.6), mix(board[1], board[2], 0.6), (i + 0.5) / count); s += disc(gx, gy, 0.032, GOODS[Math.floor(r() * GOODS.length)], 0.6, 7) }
  for (let i = 0; i < n; i++) for (const [p, q, by] of [[[a, b], [m, k], -0.12], [[m, k], [e, c], 0.14]]) s += `<path d="${trace([mix(...p, i / n), mix(...p, (i + 1) / n), mix(...q, (i + 1) / n), mix(...q, i / n)], true)}" fill="${blend(cloth[i % 2], by < 0 ? '#ffffff' : '#2a1a10', Math.abs(by))}"/>`
  return standing(x, y, Math.max(w, d) * 0.6, s + `<path d="${trace(tilt, true)}M${at(m)}L${at(k)}" fill="none" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>`, shadeOf([tilt], 0.22), 'a stall')
}
// A market: stalls in rows over an open place, back to back, with walks between
// them. They keep clear of whatever is listed in `clear`, each an area, a box, a
// circle or a way. full is how many of the pitches are taken.
export function market(area, { full = 0.8, gap = 0.95, clear = [], seed = 1 } = {}) {
  const [h, long, wide] = lie(area), [cx, cy] = centre(area), c = Math.cos(h), s = Math.sin(h), rows = Math.max(1, Math.floor((wide - 0.3) / gap)), pitch = 0.62, n = Math.floor((long - 0.4) / pitch), ground = inset(area, 0.2, { step: 0.08 })[0] ?? area, out = []
  const taken = clear.flatMap(groundOf), free = (x, y) => !taken.some((one) => inside(one, x, y) || offEdge(one, [x, y]) < 0.36)
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * pitch, v = (j - (rows - 1) / 2) * gap, x = cx + u * c - v * s, y = cy + u * s + v * c, luck = (k) => hash(Math.round(x * 50), Math.round(y * 50), seed + k)
    // A walk runs through the middle of each row.
    if (luck(0) > full || (n > 6 && Math.abs(u) < pitch * 0.55) || !box(x, y, 0.5, 0.5, (h * 180) / Math.PI).every((p) => inside(ground, ...p)) || !free(x, y)) continue
    out.push(stall(x, y, { turn: (h * 180) / Math.PI + (j % 2 ? 180 : 0) + (luck(1) - 0.5) * 10, w: 0.42 + luck(2) * 0.12, seed: seedAt(x, y, seed) }))
  }
  return Object.assign(together(out), { stalls: out })
}

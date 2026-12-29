// Roofs seen from above, as the old surveyors coloured them: each slope in a
// tone of its own by how it lies to the light, which comes from the north-west,
// and hatched the way its tiles, slates or straw are laid.
//
// A roof is laid over four corners, [a, b, c, d] clockwise, in cells. They need
// not be square. The front of what stands under it is from a to b.
import { INK, pt, f, hash, path } from '../ink/pen.mjs'
import { rng, seedAt } from '../core/random.mjs'
import { mix } from '../core/geometry.mjs'
import { centre, strokes, round } from '../core/polygon.mjs'
import { blend } from '../core/color.mjs'
import { trace } from '../atlas/geometry.mjs'

// What roofs are laid with: its tones in the light, across it and out of it, the
// ink it is hatched in, and how. 'down' is with rows that run from the ridge to
// the eaves, 'along' with courses beside the ridge, 'straw' with neither, and
// 'seams' with a few far apart.
export const COVERS = {
  terracotta: { light: '#dc9870', mid: '#c4744e', dark: '#9b5239', ink: '#5a2718', laid: 'down', gap: 0.068 },
  slate: { light: '#b3bcc0', mid: '#8b97a0', dark: '#65727e', ink: '#2a343f', laid: 'along', gap: 0.08 },
  thatch: { light: '#e2cb92', mid: '#c9ab6b', dark: '#9d8048', ink: '#5b461f', laid: 'straw', gap: 0.05 },
  shingle: { light: '#c2a585', mid: '#a28363', dark: '#7a5f46', ink: '#3b2a1b', laid: 'along', gap: 0.07 },
  lead: { light: '#cdd2cd', mid: '#a9b1af', dark: '#7f8a8b', ink: '#3b4447', laid: 'seams', gap: 0.15 },
  copper: { light: '#b2d0ba', mid: '#86b19c', dark: '#5b8775', ink: '#24473b', laid: 'seams', gap: 0.15 },
}
const coverOf = (cover) => { if (!COVERS[cover]) throw new Error(`there is no such cover as ${cover}: choose from ${Object.keys(COVERS).join(', ')}`); return COVERS[cover] }
// How a slope that falls the way `heading` says is lit, from -1 to 1.
const lit = (heading) => -Math.cos(heading - Math.PI / 4)
const toned = ({ light, mid, dark }, by) => (by < 0 ? blend(mid, dark, -by) : blend(mid, light, by))
const middle = (a, b) => mix(a, b, 0.5)
const apart = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay)
const way = ([ax, ay], [bx, by]) => Math.atan2(by - ay, bx - ax)
const stroke = (d, w, ink = INK, more = '') => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`
const at = ([x, y]) => pt(x, y).map(f).join(' ')

// The strokes of one slope. Out of the light they run its whole length, and in
// it they are few and short, from the eaves up.
function hatched(face, fall, cover, seed) {
  const { laid, gap } = cover, shade = lit(fall), rows = strokes(face, laid === 'along' ? fall + Math.PI / 2 : fall, gap)
  let d = ''
  rows.forEach(([p, q], i) => {
    const luck = hash(Math.round(p[0] * 97), Math.round(p[1] * 97), seed + i), long = apart(p, q)
    if (long < 0.03) return
    if (laid === 'straw') {
      // Short straws, broken anywhere, close together.
      for (let t = luck * 0.12; t < 0.96; t += 0.2 + hash(i, Math.round(t * 50), seed) * 0.2) if (hash(i, Math.round(t * 70), seed + 5) < 0.62 - shade * 0.3) d += `M${at(mix(p, q, t))}L${at(mix(p, q, Math.min(1, t + 0.05 / long + hash(i, Math.round(t * 90), seed + 7) * 0.09 / long)))}`
      return
    }
    if (laid === 'along') {
      const from = shade > 0.2 ? luck * 0.3 : 0.02, to = shade > 0.2 ? 0.6 + luck * 0.38 : 0.98
      d += `M${at(mix(p, q, from))}L${at(mix(p, q, to))}`
      return
    }
    if (laid === 'down' && shade > 0.2 && luck < 0.42) return
    d += `M${at(mix(p, q, laid === 'seams' || shade <= 0.2 ? 0.03 : 0.42 + luck * 0.3))}L${at(mix(p, q, 0.98))}`
  })
  return d
}
// The slopes of a roof, each { face, fall, eaves }, its heading downhill in
// radians and its lowest edge, and the lines along its top.
const SHAPES = {
  gabled: ([a, b, c, d]) => { const m = middle(a, b), n = middle(d, c); return { slopes: [[a, m, n, d], [b, c, n, m]], ridge: [m, n], hips: [] } },
  hipped: ([a, b, c, d]) => {
    const m = middle(a, b), n = middle(d, c), in_ = Math.min(0.5, (apart(a, b) + apart(d, c)) / 4 / apart(m, n)), r = mix(m, n, in_), s = mix(n, m, in_)
    return { slopes: [[a, r, s, d], [b, c, s, r], [a, b, r], [c, d, s]], ridge: [r, s], hips: [[a, r], [b, r], [c, s], [d, s]] }
  },
  pyramid: (q) => { const top = centre(q); return { slopes: q.map((p, i) => [p, q[(i + 1) % 4], top]), ridge: [top, top], hips: q.map((p) => [p, top]) } },
}
// A wing whose front end runs into the slope of a taller roof there, `into` it
// as far as their slopes meet.
const joined = ([a, b, c, d], into) => { const m = middle(a, b), n = middle(d, c), tip = mix(m, n, -into / apart(m, n)); return { slopes: [[a, tip, n, d], [b, c, n, tip]], ridge: [tip, n], hips: [[a, tip], [b, tip]] } }
const fallOf = (face, ridge) => { const top = middle(...ridge), low = face.filter((p) => !ridge.some((r) => apart(p, r) < 1e-6)); return low.length === 2 ? perpendicular(low, top) : way(top, middle(face[0], face.at(-1))) }
// The way down to an edge from a place above it, straight across the edge.
function perpendicular([p, q], [x, y]) { const h = way(p, q) + Math.PI / 2, m = middle(p, q); return Math.cos(h) * (m[0] - x) + Math.sin(h) * (m[1] - y) > 0 ? h : h + Math.PI }

// A roof over four corners. shape is gabled, hipped or pyramid, along which its
// ridge runs: 'back' from the front to the back, 'across' beside the street, or
// the longer of the two if it is not said. into has its front end run that far
// into the slope of another roof, as a wing's does. No two weather alike.
export function roof(corners, { shape = 'gabled', cover = 'terracotta', ridge, into = 0, seed = seedAt(...centre(corners)), ink = INK } = {}) {
  if (!SHAPES[shape]) throw new Error(`there is no such roof as ${shape}: choose from ${Object.keys(SHAPES).join(', ')}`)
  const [a, b, c, d] = corners, deep = apart(a, d) + apart(b, c) > apart(a, b) + apart(d, c), back = into || (ridge ? ridge === 'back' : deep)
  const lay = coverOf(cover), luck = rng(seed), worn = luck() * 0.2, warm = luck() < 0.5 ? '#6b4a34' : '#efe0c0', weathered = Object.fromEntries(['light', 'mid', 'dark'].map((tone) => [tone, blend(lay[tone], warm, worn * 0.7)]))
  const { slopes, ridge: top, hips } = into ? joined(corners, into) : SHAPES[shape](back ? [a, b, c, d] : [b, c, d, a])
  let faces = '', rows = ''
  for (const face of slopes) {
    const fall = fallOf(face, top)
    faces += `<path d="${trace(face, true)}" fill="${toned(weathered, lit(fall))}"/>`
    rows += hatched(face, fall, lay, seed)
  }
  const thatched = lay.laid === 'straw', lines = [...hips, ...(apart(...top) > 0.01 ? [top] : [])].map(([p, q]) => `M${at(p)}L${at(q)}`).join('')
  // Straw is rounded off at the edges, and bound along its ridge.
  const edge = stroke(path(into ? [b, c, d, a] : corners, { closed: !into, waver: 0.5 }), thatched ? 2.6 : 1.5, thatched ? lay.ink : ink)
  return faces + stroke(rows, thatched ? 0.9 : 0.75, lay.ink, ' opacity=".6"') + (thatched ? stroke(lines, 4.4, lay.ink) + stroke(lines, 2.8, lay.light) : stroke(lines, 1.3, lay.ink)) + edge
}

// ---- What is not laid on four corners --------------------------------------
// A dome about x, y: a drum, and rings that grow lighter towards the light, with
// ribs and a lantern on top.
export function dome(x, y, r, { cover = 'copper', ribs = 8, lantern = true, ink = INK } = {}) {
  const lay = coverOf(cover), ring = (k, ox = 0, oy = ox) => trace(round(x + ox * r, y + oy * r, r * k, r * k, 28), true)
  let s = `<path d="${ring(1)}" fill="${blend(lay.dark, INK, 0.12)}" stroke="${ink}" stroke-width="1.6"/>`
  for (let i = 0; i < 6; i++) { const t = i / 5; s += `<path d="${ring(0.93 - t * 0.62, -0.02 - t * 0.17)}" fill="${t < 0.5 ? blend(lay.dark, lay.mid, t * 2) : blend(lay.mid, lay.light, t * 2 - 1)}"/>` }
  let lines = ''
  for (let i = 0; i < ribs; i++) { const a = ((i + 0.5) / ribs) * Math.PI * 2, out = [x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95], inner = [x - r * 0.05 + Math.cos(a) * r * 0.12, y - r * 0.05 + Math.sin(a) * r * 0.12]; lines += `M${at(inner)}Q${at([x + Math.cos(a + 0.12) * r * 0.6, y + Math.sin(a + 0.12) * r * 0.6])} ${at(out)}` }
  s += stroke(lines, 0.9, lay.ink, ' opacity=".55"')
  return lantern ? s + `<path d="${trace(round(x - r * 0.03, y - r * 0.03, r * 0.17, r * 0.17, 10), true)}" fill="#efe6cf" stroke="${ink}" stroke-width="1.2"/><path d="${trace(round(x - r * 0.05, y - r * 0.05, r * 0.07, r * 0.07, 8), true)}" fill="#c99a3c"/>` : s
}

// A round roof that comes to a point, as on a tower, about x, y.
export function cone(x, y, r, { cover = 'slate', sides = 16, ink = INK } = {}) {
  const lay = coverOf(cover), rim = round(x, y, r, r, sides), top = [x, y]
  let s = '', d = ''
  rim.forEach((p, i) => { const q = rim[(i + 1) % sides], fall = way(top, middle(p, q)); s += `<path d="${trace([p, q, top], true)}" fill="${toned(lay, lit(fall))}"/>`; if (i % 2 || lit(fall) < 0.2) d += `M${at(mix(top, p, lit(fall) > 0.2 ? 0.55 : 0.2))}L${at(mix(top, p, 0.97))}` })
  return s + stroke(d, 0.8, lay.ink, ' opacity=".6"') + stroke(trace(rim, true), 1.5, ink) + `<path d="${trace(round(x, y, 0.035, 0.035, 8), true)}" fill="${ink}"/>`
}

// A roof to walk on, inside a parapet.
export function terrace(outline, { fill = '#cbbf9f', ink = INK } = {}) {
  const [x, y] = centre(outline), inner = outline.map((p) => { const off = apart(p, [x, y]); return mix(p, [x, y], Math.min(0.4, 0.09 / off)) })
  return `<path d="${trace(outline, true)}" fill="${blend(fill, '#ffffff', 0.25)}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/><path d="${trace(inner, true)}" fill="${fill}" stroke="${ink}" stroke-width=".8" stroke-linejoin="round" opacity=".9"/>`
}

// ---- What stands on a roof ------------------------------------------------
// A chimney at x, y, and the shade it throws.
export function chimney(x, y, turn = 0, size = 0.1) {
  const c = Math.cos(turn) * size * 0.5, s = Math.sin(turn) * size * 0.5, four = (k, ox = 0, oy = 0) => trace([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + ox + (u * c - v * s) * k, y + oy + (u * s + v * c) * k]), true)
  return `<path d="${four(1, size * 0.55, size * 0.7)}" fill="#2a1a10" opacity=".35"/><path d="${four(1)}" fill="#b0705a" stroke="${INK}" stroke-width="1"/><path d="${four(0.42)}" fill="#2c1a12"/>`
}
// A window with a gable of its own, on a slope that falls the way `fall` says.
export function dormer(x, y, fall, cover = 'slate', size = 0.17) {
  const on = (u, v) => [x + Math.cos(fall) * u * size - Math.sin(fall) * v * size, y + Math.sin(fall) * u * size + Math.cos(fall) * v * size], lay = coverOf(cover), face = (list, by) => `<path d="${trace(list, true)}" fill="${toned(lay, by)}"/>`
  return face([on(-0.7, 0), on(0.6, -0.5), on(0.6, 0)], lit(fall - Math.PI / 2)) + face([on(-0.7, 0), on(0.6, 0), on(0.6, 0.5)], lit(fall + Math.PI / 2)) + stroke(`M${at(on(-0.7, 0))}L${at(on(0.6, -0.5))}L${at(on(0.6, 0.5))}ZM${at(on(-0.7, 0))}L${at(on(0.6, 0))}`, 0.8)
}
// A flag on its staff, flying to the east.
export const flag = (x, y, color = '#a8402e', size = 0.3) => stroke(`M${at([x, y])}L${at([x + size * 0.16, y - size * 0.22])}`, 1.4) +
  `<path d="M${at([x + size * 0.16, y - size * 0.22])}Q${at([x + size * 0.5, y - size * 0.55])} ${at([x + size * 0.8, y - size * 0.3])}T${at([x + size * 1.3, y - size * 0.34])}L${at([x + size * 1.12, y - size * 0.12])}L${at([x + size * 1.3, y + size * 0.08])}Q${at([x + size, y + size * 0.16])} ${at([x + size * 0.75, y + size * 0.02])}T${at([x + size * 0.08, y + size * 0.1])}Z" fill="${color}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>`

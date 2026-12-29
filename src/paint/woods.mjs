// The trees that `tree` can draw besides a broadleaf, and what they leave on the
// ground: roots, fallen trunks and ferns. All are seen from above, with the
// light from the top left. Sizes are in cells, and r is a seeded generator.
import { px, f, TAU, dot, at, cast, curve } from './drawing.mjs'

const tone = (h, s, l) => `hsl(${f(h)} ${f(s)}% ${f(l)}%)`
const shade = (cx, cy, R, k = 1) => `<ellipse cx="${f(cx + R * 0.26)}" cy="${f(cy + R * 0.34)}" rx="${f(R * k)}" ry="${f(R * k * 0.94)}" fill="#000" opacity=".4" filter="url(#soft)"/>`
// How far a place is towards the light from the middle of a crown, from -1 to 1.
const lit = (dx, dy, R) => -(dx + dy) / (R * 1.42)

// ---- Leaves ---------------------------------------------------------------
// A mass of leaves: an outline of small bumps about cx, cy, in pixels.
function leafy(cx, cy, rad, r, n = 7, wild = 0.24) {
  const turn = r() * TAU, pts = Array.from({ length: n }, (_, i) => { const a = turn + ((i + (r() - 0.5) * 0.5) / n) * TAU, d = rad * (1 - wild / 2 + r() * wild); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d] })
  return `M${f(pts[0][0])} ${f(pts[0][1])}${pts.map((p, i) => { const q = pts[(i + 1) % n], k = f(Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.55); return `A${k} ${k} 0 0 1 ${f(q[0])} ${f(q[1])}` }).join('')}Z`
}
// Masses of leaves in a crown, each [dx, dy, size] in parts of R, those out of the
// light first and darkest.
function crown(cx, cy, R, r, masses, { h, s = 40, l = 27, range = 15, n = 7, edge = '#0f1d0a' }) {
  return masses.map(([dx, dy, size]) => [cx + dx * R, cy + dy * R, size * R, lit(dx * R, dy * R, R)]).sort((a, b) => a[3] - b[3]).map(([x, y, size, t]) => {
    const hue = h + (r() - 0.5) * 12, light = l + t * range * 0.6 + r() * 4
    return `<path d="${leafy(x, y, size, r, n)}" fill="${tone(hue, s, light)}" stroke="${edge}" stroke-opacity=".5" stroke-width="1.6"/><path d="${leafy(x - size * 0.18, y - size * 0.2, size * 0.62, r, n - 1)}" fill="${tone(hue - 8, s + 6, light + range * 0.5)}" opacity=".75"/>`
  }).join('')
}
// Places round a ring, a little out of true.
const ring = (n, far, size, r, stray = 0.14) => Array.from({ length: n }, (_, i) => { const a = ((i + (r() - 0.5) * 0.7) / n) * TAU, d = far * (1 - stray + r() * stray * 2); return [Math.cos(a) * d, Math.sin(a) * d, size * (0.85 + r() * 0.3)] })
// Points of light and dark among the leaves.
function dabs(cx, cy, R, r, n, light, dark = '#0d1c08') {
  let bright = '', deep = ''
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = R * Math.sqrt(r()) * 0.9, on = `M${f(cx + Math.cos(a) * d)} ${f(cy + Math.sin(a) * d)}h0`; if (r() < 0.5) bright += on; else deep += on }
  return `<path d="${bright}" stroke="${light}" stroke-width="3.4" stroke-linecap="round" opacity=".55"/><path d="${deep}" stroke="${dark}" stroke-width="3.2" stroke-linecap="round" opacity=".4"/>`
}

// ---- Boughs ---------------------------------------------------------------
// Bare boughs from a place, forking as they go. Each is [x0, y0, x1, y1, width],
// thickest first.
function boughs(x, y, heading, length, width, r, depth = 3, out = []) {
  let turn = heading, from = [x, y]
  const steps = 2 + Math.floor(r() * 2)
  for (let i = 0; i < steps; i++) {
    turn += (r() - 0.5) * 0.55
    const to = [from[0] + (Math.cos(turn) * length) / steps, from[1] + (Math.sin(turn) * length) / steps]
    out.push([...from, ...to, width * (1 - (i / steps) * 0.42)])
    if (depth && (i || r() < 0.5)) boughs(...to, turn + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), length * (0.4 + r() * 0.2), width * 0.55, r, depth - 1, out)
    from = to
  }
  return out
}
// Wood, with an edge of ink, a light side and its shade on the ground.
function wood(limbs, { color = '#7d6a55', light = '#b3a189', ink = '#1d150e', fall = [9, 13] } = {}) {
  const by = new Map()
  for (const [x0, y0, x1, y1, w] of limbs) { const k = Math.max(1.5, Math.round(w * 2) / 2); by.set(k, (by.get(k) ?? '') + `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`) }
  const lines = [...by].sort((a, b) => b[0] - a[0]), all = (color, more, attrs = '') => `<g stroke="${color}" ${attrs}>${lines.map(([w, d]) => `<path d="${d}" stroke-width="${f(more(w))}"/>`).join('')}</g>`
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${all('#000', (w) => w + 2, `transform="translate(${fall})" opacity=".32" filter="url(#blur2)"`)}${all(ink, (w) => w + 3.4)}${all(color, (w) => w)}${all(light, (w) => w * 0.34, 'transform="translate(-.8 -1)" opacity=".7"')}</g>`
}
// A frond from a place: a rib with leaflets to both sides, which bends as it goes. The
// shade of one with few leaflets has none.
function frond(x, y, heading, length, wide, r, { h, s, l, n = 9, bend = (r() - 0.5) * 0.7 }) {
  const on = (t) => { const a = heading + bend * t * t; return [x + Math.cos(a) * length * t, y + Math.sin(a) * length * t, a + bend * t] }, left = [], right = []
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 0.6), [px0, py0, a] = on(t), w = wide * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.82 + 0.35) * (0.86 + r() * 0.28), back = on(t - 0.6 / n)
    left.push([back[0] + Math.cos(a - 1.3) * w * 0.52, back[1] + Math.sin(a - 1.3) * w * 0.52], [px0 + Math.cos(a - 0.85) * w, py0 + Math.sin(a - 0.85) * w])
    right.push([back[0] + Math.cos(a + 1.3) * w * 0.52, back[1] + Math.sin(a + 1.3) * w * 0.52], [px0 + Math.cos(a + 0.85) * w, py0 + Math.sin(a + 0.85) * w])
  }
  const tip = on(1.02), line = (list) => list.map(([u, v]) => `${f(u)} ${f(v)}`).join('L'), at = (list) => list[Math.min(list.length - 1, n + (n % 2 ? 0 : 1))], rib = [0, 0.32, 0.64, 0.93].map(on), light = l - Math.sin(heading + Math.PI / 4) * 7
  const plain = [at(left), tip, at(right)], outline = `M${f(x)} ${f(y)}L${line(left)}L${line([tip])}L${line(right.reverse())}Z`
  return { shade: n < 8 ? `M${f(x)} ${f(y)}L${line(plain)}Z` : outline, svg: `<path d="${outline}" fill="${tone(h + (r() - 0.5) * 10, s, light)}" stroke="#10200b" stroke-opacity=".75" stroke-width="1.3" stroke-linejoin="round"/><path d="${curve(rib)}" fill="none" stroke="${tone(h - 14, s + 8, light + 18)}" stroke-width="${f(Math.max(1.1, wide * 0.07))}" stroke-linecap="round"/>` }
}
const fronds = (list, fall) => `<path d="${list.map((one) => one.shade).join('')}" transform="translate(${fall})" fill="#000" opacity=".36" filter="url(#blur2)"/>${list.map((one) => one.svg).join('')}`

// ---- Kinds of tree ----------------------------------------------------------
// Each is drawn about cx, cy in pixels, with a crown R across from its middle.
export const TREES = {
  // A broad crown on heavy limbs, which show between the masses of its leaves.
  oak(cx, cy, R, r, hue = 82 + r() * 14) {
    const limbs = Array.from({ length: 6 }, (_, i) => boughs(cx, cy, (i / 6) * TAU + r() * 0.6, R * 0.86, Math.max(5, R * 0.12), r, 1)).flat()
    return `${shade(cx, cy, R, 1.04)}${wood(limbs, { color: '#5f4a33', light: '#8f7552', fall: [4, 6] })}
      ${crown(cx, cy, R, r, [...ring(9 + Math.round(R / 60), 0.68, 0.34, r), ...ring(6, 0.36, 0.32, r), [-0.06, -0.08, 0.3]], { h: hue, s: 38, l: 27, range: 17, n: 8 })}${dabs(cx, cy, R, r, 14 + R / 5, tone(hue - 14, 52, 52), '#3a2a12')}`
  },
  // Light and open, on white limbs.
  birch(cx, cy, R, r, hue = 68 + r() * 12) {
    const limbs = Array.from({ length: 6 }, (_, i) => boughs(cx, cy, (i / 6) * TAU + r() * 0.7, R * 0.82, Math.max(3.5, R * 0.07), r, 2)).flat(), ends = limbs.filter(() => r() < 0.62).map(([, , x, y]) => [(x - cx) / R, (y - cy) / R, 0.12 + r() * 0.08]).filter(([x, y]) => Math.hypot(x, y) < 0.95)
    let bark = ''
    for (const [x0, y0, x1, y1, w] of limbs) if (w > 3) { const t = r(), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2; bark += `M${f(x - (Math.cos(a) * w) / 2)} ${f(y - (Math.sin(a) * w) / 2)}L${f(x + Math.cos(a) * w * 0.2)} ${f(y + Math.sin(a) * w * 0.2)}` }
    return `<g opacity=".75">${shade(cx, cy, R, 0.94)}</g>${crown(cx, cy, R, r, ring(11, 0.66, 0.22, r, 0.24), { h: hue + 8, s: 36, l: 29, range: 12, n: 7 })}${wood(limbs, { color: '#e4dfd2', light: '#ffffff', ink: '#3a352d', fall: [3, 4] })}<path d="${bark}" stroke="#2a2622" stroke-width="1.6"/>
      ${crown(cx, cy, R, r, [...ends, ...ring(8, 0.44, 0.17, r, 0.4)], { h: hue, s: 48, l: 39, range: 14, n: 6 })}${dabs(cx, cy, R * 1.02, r, 26 + R / 3, tone(hue - 10, 66, 64), '#33430f')}`
  },
  // Long withies that hang all round it.
  willow(cx, cy, R, r, hue = 74 + r() * 10) {
    const strands = (count, from, to, w, light) => {
      let d = '', dark = ''
      for (let i = 0; i < count; i++) {
        const a = ((i + r()) / count) * TAU, b = a + (r() - 0.5) * 0.7, s = R * from * (0.4 + r()), e = R * to * (0.84 + r() * 0.22), at = (h, k) => `${f(cx + Math.cos(h) * k)} ${f(cy + Math.sin(h) * k)}`
        const line = `M${at(a, s)}Q${at(a + (b - a) * 0.2, (s + e) / 2)} ${at(b, e)}`
        if (lit(Math.cos(b), Math.sin(b), 1) > (r() - 0.5) * 0.8) d += line; else dark += line
      }
      return `<path d="${dark}" stroke="${tone(hue + 12, 36, light - 7)}" stroke-width="${f(w)}" stroke-dasharray="${f(w * 2.6)} ${f(w * 0.5)}"/><path d="${d}" stroke="${tone(hue, 44, light + 5)}" stroke-width="${f(w)}" stroke-dasharray="${f(w * 2.6)} ${f(w * 0.5)}"/>`
    }, w = Math.max(2.4, R * 0.045)
    return `${shade(cx, cy, R, 1)}<path d="${leafy(cx, cy, R * 0.86, r, 15, 0.16)}" fill="${tone(hue + 14, 38, 20)}"/>
      <g fill="none" stroke-linecap="round">${strands(56, 0.3, 1, w * 1.5, 28)}${strands(52, 0.2, 0.86, w * 1.2, 36)}${strands(38, 0.1, 0.6, w, 46)}</g>${dabs(cx, cy, R, r, 20 + R / 6, tone(hue - 8, 60, 62))}`
  },
  // Fronds about a crown of nuts.
  palm(cx, cy, R, r, hue = 88 + r() * 16) {
    const n = 10 + Math.floor(r() * 3), turn = r() * TAU, leaf = (i, k, l) => frond(cx, cy, turn + ((i + (r() - 0.5) * 0.4) / n) * TAU, R * k * (0.9 + r() * 0.16), R * 0.3, r, { h: hue, s: 44, l, n: 11 })
    const low = Array.from({ length: n }, (_, i) => leaf(i, 1, 30)), high = Array.from({ length: 6 }, (_, i) => leaf((i * n) / 6 + 0.5, 0.68, 40))
    const nuts = Array.from({ length: 4 }, (_, i) => { const a = (i / 4) * TAU + r(), d = R * 0.09; return dot(cx + Math.cos(a) * d, cy + Math.sin(a) * d, Math.max(3, R * 0.062), 'fill="#7a5632" stroke="#24160b" stroke-width="1.8"') + dot(cx + Math.cos(a) * d - 1.2, cy + Math.sin(a) * d - 1.4, Math.max(1, R * 0.018), 'fill="#c79f6a"') }).join('')
    return `${fronds(low, [R * 0.2, R * 0.28].map(f))}${fronds(high, [5, 7])}${nuts}`
  },
  // A dark crown held up out of the water on arching roots.
  mangrove(cx, cy, R, r, hue = 118 + r() * 16) {
    const n = 15, limbs = [], feet = []
    for (let i = 0; i < n; i++) { const a = ((i + (r() - 0.5) * 0.5) / n) * TAU, b = a + (r() - 0.5) * 0.4, d = R * (0.92 + r() * 0.24), on = (h, k) => [cx + Math.cos(h) * k, cy + Math.sin(h) * k], [m, e] = [on(a, R * 0.6), on(b, d)], w = Math.max(3.2, R * 0.052); limbs.push([cx, cy, ...m, w * 1.3], [...m, ...e, w]); feet.push(e); if (r() < 0.7) { const g = on(b + (r() < 0.5 ? -0.17 : 0.17), d * 0.97); limbs.push([...m, ...g, w * 0.72]); feet.push(g) } }
    const wet = feet.map(([x, y]) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(R * 0.055)}" ry="${f(R * 0.035)}"/>`).join('')
    return `<g fill="none" stroke="#dcecea" stroke-width="1.4" opacity=".5">${wet}</g>${wood(limbs, { color: '#7b5f45', light: '#b1926e', fall: [5, 8] })}${shade(cx, cy, R * 0.7, 1.02)}
      ${crown(cx, cy, R, r, [...ring(8, 0.44, 0.27, r), ...ring(4, 0.18, 0.25, r)], { h: hue, s: 34, l: 23, range: 15, n: 8 })}${dabs(cx, cy, R * 0.7, r, 14 + R / 8, tone(hue - 20, 44, 52))}`
  },
  // Flat-topped, in layers, as on dry plains.
  acacia(cx, cy, R, r, hue = 66 + r() * 12) {
    const limbs = Array.from({ length: 6 }, (_, i) => boughs(cx, cy, (i / 6) * TAU + r() * 0.5, R * 0.68, Math.max(4, R * 0.07), r, 1)).flat(), flat = { h: hue, s: 36, l: 31, range: 8, n: 12 }
    return `<g opacity=".8">${shade(cx, cy, R, 1)}</g>${crown(cx, cy, R, r, ring(9, 0.74, 0.25, r, 0.12), { ...flat, l: 26 })}${wood(limbs, { color: '#8a6d4a', light: '#c0a077', fall: [4, 6] })}${crown(cx, cy, R, r, [...ring(6, 0.46, 0.2, r, 0.3), ...ring(3, 0.14, 0.17, r, 0.3)], { ...flat, l: 35 })}${dabs(cx, cy, R, r, 30 + R / 2, tone(hue - 8, 54, 60), '#2c2a0c')}`
  },
  // Bare wood, bleached, or charred if it is given a hue.
  dead(cx, cy, R, r, hue) {
    const n = 6 + Math.floor(r() * 2), limbs = Array.from({ length: n }, (_, i) => boughs(cx, cy, (i / n) * TAU + r() * 0.6, R * (0.66 + r() * 0.3), Math.max(5, R * 0.12), r, 3)).flat(), [color, light] = hue === undefined ? ['#8b7d6c', '#c9bda9'] : [tone(hue, 9, 21), tone(hue, 9, 36)]
    return wood(limbs, { color, light, fall: [R * 0.14, R * 0.2].map(f) }) + dot(cx, cy, Math.max(4, R * 0.1), `fill="${light}" stroke="#1d150e" stroke-width="2"`)
  },
}

// ---- What they leave on the ground --------------------------------------------
// The roots of a tree about x, y, to be drawn before it.
export function roots(x, y, radius, r, { count = 7, color = '#6b543a' } = {}) {
  const R = px(radius), limbs = Array.from({ length: count }, (_, i) => boughs(px(x), px(y), ((i + (r() - 0.5) * 0.6) / count) * TAU, R * (0.78 + r() * 0.3), Math.max(5, R * 0.1), r, 2)).flat()
  return wood(limbs, { color, light: '#a58a66', fall: [3, 5] })
}
// A tree that has come down across x, y, with its roots torn up at one end and
// its boughs broken at the other, the way `turn` says. hue gives it leaves still,
// and moss is how much of it has grown over, from 0 to 1.
export function fallenTree(x, y, turn, length, r, { hue, moss = 0.4 } = {}) {
  const L = px(length), from = -L * 0.42, to = L * 0.16, w = Math.max(9, L * 0.052), side = (u) => w * (1 - ((u - from) / (to - from)) * 0.34), [dx, dy] = cast(turn, 9, 13)
  const trunk = `M${f(from)} ${f(-side(from))}Q${f((from + to) / 2)} ${f(-side((from + to) / 2) - 2)} ${f(to)} ${f(-side(to))}L${f(to)} ${f(side(to))}Q${f((from + to) / 2)} ${f(side((from + to) / 2) + 2)} ${f(from)} ${f(side(from))}Z`
  const torn = Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 + (i / 8) * Math.PI, k = w * (1.6 + r() * 1.3); return [from + 4, (Math.sin(a) * w) / 2, from + Math.cos(a) * k * 0.9, Math.sin(a) * k, Math.max(3, w * 0.34) * (0.7 + r() * 0.6)] })
  const broken = [-0.62, -0.2, 0.18, 0.56].flatMap((a) => boughs(to - 5, a * w * 0.5, a + (r() - 0.5) * 0.2, L * (0.3 + r() * 0.1), w * 0.72, r, 2)), stubs = [0.3, 0.55, 0.8].flatMap((t) => { const u = from + (to - from) * t, s = r() < 0.5 ? -1 : 1; return [[u, s * side(u) * 0.7, u + 8 + r() * 10, s * (side(u) + 7 + r() * 9), w * 0.4]] })
  let bark = '', green = ''
  for (let i = 0; i < L / 9; i++) { const u = from + 8 + r() * (to - from - 30), v = (r() - 0.5) * 1.5 * side(u); bark += `M${f(u)} ${f(v)}q${f(8 + r() * 10)} ${f((r() - 0.5) * 3)} ${f(16 + r() * 22)} 0` }
  for (let i = 0; i < (moss * L) / 7; i++) { const u = from + r() * (to - from), v = -side(u) * (0.1 + r() * 0.8); green += dot(u, v, 2.4 + r() * w * 0.26, `fill="${tone(84 + r() * 22, 40, 30 + r() * 14)}" opacity=".85"`) }
  const leaves = hue === undefined ? '' : broken.filter(([, , , , k]) => k < w * 0.55).map(([, , u, v]) => { const size = 7 + r() * w * 0.5; return `<path d="${leafy(u, v, size, r, 6)}" fill="${tone(hue + (r() - 0.5) * 16, 40, 26 + r() * 14)}" stroke="#14200c" stroke-opacity=".5" stroke-width="1.4"/>` }).join('')
  const way = { color: '#74604a', light: '#ab957a', fall: [dx, dy] }
  return at(x, y, turn, `<ellipse cx="${f(from - 2)}" cy="0" rx="${f(w * 1.5)}" ry="${f(w * 2.3)}" fill="#4a3826" opacity=".75" filter="url(#blur2)"/>${wood([...torn, ...broken, ...stubs], way)}
    <path d="${trunk}" transform="translate(${dx} ${dy})" fill="#000" opacity=".38" filter="url(#soft)"/><path d="${trunk}" fill="#74604a" stroke="#1d150e" stroke-width="3" stroke-linejoin="round"/>
    <path d="M${f(from + 6)} ${f(-w * 0.5)}L${f(to - 6)} ${f(-w * 0.36)}" stroke="#ab957a" stroke-width="${f(w * 0.4)}" stroke-linecap="round" opacity=".55"/><path d="${bark}" fill="none" stroke="#33261a" stroke-width="1.7" stroke-linecap="round" opacity=".7"/>${green}${leaves}`)
}
// A fern, or any low plant of fronds.
export function fern(x, y, radius, r, { hue = 96 + r() * 20, light = 31 } = {}) {
  const R = px(radius), n = 8 + Math.floor(r() * 3), turn = r() * TAU, leaf = (i, k, l) => frond(px(x), px(y), turn + ((i + (r() - 0.5) * 0.5) / n) * TAU, R * k * (0.86 + r() * 0.2), R * 0.2, r, { h: hue, s: 40, l, n: Math.max(4, Math.min(8, Math.round(2.5 + radius * 8))) })
  return `<g>${fronds(Array.from({ length: n }, (_, i) => leaf(i, 1, light - 5)), [R * 0.12, R * 0.17].map(f))}${fronds(Array.from({ length: 4 }, (_, i) => leaf((i * n) / 4 + 0.4, 0.55, light + 5)), [2, 3])}</g>`
}

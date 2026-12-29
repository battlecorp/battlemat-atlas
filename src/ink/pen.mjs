// A pen for drawing in SVG as if by hand: every line wavers a little, and
// everything on the sheet is pulled about by the same slow warp, so that what
// lines up on the grid still lines up once drawn.
//
// Positions are in grid cells; CELL is a cell in pixels.
import { AsyncLocalStorage } from 'node:async_hooks'
import fs from 'node:fs'

export const CELL = 50
export const INK = '#231a12'
export const PAPER = '#e6d8b8'
export const FLOOR = '#f2e8cf'

// A number from 0 to 1 for a point of the integer lattice.
export const hash = (x, y, s = 0) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const ease = (t) => t * t * (3 - 2 * t)
// Smooth noise from 0 to 1.
export const noise = (x, y, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = ease(x - xi), v = ease(y - yi)
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

export const WALL = 6.5 // the width of a wall's ink, in pixels
const WARP = 1.5 // pixels
export const f = (n) => Math.round(n * 10) / 10
// A point in cells, as pixels on the warped sheet.
export const pt = (x, y) => [
  x * CELL + (noise(x / 3.3, y / 3.3, 11) - 0.5) * 2 * WARP,
  y * CELL + (noise(x / 3.3, y / 3.3, 23) - 0.5) * 2 * WARP,
]

// Give each sheet its own count of clips, including nested drawings and
// callbacks. Standalone props still need distinct clip IDs when combined into a
// single SVG.
const sheets = new AsyncLocalStorage()
const standalone = { clips: 0 }
export const withSheet = (draw) => sheets.run({ clips: 0 }, draw)
export const nextClip = () => ++(sheets.getStore() ?? standalone).clips

// A line wavers by where it runs from and to, and not by how many were drawn
// before it, so that one chair more leaves the rest of the sheet as it was.
const seedOf = (...ends) => ends.reduce((seed, [x, y]) => Math.floor(hash(Math.round(x * 256), Math.round(y * 256), seed) * 1e9), 1)

// The path of a line through points (in cells), drawn by a hand that wavers.
export function path(points, { closed = false, waver = 0.8, step = 0.3, seed } = {}) {
  const pts = closed ? [...points, points[0]] : points
  let d = ''
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1]
    const len = Math.hypot(bx - ax, by - ay)
    if (len === 0) continue
    const n = Math.max(1, Math.ceil(len / step)), nx = -(by - ay) / len, ny = (bx - ax) / len
    const hand = seed ?? seedOf(pts[i], pts[i + 1])
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = k / n
      let [x, y] = pt(ax + (bx - ax) * t, ay + (by - ay) * t)
      // Nothing at the ends, so that corners meet.
      const taper = Math.min(1, k, n - k)
      const off = (noise(x * 0.05, y * 0.05, hand) - 0.5) * 2 * waver * taper
      x += nx * off; y += ny * off
      d += `${d ? 'L' : 'M'}${f(x)} ${f(y)}`
    }
  }
  return d + (closed ? 'Z' : '')
}

// ---- Shapes, each a string of SVG -----------------------------------------
const attrs = ({ w = 2, fill = 'none', ink = INK, opacity, dash, cap = 'round' } = {}) =>
  `fill="${fill}" stroke="${ink}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"${opacity ? ` opacity="${opacity}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}`
export const line = (points, o = {}) => `<path d="${path(points, o)}" ${attrs(o)}/>`
export const poly = (points, o = {}) => `<path d="${path(points, { ...o, closed: true })}" ${attrs(o)}/>`
export const rectPoints = (x, y, w, h, turn = 0) => {
  const cx = x + w / 2, cy = y + h / 2, c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180)
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([px, py]) => [cx + px * c - py * s, cy + px * s + py * c])
}
export const rect = (x, y, w, h, o = {}) => poly(rectPoints(x, y, w, h, o.turn), o)
export const ringPoints = (cx, cy, rx, ry = rx, { n, from = 0, to = Math.PI * 2, rough = 0, seed = 0 } = {}) => {
  const count = n ?? Math.max(10, Math.ceil(((to - from) * Math.max(rx, ry)) / 0.22))
  const full = Math.abs(to - from - Math.PI * 2) < 1e-6
  const pts = []
  for (let i = 0; i < (full ? count : count + 1); i++) {
    const a = from + ((to - from) * i) / count
    const r = 1 + (rough ? (noise(Math.cos(a) * 2.2 + 9 + cx, Math.sin(a) * 2.2 + 9 + cy, seed) - 0.5) * 2 * rough : 0)
    pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r])
  }
  return pts
}
export const circle = (cx, cy, r, o = {}) => poly(ringPoints(cx, cy, r, o.ry ?? r, o), { step: 1, ...o })
export const arc = (cx, cy, r, from, to, o = {}) => line(ringPoints(cx, cy, r, r, { from, to }), { step: 1, ...o })
// A dot of ink, not quite round.
export const blot = (x, y, r, o = {}) => {
  const [px, py] = pt(x, y)
  return `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(r * CELL)}" ry="${f(r * CELL * (o.squash ?? 0.92))}" fill="${o.ink ?? INK}"${o.opacity ? ` opacity="${o.opacity}"` : ''}${o.turn ? ` transform="rotate(${o.turn} ${f(px)} ${f(py)})"` : ''}/>`
}
export const group = (body, extra = '') => `<g ${extra}>${body}</g>`

// A stroke of the quill, which swells and thins as it goes: the path of its
// outline, to fill with ink. width is in pixels, and is one number, the widths
// it passes through from end to end ([1, 3, 0.5]), or a function of how far
// along it is, from 0 to 1. All outlines run clockwise, so that many strokes
// can share a path without cutting holes in one another where they cross.
export function quill(points, width = [0.6, 2, 0.6]) {
  const widths = [width].flat(), last = widths.length - 1
  const between = (t) => { const i = Math.min(last - 1, Math.floor(t * last)); return widths[i] + (widths[i + 1] - widths[i]) * (t * last - i) }
  const at = typeof width === 'function' ? width : last ? between : () => width
  const line = points.map(([x, y]) => pt(x, y)), n = line.length, there = [], back = []
  line.forEach(([x, y], i) => {
    const [ax, ay] = line[Math.max(0, i - 1)], [bx, by] = line[Math.min(n - 1, i + 1)]
    const half = Math.max(0, at(n > 1 ? i / (n - 1) : 0)) / 2 / (Math.hypot(bx - ax, by - ay) || 1), nx = (by - ay) * half, ny = -(bx - ax) * half
    there.push(`${f(x + nx)} ${f(y + ny)}`); back.unshift(`${f(x - nx)} ${f(y - ny)}`)
  })
  return `M${there.join('L')}L${back.join('L')}Z`
}
// The quickest of its strokes: full weight at a, lifting off by b. bend bows
// it to the left of its way, or to the right if less than 0, by that part of
// its length.
export function flick(a, b, width = 1.5, bend = 0) {
  const [ax, ay] = pt(...a), [bx, by] = pt(...b), len = Math.hypot(bx - ax, by - ay) || 1
  const nx = (by - ay) / len, ny = -(bx - ax) / len, half = width / 2
  const mx = (ax + bx) / 2 + nx * bend * len, my = (ay + by) / 2 + ny * bend * len
  return `M${f(ax + nx * half)} ${f(ay + ny * half)}Q${f(mx + nx * half * 0.8)} ${f(my + ny * half * 0.8)} ${f(bx)} ${f(by)}Q${f(mx - nx * half * 0.8)} ${f(my - ny * half * 0.8)} ${f(ax - nx * half)} ${f(ay - ny * half)}Z`
}

export const TAU = Math.PI * 2
export const polar = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
export const deg = (d) => (d * Math.PI) / 180

// Chaikin's corner cutting, on the points that are marked as free to move.
// Whatever a point carries after its x and y, the points cut from it carry too.
export function soften(points, free, rounds = 2) {
  let pts = points, flags = free
  for (let r = 0; r < rounds; r++) {
    const next = [], nextFlags = [], n = pts.length
    for (let i = 0; i < n; i++) {
      if (!flags[i]) { next.push(pts[i]); nextFlags.push(false); continue }
      const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n]
      next.push([b[0] + (a[0] - b[0]) * 0.25, b[1] + (a[1] - b[1]) * 0.25, ...b.slice(2)]); nextFlags.push(true)
      next.push([b[0] + (c[0] - b[0]) * 0.25, b[1] + (c[1] - b[1]) * 0.25, ...b.slice(2)]); nextFlags.push(true)
    }
    pts = next; flags = nextFlags
  }
  return pts
}

// ---- Lettering ------------------------------------------------------------
// The hands it is written in: 'fell' (IM Fell English, which has an italic),
// 'sc' (its small capitals), 'title' (Pirata One), 'hand' (Fondamento, a
// penman's round hand, with an italic) and 'uncial' (Uncial Antiqua). The
// fonts are in fonts/ with their licences, and fontFaces() is the <style> that
// carries those a drawing uses in its <defs>, so that the drawing needs
// nothing installed. Each is listed by its family, its file and its style.
export const FACES = {
  fell: [['Fell', 'im-fell-english-latin-400-normal', 'normal'], ['Fell', 'im-fell-english-latin-400-italic', 'italic']],
  sc: [['Fell SC', 'im-fell-english-sc-latin-400-normal']],
  title: [['Pirata', 'pirata-one-latin-400-normal']],
  hand: [['Fondamento', 'fondamento-latin-400-normal', 'normal'], ['Fondamento', 'fondamento-latin-400-italic', 'italic']],
  uncial: [['Uncial', 'uncial-antiqua-latin-400-normal']],
}
export const fontFile = (font, italic = false) => fs.readFileSync(new URL(`../../fonts/${(FACES[font][italic ? 1 : 0] ?? FACES[font][0])[1]}.woff2`, import.meta.url))
export const fontFaces = (fonts = ['fell', 'sc', 'title']) => `<style>
${fonts.flatMap((font) => FACES[font].map(([family, , style]) => `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${fontFile(font, style === 'italic').toString('base64')}) format('woff2')${style ? `;font-style:${style}` : ''}}`)).join('\n')}
</style>`

// Words at a place, in cells. halo rims the letters in the floor's colour, to
// keep them clear of what is drawn under them.
export const text = (x, y, words, { size = 0.6, font = 'fell', anchor = 'middle', ink = INK, turn = 0, spacing = 0, halo = false, opacity, italic = false } = {}) => {
  const [px, py] = pt(x, y)
  const family = `'${FACES[font][0][0]}', serif`
  return `<text x="${f(px)}" y="${f(py)}" font-family="${family}" font-size="${f(size * CELL)}" text-anchor="${anchor}" fill="${ink}"${italic ? ' font-style="italic"' : ''}${spacing ? ` letter-spacing="${f(spacing * CELL)}"` : ''}${turn ? ` transform="rotate(${turn} ${f(px)} ${f(py)})"` : ''}${halo ? ` stroke="${FLOOR}" stroke-width="${f(size * CELL * 0.22)}" paint-order="stroke" stroke-linejoin="round"` : ''}${opacity ? ` opacity="${opacity}"` : ''}>${words}</text>`
}

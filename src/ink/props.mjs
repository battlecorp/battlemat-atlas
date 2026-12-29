// Things that stand in rooms, each a string of SVG drawn with the pen: tables
// and coffins, barrels and bones, pools and webs. Places and sizes are in
// grid cells; a `seed` makes a thing that is scattered or rough the same each
// time it is drawn.
import { INK, PAPER, FLOOR, hash, pt, f, line, poly, rect, rectPoints, circle, arc, ringPoints, blot, path as pen, TAU, polar, deg, nextClip } from './pen.mjs'
import { rng } from '../core/random.mjs'

export const WASH = '#5b4a36'

export const table = (x, y, w, h, o = {}) => rect(x, y, w, h, { fill: FLOOR, w: 2.2, ...o }) +
  (w > h ? line(rectPoints(x + 0.15, y + h * 0.5, w - 0.3, 0, o.turn).slice(0, 2), { w: 1, opacity: 0.5 }) : line([rectPoints(x + w * 0.5, y + 0.15, 0, h - 0.3, o.turn)[0], rectPoints(x + w * 0.5, y + 0.15, 0, h - 0.3, o.turn)[2]], { w: 1, opacity: 0.5 }))
export const bench = (x, y, w, h, o = {}) => rect(x, y, w, h, { fill: FLOOR, w: 1.8, ...o })
export const desk = (x, y, w = 1.4, h = 0.85) => rect(x, y, w, h, { fill: FLOOR, w: 2.2 }) + rect(x + 0.18, y + 0.16, w * 0.42, h - 0.32, { w: 1, waver: 0.2 }) + blot(x + w - 0.24, y + 0.26, 0.075)
// A case of books, scrolls or jars: ticks along it for what it holds.
export const shelf = (x, y, w, h) => {
  let s = rect(x, y, w, h, { fill: FLOOR, w: 2.1 })
  if (w > h) for (let t = 0.22; t < w - 0.1; t += 0.2 + hash(Math.round(x * 9), Math.round(t * 50), 4) * 0.12) s += line([[x + t, y + 0.04], [x + t, y + h - 0.04]], { w: 1.1, waver: 0 })
  else for (let t = 0.22; t < h - 0.1; t += 0.2 + hash(Math.round(y * 9), Math.round(t * 50), 4) * 0.12) s += line([[x + 0.04, y + t], [x + w - 0.04, y + t]], { w: 1.1, waver: 0 })
  return s
}
export const pillar = (x, y, r = 0.3) => circle(x, y, r, { fill: INK, w: 1.5, n: 14 })
export const post = (x, y, s = 0.5) => rect(x - s / 2, y - s / 2, s, s, { fill: INK, w: 1.5 })
export const statue = (x, y, r = 0.42) => {
  let s = circle(x, y, r, { fill: FLOOR, w: 2.2, n: 16 })
  for (let i = 0; i < 5; i++) s += line([polar(x, y, r * 0.78, deg(-90 + i * 144)), polar(x, y, r * 0.78, deg(-90 + (i + 1) * 144))], { w: 1.2, waver: 0 })
  return s
}
export const altar = (x, y, w, h) => rect(x, y, w, h, { fill: FLOOR, w: 2.4 }) + rect(x + 0.12, y + 0.12, w - 0.24, h - 0.24, { w: 1 }) +
  line([[x + w / 2, y + 0.2], [x + w / 2, y + h - 0.2]], { w: 1.6, waver: 0 }) + line([[x + w / 2 - 0.2, y + h * 0.42], [x + w / 2 + 0.2, y + h * 0.42]], { w: 1.6, waver: 0 })
// A stone coffin, head to the north unless turned.
export const coffin = (x, y, w, h, turn = 0) => {
  const cx = x + w / 2, cy = y + h / 2, c = Math.cos(deg(turn)), s = Math.sin(deg(turn))
  const at = ([px, py]) => [cx + px * c - py * s, cy + px * s + py * c]
  const outer = [[-w * 0.32, -h / 2], [w * 0.32, -h / 2], [w / 2, -h * 0.22], [w * 0.36, h / 2], [-w * 0.36, h / 2], [-w / 2, -h * 0.22]].map(at)
  const inner = [[-w * 0.2, -h * 0.4], [w * 0.2, -h * 0.4], [w * 0.34, -h * 0.2], [w * 0.24, h * 0.4], [-w * 0.24, h * 0.4], [-w * 0.34, -h * 0.2]].map(at)
  return poly(outer, { fill: FLOOR, w: 2.3 }) + poly(inner, { w: 1 }) + line([at([0, -h * 0.28]), at([0, h * 0.12])], { w: 1.5, waver: 0 }) + line([at([-w * 0.16, -h * 0.14]), at([w * 0.16, -h * 0.14])], { w: 1.5, waver: 0 })
}
export const bed = (x, y, w, h, o = {}) => rect(x, y, w, h, { fill: FLOOR, w: 2, ...o }) +
  (w > h ? rect(x + 0.1, y + 0.12, 0.42, h - 0.24, { w: 1.1 }) + line([[x + 0.75, y + 0.05], [x + 0.75, y + h - 0.05]], { w: 1.1 }) : rect(x + 0.12, y + 0.1, w - 0.24, 0.42, { w: 1.1 }) + line([[x + 0.05, y + 0.75], [x + w - 0.05, y + 0.75]], { w: 1.1 }))
export const chest = (x, y, turn = 0) => rect(x, y, 0.8, 0.55, { fill: FLOOR, w: 2.1, turn }) + rect(x + 0.07, y + 0.07, 0.66, 0.16, { w: 1, turn, waver: 0.2 }) + blot(x + 0.4, y + 0.36, 0.055)
export const barrel = (x, y, r = 0.3) => circle(x, y, r, { fill: FLOOR, w: 2, n: 12 }) + circle(x, y, r * 0.6, { w: 1, n: 10 })
export const crate = (x, y, s = 0.6, turn = 0) => rect(x, y, s, s, { fill: FLOOR, w: 2, turn }) + line([rectPoints(x, y, s, s, turn)[0], rectPoints(x, y, s, s, turn)[2]], { w: 1 }) + line([rectPoints(x, y, s, s, turn)[1], rectPoints(x, y, s, s, turn)[3]], { w: 1 })
export const sack = (x, y, r = 0.3, seed = 1) => circle(x, y, r, { fill: FLOOR, w: 1.9, rough: 0.18, seed }) + line([[x - r * 0.3, y - r * 0.5], [x + r * 0.1, y - r * 0.2]], { w: 1 })
// A heap of loose stone, slag or coal.
export const rubble = (x, y, radius, n, seed = 1, o = {}) => {
  const r = rng(seed * 31 + 7)
  let s = ''
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * radius, size = 0.07 + r() * 0.16 * (1 - d / (radius * 1.6))
    s += circle(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85, size, { fill: o.dark && r() < 0.6 ? INK : FLOOR, w: 1.3, rough: 0.35, seed: i + seed, n: 7 })
  }
  return s
}
export const bone = (x, y, len, turn) => {
  const a = deg(turn), ux = Math.cos(a) * len / 2, uy = Math.sin(a) * len / 2
  return line([[x - ux, y - uy], [x + ux, y + uy]], { w: 1.7, waver: 0 }) + blot(x - ux, y - uy, 0.045) + blot(x + ux, y + uy, 0.045)
}
export const skullMark = (x, y, r = 0.15) => circle(x, y, r, { fill: FLOOR, w: 1.5, n: 10 }) + blot(x - r * 0.38, y - r * 0.05, r * 0.2) + blot(x + r * 0.38, y - r * 0.05, r * 0.2) + line([[x - r * 0.3, y + r * 0.62], [x + r * 0.3, y + r * 0.62]], { w: 1, waver: 0 })
export const bones = (x, y, n, seed = 1, spread = 0.5) => {
  const r = rng(seed * 17 + 3)
  let s = ''
  for (let i = 0; i < n; i++) s += bone(x + (r() - 0.5) * spread * 2, y + (r() - 0.5) * spread * 2, 0.2 + r() * 0.16, r() * 180)
  return s + skullMark(x + (r() - 0.5) * spread, y + (r() - 0.5) * spread, 0.13)
}
// Coin, a great deal of it.
export const coins = (x, y, rx, ry, n, seed = 1) => {
  const r = rng(seed * 13 + 5)
  let s = ''
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.pow(r(), 0.7)
    const [px, py] = pt(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry)
    s += `<circle cx="${f(px)}" cy="${f(py)}" r="${f(2.2 + r() * 1.6)}"/>`
  }
  return `<g fill="${FLOOR}" stroke="${INK}" stroke-width="1.1">${s}</g>`
}
export const hoard = (x, y, rx, ry, seed = 1) => {
  const r = rng(seed * 5 + 11)
  let s = circle(x, y, rx, { ry, fill: FLOOR, w: 1.6, rough: 0.16, seed, opacity: 0.9 }) + coins(x, y, rx * 0.96, ry * 0.96, Math.round(rx * ry * 46), seed)
  // The heap's shape: a few crests, and the odd thing that is not coin.
  for (let i = 0; i < Math.round(rx * 1.6); i++) {
    const a = r() * TAU, d = 0.25 + r() * 0.5, cx = x + Math.cos(a) * d * rx, cy = y + Math.sin(a) * d * ry
    s += arc(cx, cy, 0.3 + r() * 0.4, deg(200 + r() * 40), deg(320 + r() * 40), { w: 1.5 })
    if (r() < 0.5) s += circle(cx + 0.2, cy + 0.25, 0.11, { fill: INK, w: 1, n: 4 })
  }
  return s
}

// Water: a pale wash, a shore, and small waves.
export const water = (points, seed = 1, o = {}) => {
  const id = o.id ?? `water-${nextClip()}`, r = rng(seed * 3 + 1)
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const d = pen(points, { closed: true, step: 0.4, waver: 1 })
  let waves = ''
  for (let i = 0; i < (x1 - x0) * (y1 - y0) * (o.density ?? 0.75); i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), w = 0.3 + r() * 0.45
    waves += line([[x, y], [x + w * 0.25, y - 0.07], [x + w * 0.5, y], [x + w * 0.75, y + 0.07], [x + w, y]], { w: 1.2, waver: 0, opacity: 0.75 })
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  const inner = points.map(([x, y]) => [cx + (x - cx) * 0.93, cy + (y - cy) * 0.9])
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${WASH}" fill-opacity=".17" stroke="${o.shore === false ? 'none' : INK}" stroke-width="1.8"/><g clip-path="url(#${id})">${waves}${o.shore === false ? '' : line([...inner, inner[0]], { w: 1, dash: '9 7', opacity: 0.6, step: 0.5 })}</g>`
}
export const pool = (cx, cy, rx, ry = rx, seed = 1, o = {}) => water(ringPoints(cx, cy, rx, ry, { rough: o.rough ?? 0, seed }), seed, o)
export const fire = (x, y, r = 0.35) => {
  let s = circle(x, y, r, { fill: FLOOR, w: 2, n: 12 }) + blot(x, y, r * 0.38)
  for (let i = 0; i < 8; i++) s += line([polar(x, y, r * 1.25, (i / 8) * TAU + 0.2), polar(x, y, r * (i % 2 ? 1.65 : 1.95), (i / 8) * TAU + 0.2)], { w: 1.3, waver: 0 })
  return s
}
export const web = (x, y, r, from = 0, to = 360, seed = 1) => {
  let s = ''
  const spokes = Math.max(3, Math.round((to - from) / 30))
  for (let i = 0; i <= spokes; i++) s += line([[x, y], polar(x, y, r * (0.85 + hash(i, seed, 2) * 0.3), deg(from + ((to - from) * i) / spokes))], { w: 1, waver: 0.4 })
  for (const t of [0.35, 0.62, 0.9]) {
    const pts = []
    for (let i = 0; i <= spokes; i++) {
      pts.push(polar(x, y, r * t * (0.9 + hash(i, seed, 3) * 0.2), deg(from + ((to - from) * i) / spokes)))
      if (i < spokes) pts.push(polar(x, y, r * t * 0.86, deg(from + ((to - from) * (i + 0.5)) / spokes)))
    }
    s += line(pts, { w: 0.9, waver: 0, step: 1 })
  }
  return s
}
export const cocoon = (x, y, turn, len = 0.7) => circle(x, y, len / 2, { ry: len * 0.22, fill: FLOOR, w: 1.7, n: 12 }).replace('<path', `<path transform="rotate(${turn} ${f(pt(x, y)[0])} ${f(pt(x, y)[1])})"`) + line([[x - 0.15, y], [x + 0.15, y]], { w: 0.9, waver: 0 })
export const mushroom = (x, y, r) => {
  let s = circle(x, y, r, { fill: FLOOR, w: 1.6, n: 12, rough: 0.08, seed: Math.round(x * 7 + y) })
  if (r > 0.3) for (let i = 0; i < 9; i++) s += line([polar(x, y, r * 0.3, (i / 9) * TAU), polar(x, y, r * 0.88, (i / 9) * TAU)], { w: 0.9, waver: 0 })
  return s + blot(x, y, r * 0.22)
}
export const mushrooms = (cx, cy, rx, ry, n, seed = 1) => {
  const r = rng(seed * 23 + 9)
  let s = ''
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()); s += mushroom(cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry, 0.09 + r() * 0.16) }
  return s
}
// Dripstone: rings and dots.
export const dripstone = (cx, cy, radius, n, seed = 1) => {
  const r = rng(seed * 29 + 1)
  let s = ''
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * radius, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, size = 0.08 + r() * 0.13; s += circle(x, y, size, { fill: FLOOR, w: 1.4, n: 8, rough: 0.2, seed: i }) + blot(x + 0.02, y - 0.02, size * 0.3) }
  return s
}
export const crystal = (x, y, s = 0.3, turn = 0) => poly(rectPoints(x - s / 2, y - s * 0.8, s, s * 1.6, 0).map(([px, py], i) => [[x, y - s], [x + s * 0.5, y], [x, y + s], [x - s * 0.5, y]][i]), { fill: FLOOR, w: 1.5, turn }) + line([[x, y - s], [x, y + s]], { w: 0.9, waver: 0 })
export const grate = (x, y, w, h) => {
  let s = rect(x, y, w, h, { fill: INK, w: 2.2 })
  for (let t = 0.3; t < w; t += 0.3) s += line([[x + t, y + 0.06], [x + t, y + h - 0.06]], { w: 1.6, ink: PAPER, waver: 0 })
  for (let t = 0.3; t < h; t += 0.3) s += line([[x + 0.06, y + t], [x + w - 0.06, y + t]], { w: 1.6, ink: PAPER, waver: 0 })
  return s
}
export const dais = (x, y, w, h, steps = 2) => {
  let s = ''
  for (let i = 0; i < steps; i++) s += rect(x + i * 0.18, y + i * 0.18, w - i * 0.36, h - i * 0.36, { fill: i ? 'none' : FLOOR, w: i ? 1.2 : 2 })
  return s
}
export const chain = (a, b) => line([a, b], { w: 2.4, dash: '2 7', waver: 0.3 }) + line([a, b], { w: 0.8, waver: 0.3, opacity: 0.6 })
export const tent = (x, y, w, h, turn = 0) => rect(x, y, w, h, { fill: FLOOR, w: 2, turn }) + line([rectPoints(x, y + h / 2, w, 0, turn)[0], rectPoints(x, y + h / 2, w, 0, turn)[1]].map((p, i) => rectPoints(x, y, w, h, turn)[i ? 1 : 0].map((v, k) => (v + rectPoints(x, y, w, h, turn)[i ? 2 : 3][k]) / 2)), { w: 1.4 })
export const boat = (x, y, turn = 0) => {
  const c = Math.cos(deg(turn)), s = Math.sin(deg(turn)), at = ([px, py]) => [x + px * c - py * s, y + px * s + py * c]
  return poly([[-0.75, 0], [-0.4, -0.3], [0.45, -0.3], [0.8, 0], [0.45, 0.3], [-0.4, 0.3]].map(at), { fill: FLOOR, w: 2 }) + line([at([-0.1, -0.28]), at([-0.1, 0.28])], { w: 1.2 }) + line([at([0.3, -0.28]), at([0.3, 0.28])], { w: 1.2 })
}
// Skulls in niches along a wall: `side` is which way the wall lies.
export const niches = (from, to, y, skip = []) => {
  let s = ''
  for (let x = from; x <= to; x++) if (!skip.some(([a, b]) => x + 0.5 > a && x + 0.5 < b)) s += skullMark(x + 0.5, y, 0.14)
  return s
}
export const scales = (x, y, s = 1) => line([[x - s, y], [x + s, y]], { w: 2.2 }) + circle(x, y, 0.14 * s, { fill: INK, n: 8 }) + circle(x - s, y, 0.42 * s, { fill: FLOOR, w: 2, n: 14 }) + circle(x + s, y, 0.42 * s, { fill: FLOOR, w: 2, n: 14 }) + circle(x - s, y, 0.26 * s, { w: 1, n: 10 }) + circle(x + s, y, 0.26 * s, { w: 1, n: 10 })
export const straw = (x, y, seed = 1) => {
  const r = rng(seed * 19 + 2)
  let s = ''
  for (let i = 0; i < 9; i++) { const a = r() * Math.PI, px = x + (r() - 0.5) * 0.9, py = y + (r() - 0.5) * 0.7; s += line([[px - Math.cos(a) * 0.22, py - Math.sin(a) * 0.22], [px + Math.cos(a) * 0.22, py + Math.sin(a) * 0.22]], { w: 1, waver: 0, opacity: 0.8 }) }
  return s
}
export const placard = (x, y, turn = 0) => line([[x, y], [x, y + 0.55]], { w: 1.6, waver: 0 }) + rect(x - 0.28, y - 0.3, 0.56, 0.36, { fill: FLOOR, w: 1.6, turn }) + line([[x - 0.16, y - 0.12], [x + 0.16, y - 0.12]], { w: 0.9, waver: 0 })
export const papers = (x, y, n, seed = 1) => {
  const r = rng(seed * 41 + 6)
  let s = ''
  for (let i = 0; i < n; i++) s += rect(x + (r() - 0.5) * 0.9, y + (r() - 0.5) * 0.7, 0.26, 0.19, { fill: FLOOR, w: 1, turn: r() * 180, waver: 0.2 })
  return s
}

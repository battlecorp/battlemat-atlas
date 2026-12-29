// High ground: mountains, hills, cliffs and contours, drawn from the side as
// the old maps have them, with the light coming from the west.
import { INK, hash, noise, quill, flick } from '../ink/pen.mjs'
import { rng } from '../core/random.mjs'
import { part, stand, strewn, LAND } from './part.mjs'
import { mix, seedAt, trace, smooth, ragged, rounded, course, scatter, field, reading, isolines, bounds } from './geometry.mjs'

// The two paths of anything drawn here: what it hides, and its ink.
const shape = (hides, ink, color = INK, fill = LAND) => `<path d="${trace(hides, true)}" fill="${fill}"/><path d="${ink}" fill="${color}"/>`
// One spine, or several.
const listed = (spines) => (typeof spines[0][0] === 'number' ? [spines] : spines)
// The place a part of the way along a line of points.
const on = (line, t) => { const at = Math.max(0, Math.min(line.length - 1.001, t * (line.length - 1))), i = Math.floor(at); return mix(line[i], line[i + 1], at - i) }

// ---- Mountains ------------------------------------------------------------
// One side of a mountain, from the foot up to the summit. It steepens as it
// climbs, and somewhere on the way it may lie back in a shoulder.
function slope(foot, summit, height, r) {
  const steps = Math.max(5, Math.round(height * 5)), curve = 1.1 + r() * 0.6, out = foot[0] - summit[0]
  const at = 0.3 + r() * 0.4, shoulder = r() < 0.65 ? 0.03 + r() * 0.07 : 0, line = [foot]
  for (let i = 1; i < steps; i++) {
    const t = i / steps, ledge = shoulder * Math.exp(-(((t - at) / 0.15) ** 2))
    const rise = Math.max(0.01, t ** curve + ledge + (r() - 0.5) * 0.055)
    line.push([foot[0] + (summit[0] - foot[0]) * (t + (r() - 0.5) * 0.045) + out * ledge * 0.7, foot[1] + (summit[1] - foot[1]) * rise])
  }
  return [...line, summit]
}

// The dark side: strokes that leave the spine and fall away to the right. From
// high on the spine they reach the far slope, and from lower down, the foot.
function shadow(spine, right, ground, height, r, shade) {
  if (shade === 'bare') return ''
  const down = [...right].reverse(), base = [right[0], mix(right[0], spine.at(-1), 0.5), spine.at(-1)].map(([x, y], i) => [x, i ? ground + height * 0.025 : y])
  const fall = (t) => (t <= 1 ? on(down, t) : on(base, (t - 1) * 1.25)), solid = shade === 'solid'
  let ink = ''
  if (solid) {
    // Black, with a torn edge.
    const teeth = Math.max(4, Math.round(height * 4)) * 2, edge = []
    for (let i = teeth; i > 0; i--) edge.push(mix(on(spine, i / teeth), fall((i / teeth) * 1.3 + 0.22), i % 2 ? 0.45 + r() * 0.2 : 0.85 + r() * 0.15))
    ink += trace([...spine, ...edge], true)
  }
  const strokes = Math.max(4, Math.round(height / (solid ? 0.13 : 0.085)))
  for (let i = 0; i < strokes; i++) {
    const t = 0.02 + (0.96 * (i + r() * 0.7)) / strokes, a = on(spine, t), b = fall(t * 1.42 + 0.2 + r() * 0.08)
    ink += flick(solid ? mix(a, b, 0.4) : a, mix(a, b, 0.6 + r() * 0.36), solid ? 2.4 : 1.4, 0.03 + r() * 0.05)
  }
  return ink
}

// The spine that parts the light side from the dark, from the summit to the foot.
function spineOf(summit, foot, width, height, r) {
  const bends = Math.max(3, Math.round(2.4 + height * 1.5)), line = [summit]
  let side = r() < 0.5 ? 1 : -1
  for (let i = 1; i <= bends; i++) {
    const t = i / bends, [x, y] = mix(summit, foot, t)
    line.push([x + side * width * (0.025 + r() * 0.055) * (0.5 + t * 0.7), y])
    side = -side
  }
  return line
}

// A mountain with its foot at x, y. shade is 'hatch', 'solid' for black
// shadows, or 'bare'.
export function mountain(x, y, w = 2, h = 1.8, { seed = seedAt(x, y), shade = 'hatch', ink = INK } = {}) {
  const r = rng(seed), summit = [x + (r() - 0.5) * 0.24 * w, y - h]
  const left = slope([x - w / 2, y + (r() - 0.5) * 0.05 * h], summit, h, r), right = slope([x + w / 2, y + (r() - 0.5) * 0.05 * h], summit, h, r)
  const spine = spineOf(summit, [x + w * (0.02 + r() * 0.13), y - h * (0.02 + r() * 0.1)], w, h, r)
  let d = quill(left, [0.8, 1.8]) + quill(right, [1, 2]) + quill(spine, [2, 0.5]) + shadow(spine, right, y, h, r, shade)
  // A few creases on the light side.
  for (let i = 0; i < 1 + r() * 2.4 * Math.min(1, h); i++) {
    const a = on(left, 0.35 + r() * 0.5)
    d += flick(a, [a[0] + w * (0.02 + r() * 0.05), a[1] + h * (0.12 + r() * 0.2)], 1.2, -0.07)
  }
  return stand(x, y, w, h, shape([...left, ...[...right].reverse(), [x + w * 0.25, y + h * 0.06], [x - w * 0.2, y + h * 0.06]], d, ink))
}

// A mountain with fire in it: a broken cone, and its smoke drifting east.
export function volcano(x, y, w = 2.4, h = 1.8, { seed = seedAt(x, y), shade = 'hatch', ink = INK, smoke = true } = {}) {
  const r = rng(seed), mouth = w * 0.11, lip = y - h
  const left = slope([x - w / 2, y], [x - mouth, lip + h * 0.02], h, r), right = slope([x + w / 2, y], [x + mouth, lip], h, r)
  const spine = spineOf([x + mouth * 0.25, lip + h * 0.09], [x + w * 0.08, y - h * 0.05], w, h, r)
  const crater = [], hollow = []
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2; crater.push([x + Math.cos(a) * mouth, lip + h * 0.01 + Math.sin(a) * mouth * 0.42]); hollow.push([x + Math.cos(a) * mouth * 0.72, lip + h * 0.015 + Math.sin(a) * mouth * 0.24]) }
  let d = quill(left, [0.8, 1.8]) + quill(right, [1, 2]) + quill(crater, 1.4) + trace(hollow, true) + quill(spine, [1.6, 0.5]) + shadow(spine, right, y, h, r, shade)
  // Runnels where the fire has come down.
  for (const [t, long] of [[-0.35, 0.3], [0, 0.42], [0.4, 0.26]]) {
    const run = [[x + mouth * t, lip + mouth * 0.45]]
    for (let i = 1; i < 5; i++) run.push([x + mouth * t * (1 + i * 0.5) + (r() - 0.5) * 0.07 * w, lip + mouth * 0.45 + (h * long * i) / 4])
    d += quill(run, [2, 0.6])
  }
  let cloud = ''
  if (smoke) {
    // Billows, larger as they rise. Their fill goes over all their ink, which
    // leaves the outline of the whole.
    let rims = '', fills = '', curls = ''
    for (let i = 0; i < 15; i++) {
      const t = i / 14, cx = x + t ** 1.6 * w * 0.8 + (r() - 0.5) * w * (0.02 + t * 0.12), cy = lip - h * (0.02 + t ** 0.8 * 0.55) + (r() - 0.5) * h * 0.1 * t, size = w * (0.03 + t * 0.075) * (0.75 + r() * 0.5), ring = []
      for (let k = 0; k <= 14; k++) { const a = (k / 14) * Math.PI * 2; ring.push([cx + Math.cos(a) * size, cy + Math.sin(a) * size * 0.8]) }
      rims += trace(ring, true); fills += trace(ring, true)
      if (i % 2) { const curl = []; for (let k = 0; k <= 7; k++) { const a = -0.7 + (k / 7) * 2.6; curl.push([cx + Math.cos(a) * size * 0.74, cy + Math.sin(a) * size * 0.58]) } curls += quill(curl, [0.4, 1.5, 0.4]) }
    }
    cloud = `<path d="${rims}" fill="none" stroke="${ink}" stroke-width="2.6"/><path d="${fills}" fill="${LAND}"/><path d="${curls}" fill="${ink}"/>`
  }
  const cone = stand(x, y, w, h, cloud + shape([...left, ...[...right].reverse(), [x + w * 0.2, y + h * 0.05], [x - w * 0.2, y + h * 0.05]], d, ink))
  if (smoke) cone.clear.push({ x, y: y - h * 1.62, w: w * 0.88, h: h * 0.62, of: cone.clear[0].of })
  return cone
}

// A range along a spine, or a list of them: a crest of peaks, and spurs of
// lesser ones running out to either side as far as half the breadth. It sinks
// towards its ends unless taper is 0.
export function range(spines, { height = 2, breadth = 3.4, taper = 1, seed = 1, shade, ink } = {}) {
  const peaks = []
  const raise = (x, y, h) => {
    const w = h * (0.95 + hash(Math.round(x * 50), Math.round(y * 50), seed + 3) * 0.4)
    if (peaks.some((p) => Math.abs(p[0] - x) < (p[2] + w) * 0.13 && Math.abs(p[1] - y) < (p[3] + h) * 0.13)) return
    peaks.push([x, y, w, h])
  }
  for (const spine of listed(spines)) {
    const way = course(smooth(spine, { step: 0.2 }))
    for (let d = 0, i = 0; d <= way.length; i++) {
      const [x, y, turn] = way.at(d), t = d / way.length, luck = (k) => hash(i, k, seed)
      const end = 1 - taper * (1 - Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 1.5 + 0.12)) * 0.62
      const h = height * end * (0.78 + luck(1) * 0.4), [nx, ny] = [-Math.sin(turn), Math.cos(turn)]
      raise(x + (luck(2) - 0.5) * 0.35, y + (luck(3) - 0.5) * 0.35, h)
      for (const side of [-1, 1]) {
        const reach = (breadth / 2) * end * (0.55 + luck(5 + side) * 0.65), lean = (luck(8 + side) - 0.5) * 0.9
        for (let out = h * 0.42; out <= reach; out += Math.max(0.3, h * (0.3 + luck(out * 9) * 0.12))) {
          const size = h * (0.72 - 0.42 * (out / (breadth / 2))) * (0.85 + hash(i, Math.round(out * 20), seed + side) * 0.3)
          raise(x + nx * side * out + Math.cos(turn) * lean * out + (luck(out * 7) - 0.5) * 0.3, y + ny * side * out + Math.sin(turn) * lean * out + (luck(out * 5) - 0.5) * 0.25, Math.max(0.32, size))
        }
      }
      // Peaks stand closer up and down the sheet than across it.
      d += 1 / Math.hypot(Math.cos(turn) / (h * 0.62), Math.sin(turn) / (h * 0.4))
    }
  }
  return strewn(peaks.map(([x, y, w, h]) => mountain(x, y, w, h, { seed: seedAt(x, y, seed), shade, ink })))
}

// ---- Hills ----------------------------------------------------------------
export function hill(x, y, w = 1.2, h = 0.45, { seed = seedAt(x, y), ink = INK } = {}) {
  const r = rng(seed), lean = (r() - 0.5) * 0.35, top = []
  for (let i = 0; i <= 12; i++) { const t = i / 12, u = t + lean * t * (1 - t); top.push([x - w / 2 + w * t, y - h * Math.sin(Math.PI * u) ** 0.85 * (1 + (r() - 0.5) * 0.05)]) }
  let d = quill(smooth(top, { step: 0.05 }), (t) => 0.6 + 1.5 * Math.sin(Math.PI * Math.min(1, t * 0.78 + 0.12)))
  // Strokes down the dark side, as rain would run.
  const strokes = Math.round(6 + w * 5)
  for (let i = 0; i < strokes; i++) {
    const t = 0.44 + (0.53 * (i + r() * 0.5)) / strokes, a = on(top, t), long = (y - a[1]) * (0.42 + (t - 0.44) * 0.7 + r() * 0.3)
    d += flick([a[0], a[1] + 0.01], [a[0] + (t - 0.4) * w * 0.3, a[1] + Math.min(y - a[1], long)], 1.6, 0.12)
  }
  for (let i = 0; i < 2; i++) { const a = on(top, 0.14 + r() * 0.22); d += flick(a, [a[0] - w * 0.02, a[1] + (y - a[1]) * (0.3 + r() * 0.25)], 0.9, -0.12) }
  return stand(x, y, w, h, shape(top, d, ink))
}
// Hills over an area.
export const hills = (area, { size = 1.2, height = 0.36, gap = size * 0.95, seed = 1, ink } = {}) => strewn(scatter(rounded(area), gap, { squash: 0.55, seed }).map(([x, y]) => {
  const w = size * (0.75 + hash(Math.round(x * 40), Math.round(y * 40), seed) * 0.5)
  return hill(x, y, w, w * height, { seed: seedAt(x, y, seed), ink })
}))

// ---- Edges and levels -----------------------------------------------------
// A scarp along a line: the ground falls away to the right of it, or to the
// left if side is -1. For cliffs, dales and the sides of a gorge.
export function scarp(line, { side = 1, drop = 0.4, seed = 1, ink = INK } = {}) {
  const way = course(smooth(line)), edge = way.every(0.12)
  let d = quill(edge, (t) => 1 + 1.4 * noise(t * way.length * 0.9, seed, 3))
  for (const [i, [x, y, turn]] of way.every(0.095).entries()) {
    const long = drop * (0.45 + 0.75 * noise(i * 0.24, seed, 5)) * (i % 2 ? 0.62 : 1), lean = turn + side * (Math.PI / 2 - 0.12 + (hash(i, seed, 7) - 0.5) * 0.3)
    d += flick([x, y], [x + Math.cos(lean) * long, y + Math.sin(lean) * long], 1.3)
  }
  return part({ ground: `<path d="${d}" fill="${ink}"/>`, clear: [{ line: edge, r: drop * 0.6 }] })
}

// Ground seen from above rises from the same spines a range is drawn on. A
// point of one may carry a height after its x and y, as part of the whole.
//
// The spines of a lone mountain: ridges that run down from its summit on every
// side, for `range`, `contours` or `hachures` to draw.
export function spurs(x, y, r = 2, { count = 6, seed = seedAt(x, y) } = {}) {
  const luck = rng(seed), start = luck() * Math.PI * 2
  return Array.from({ length: count }, (_, i) => {
    let a = start + ((i + (luck() - 0.5) * 0.5) / count) * Math.PI * 2, px = x, py = y
    const long = r * (0.75 + luck() * 0.45), line = [[x, y, 1]]
    for (let k = 1; k <= 4; k++) { px += (Math.cos(a) * long) / 4; py += (Math.sin(a) * long) / 4; line.push([px, py, 1 - 0.19 * k - (k === 4 ? 0.06 : 0) + (luck() - 0.5) * 0.1]); a += (luck() - 0.5) * 0.95 }
    return line
  })
}
function raised(spines, { height, breadth, seed }, step) {
  const ridges = listed(spines).map((spine) => smooth(spine, { step: 0.3 })), half = breadth / 2, [left, top, right, bottom] = bounds(ridges.flat())
  return field([left - breadth, top - breadth, right + breadth, bottom + breadth], step, (x, y) => {
    let most = 0
    for (const ridge of ridges) {
      let near = Infinity, px, py, high
      for (let i = 0; i < ridge.length - 1; i++) {
        const [ax, ay, ah = 1] = ridge[i], [bx, by, bh = 1] = ridge[i + 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
        const off = Math.hypot(x - ax - dx * t, y - ay - dy * t)
        if (off < near) { near = off; px = ax + dx * t; py = ay + dy * t; high = ah + (bh - ah) * t }
      }
      // Lesser spurs, and the combes between them, run straight down from the
      // ridge, so all of one is read off the same place: a little out from the
      // ridge, the way it falls.
      const ux = near ? (x - px) / near : 0, uy = near ? (y - py) / near : 0
      const spur = noise((px + ux * 1.1) * 0.95, (py + uy * 1.1) * 0.95, seed) * 0.68 + noise((px + ux * 0.9) * 2.3, (py + uy * 0.9) * 2.3, seed + 1) * 0.32
      most = Math.max(most, high * (0.82 + 0.36 * noise(px * 0.7, py * 0.7, seed + 2)) * Math.exp(-1.7 * (near / (half * (0.35 + 1.15 * spur))) ** 1.25))
    }
    return height * (most + (noise(x * 1.7, y * 1.7, seed + 3) - 0.5) * 0.09 * Math.min(1, most + 0.1))
  })
}
// The lines along one level, without the corners of the lattice they were found on.
const levels = (land, level) => isolines(land, level).flatMap((line) => {
  const way = course(line)
  if (way.length < 0.7) return []
  const closed = Math.hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < 0.01, eased = way.every(0.26).map(([x, y]) => [x, y])
  if (!closed || eased.length < 5) return [course(smooth(eased))]
  const round = smooth(eased.slice(0, -1), { closed: true })
  return [course([...round, round[0]])]
})
// Where the ground begins to rise, for whatever grows there to keep off.
const skirts = (land, level) => levels(land, level).filter(({ points }) => points.length > 8).map(({ points }) => ({ area: points }))

// High ground by its contours. The line is heavier on the side away from the light.
export function contours(spines, { height = 6, breadth = 5, step = 1, seed = 1, ink = INK } = {}) {
  const land = raised(spines, { height, breadth, seed }, 0.12)
  let d = ''
  for (let level = step; level < height * 1.3; level += step) for (const { points } of levels(land, level)) {
    const n = points.length
    d += quill(points, (t) => {
      const i = Math.round(t * (n - 1)), [ax, ay] = points[Math.max(0, i - 2)], [bx, by] = points[Math.min(n - 1, i + 2)]
      // Higher ground is on the right of the line, so its left faces downhill.
      return 0.75 + (Math.max(0, by - ay - (bx - ax)) / (Math.hypot(bx - ax, by - ay) || 1)) * 1.25
    })
  }
  return part({ ground: `<path d="${d}" fill="${ink}"/>` })
}

// High ground by hachures: strokes the way water would run off it, close and
// heavy on the side away from the light and fine on the other, with its ridges
// left as edges between the two. steps is how many rows of strokes lie between
// the foot and the summit.
export function hachures(spines, { breadth = 2.4, steps = 6, gap = 0.08, seed = 1, ink = INK } = {}) {
  const land = raised(spines, { height: steps, breadth, seed }, 0.08), r = rng(seed * 31 + 7)
  let d = ''
  for (let level = 0.8; level < steps * 1.25; level++) for (const way of levels(land, level)) for (const [sx, sy] of way.every(gap)) {
    // Down from here to the next row, or for as long as the slope is steep.
    let x = sx, y = sy
    const run = [[x, y]], reach = 0.2 + r() * 0.2
    for (let far = 0; far < reach; far += 0.05) {
      const dx = reading(land, x - 0.06, y) - reading(land, x + 0.06, y), dy = reading(land, x, y - 0.06) - reading(land, x, y + 0.06), steep = Math.hypot(dx, dy)
      if (steep < 0.06) break
      x += (dx / steep) * 0.05; y += (dy / steep) * 0.05; run.push([x, y])
      if (level - reading(land, x, y) > 0.8) break
    }
    const long = Math.hypot(x - sx, y - sy), dark = ((x - sx) * 0.78 + (y - sy) * 0.62) / (long || 1)
    // On the light side only every second or third of them, and thin.
    if (long < 0.05 || (dark < 0.15 && r() < 0.5 - dark * 0.35)) continue
    const weight = Math.max(0, dark - 0.1)
    d += quill(run.length > 2 ? [run[0], run[run.length >> 1], run.at(-1)] : run, [0.85 + weight * 2.3, 0.75 + weight * 1.6, 0.4])
  }
  // The ridges themselves, broken here and there.
  for (const spine of listed(spines)) {
    const ridge = ragged(smooth(spine, { step: 0.5 }).map(([x, y]) => [x, y]), { rough: 0.5, step: 0.12, seed })
    d += quill(ridge, (t) => Math.max(0.3, (1.9 - t * 0.9) * Math.min(1, noise(t * ridge.length * 0.12, seed, 9) * 2.6 - 0.35)))
  }
  return part({ ground: `<path d="${d}" fill="${ink}"/>`, clear: skirts(land, 0.7) })
}

// Lines and areas for maps of lands, as lists of [x, y] points in cells. An
// area is the outline of a piece of ground, closed without repeating its first
// point.
//
// Whatever is left to chance here depends on where a point lies and not on
// what was drawn before it. A new wood leaves the old ones as they were, and
// two lands whose outlines share points share the shore or border between them.
import { hash, noise } from './random.mjs'

export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

// ---- Lines ----------------------------------------------------------------
// A smooth line through points, as points about `step` apart. What a point
// carries after its x and y is smoothed with them. (A centripetal Catmull-Rom
// spline, which does not loop where points crowd together.)
export function smooth(points, { closed = false, step = 0.15 } = {}) {
  const n = points.length, out = []
  if (n < 2) return points
  const beyond = (a, b) => a.map((v, k) => 2 * v - b[k])
  const at = (i) => (closed ? points[(i + n) % n] : i < 0 ? beyond(points[0], points[1]) : i >= n ? beyond(points[n - 1], points[n - 2]) : points[i])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2)
    const gap = (p, q) => Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])) || 1e-6
    const before = gap(a, b), here = gap(b, c), after = gap(c, d)
    const leave = b.map((_, k) => c[k] - b[k] + here * ((b[k] - a[k]) / before - (c[k] - a[k]) / (before + here)))
    const arrive = b.map((_, k) => c[k] - b[k] + here * ((d[k] - c[k]) / after - (d[k] - b[k]) / (here + after)))
    const count = Math.max(1, Math.ceil((here * here) / step))
    for (let j = 0; j < count; j++) {
      const t = j / count
      out.push(b.map((_, k) => ((2 * (b[k] - c[k]) + leave[k] + arrive[k]) * t - 3 * (b[k] - c[k]) - 2 * leave[k] - arrive[k]) * t * t + leave[k] * t + b[k]))
    }
  }
  if (!closed) out.push(points[n - 1])
  return out
}

// The same for a line that may be a ring, as one is that ends where it began: that has
// no corner there.
export function flowing(points, { step } = {}) {
  const [a, b] = [points[0], points.at(-1)]
  if (points.length < 4 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.01) return smooth(points, { step })
  const round = smooth(points.slice(0, -1), { closed: true, step })
  return [...round, round[0]]
}

// A line worn ragged, as a coast is: broken in the middle, and each half in
// its middle, until the pieces are `step` long. rough is how far a break
// strays, for the length of the piece. Some stretches come out rougher than
// others, and a line comes out the same drawn from either end. ease rounds the
// breaks off, as a river's bends are, into points about that far apart.
export function ragged(points, { closed = false, rough = 0.3, step = 0.12, ease, seed = 1 } = {}) {
  const out = []
  const wear = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1]
    if (Math.hypot(dx, dy) <= step) { out.push(a); return }
    const [mx, my] = mix(a, b, 0.5), way = dx > 0 || (dx === 0 && dy > 0) ? 1 : -1
    // Much past 0.4 of the piece, a line turns back on itself more than it goes on.
    const stray = way * Math.max(-0.42, Math.min(0.42, (hash(Math.round(mx * 256), Math.round(my * 256), seed) - 0.5) * rough * (0.25 + 1.5 * noise(mx / 4, my / 4, seed + 7))))
    const middle = [mx - dy * stray, my + dx * stray]
    wear(a, middle); wear(middle, b)
  }
  const ends = closed ? [...points, points[0]] : points
  for (let i = 0; i < ends.length - 1; i++) wear(ends[i], ends[i + 1])
  if (!closed) out.push(points.at(-1))
  const looped = !closed && knots(points).length, clean = (line) => (looped ? line : unknotted(line, closed))
  return ease ? clean(smooth(blunted(clean(out), closed), { closed, step: ease })) : clean(out)
}
// A line broken as rock breaks, about once in a cell and again between. One that ends
// where it began is a ring, and stays one.
export function craggy(points, { rough = 0.5, step = 0.15, seed = 1 } = {}) {
  const way = course(points).every(0.9).map(([x, y]) => [x, y]), [a, b] = [points[0], points.at(-1)]
  if (way.length < 5 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.01) return ragged(way, { rough, step, seed })
  const ring = ragged(way.slice(0, -1), { closed: true, rough, step, seed })
  return [...ring, ring[0]]
}
// A line without the breaks at which it turns back on itself, the sharpest of
// them first. Rounded off, they would be thorns on it.
function blunted(line, closed) {
  const left = [...line], end = closed ? 0 : 1
  for (;;) {
    let sharpest = -0.2, at = -1
    for (let i = end; i < left.length - end; i++) {
      const [ax, ay] = left.at(i - 1), [bx, by] = left[i], [cx, cy] = left[(i + 1) % left.length]
      const onward = ((bx - ax) * (cx - bx) + (by - ay) * (cy - by)) / (Math.hypot(bx - ax, by - ay) * Math.hypot(cx - bx, cy - by) || 1)
      if (onward < sharpest) [sharpest, at] = [onward, i]
    }
    if (at < 0) return left
    left.splice(at, 1)
  }
}
// Where a line crosses itself: how many points along it is, the first time and
// the second.
function knots(line, closed) {
  const found = [], n = line.length, apart = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay)
  const long = line.reduce((most, p, i) => Math.max(most, apart(p, line[(closed ? i + 1 : Math.min(i + 1, n - 1)) % n])), 0)
  for (let i = 0; i < n - 2; i++) for (let j = i + 2; j < (closed && i ? n : n - 1); j++) {
    // From so many strokes away, the line takes that many to come back.
    const off = apart(line[i], line[j]) / long
    if (off > 2) { j += Math.ceil(off) - 3; continue }
    const met = cut(line[i], line[i + 1], line[j], line[(j + 1) % n])
    if (met) found.push([i + met[0], j + met[1]])
  }
  return found
}
// A line without its knots, where it was worn until it crossed itself. Each is
// cut off at the crossing, the smallest first, so that it does not matter which
// end the line was drawn from. An outline keeps the larger part.
function unknotted(line, closed) {
  const n = line.length, cuts = [], lost = (s) => cuts.some(([a, b]) => (s > a && s < b) || (s + n > a && s + n < b))
  const loops = knots(line, closed).map(([a, b]) => (closed && b - a > n / 2 ? [b, a + n] : [a, b])).sort((a, b) => a[1] - a[0] - b[1] + b[0])
  for (const [a, b] of loops) if (!lost(a) && !lost(b % n)) cuts.push([a, b])
  if (!cuts.length) return line
  const at = (s) => mix(line[Math.floor(s)], line[Math.ceil(s) % n], s % 1)
  return [...line.map((p, i) => [i, p]), ...cuts.map(([a]) => [a, at(a)])].filter(([s]) => !lost(s)).sort((a, b) => a[0] - b[0]).map(([, p]) => p)
}
// How far along each of two strokes they cross, from 0 to 1, if they do.
function cut([ax, ay], [bx, by], [cx, cy], [dx, dy]) {
  const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, cross = rx * sy - ry * sx
  const t = ((cx - ax) * sy - (cy - ay) * sx) / cross, u = ((cx - ax) * ry - (cy - ay) * rx) / cross
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t, u] : null
}

// A line to walk along: its length, the place `at` a distance from its start
// as [x, y, heading], and points `every` so far.
export function course(points) {
  const from = [0]
  for (let i = 1; i < points.length; i++) from.push(from[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const length = from.at(-1)
  const at = (distance) => {
    let low = 0, high = points.length - 2
    while (low < high) { const middle = (low + high + 1) >> 1; if (from[middle] <= distance) low = middle; else high = middle - 1 }
    const a = points[low], b = points[low + 1] ?? a, run = from[low + 1] - from[low] || 1
    return [...mix(a, b, (distance - from[low]) / run), Math.atan2(b[1] - a[1], b[0] - a[0])]
  }
  const every = (step) => { const n = Math.max(1, Math.round(length / step)); return Array.from({ length: n + 1 }, (_, i) => at((length * i) / n)) }
  return { points, length, at, every }
}

// A line that runs beside another, so far to the right of its way, or to the left
// if that is less than 0. It bends as the other does, in points `step` apart, and
// cuts the corner where there is no room for one on the inside of a bend.
export function beside(points, off, step = 0.25) {
  const line = course(points).every(step).map(([x, y], i, all) => { const [ax, ay] = all[Math.max(0, i - 1)], [bx, by] = all[Math.min(all.length - 1, i + 1)], long = Math.hypot(bx - ax, by - ay) || 1; return [x - ((by - ay) / long) * off, y + ((bx - ax) / long) * off] })
  return line.filter((p, i) => !i || i === line.length - 1 || nearest(points, p)[2] > Math.abs(off) * 0.8)
}

// The nearest place to [x, y] on a line: [x, y, how far off it is].
export function nearest(points, [x, y]) {
  let best = [...points[0], Infinity]
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i], dx = points[i + 1][0] - ax, dy = points[i + 1][1] - ay
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    const px = ax + dx * t, py = ay + dy * t, off = Math.hypot(x - px, y - py)
    if (off < best[2]) best = [px, py, off]
  }
  return best
}

// Where one line crosses another, each as [x, y, heading of the first, in
// degrees], which is how a bridge stands. `meeting` is the first such place, or
// null if they never cross, and `crossing` will not have that.
export function meetings(a, b) {
  const found = []
  for (let i = 0; i < a.length - 1; i++) for (let j = 0; j < b.length - 1; j++) {
    const met = cut(a[i], a[i + 1], b[j], b[j + 1])
    if (met) found.push([...mix(a[i], a[i + 1], met[0]), (Math.atan2(a[i + 1][1] - a[i][1], a[i + 1][0] - a[i][0]) * 180) / Math.PI])
  }
  return found
}
export const meeting = (a, b) => meetings(a, b)[0] ?? null
export function crossing(a, b) {
  const place = meeting(a, b)
  if (!place) throw new Error(`these lines do not cross: one from ${ends(a)} and one from ${ends(b)}`)
  return place
}
const ends = (line) => [line[0], line.at(-1)].map(([x, y]) => `[${x.toFixed(1)}, ${y.toFixed(1)}]`).join(' to ')

// ---- Areas ----------------------------------------------------------------
export function inside(area, x, y) {
  let within = false
  for (let i = 0, j = area.length - 1; i < area.length; j = i++) {
    const [ax, ay] = area[i], [bx, by] = area[j]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) within = !within
  }
  return within
}
// The box round some points: [left, top, right, bottom].
export function bounds(points) {
  const box = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of points) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y) }
  return box
}

// An outline of a few corners with the corners rounded off, as woods and hills
// lie. One of many points is taken to be drawn as it is wanted.
export const rounded = (area) => (area.length < 16 ? smooth(area, { closed: true, step: 0.4 }) : area)

// Places scattered over an area, about `gap` apart and neither in rows nor in
// clumps. squash brings the rows closer, for things that stand up and overlap.
// The places are the same whatever outline they are cut to, so that an area
// can be redrawn without disturbing what is left in it.
export function scatter(area, gap, { squash = 1, seed = 1, stray = 0.6 } = {}) {
  const [left, top, right, bottom] = bounds(area), row = gap * 0.87 * squash, out = []
  for (let j = Math.floor(top / row) - 1; j * row <= bottom + row; j++) {
    for (let i = Math.floor(left / gap) - 1; i * gap <= right + gap; i++) {
      const x = (i + (j & 1) * 0.5 + (hash(i, j, seed) - 0.5) * stray) * gap, y = (j + (hash(i, j, seed + 1) - 0.5) * stray) * row
      if (inside(area, x, y)) out.push([x, y])
    }
  }
  return out
}

// ---- Fields ---------------------------------------------------------------
// A value at every point of a lattice of `step`: { x, y, step, across, down,
// values }, with x, y its first corner. value(x, y) gives it.
export function field([left, top, right, bottom], step, value) {
  const across = Math.ceil((right - left) / step) + 1, down = Math.ceil((bottom - top) / step) + 1
  const values = new Float32Array(across * down)
  if (value) for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) values[j * across + i] = value(left + i * step, top + j * step)
  return { x: left, y: top, step, across, down, values }
}

// What a field comes to at any point, between those of its lattice.
export function reading({ x, y, step, across, down, values }, px, py) {
  const u = Math.max(0, Math.min(across - 1.001, (px - x) / step)), v = Math.max(0, Math.min(down - 1.001, (py - y) / step)), i = Math.floor(u), j = Math.floor(v), at = j * across + i
  return (values[at] * (1 - u + i) + values[at + 1] * (u - i)) * (1 - v + j) + (values[at + across] * (1 - u + i) + values[at + across + 1] * (u - i)) * (v - j)
}

// Soundings: how far each point is from the nearest of some shores, as far out
// as `reach`. Each shore is an area. Points inside any of them come out less
// than 0, so that lines drawn at a depth keep to the water, and run into one
// another where two shores are close.
export function soundings(shores, reach, step = 0.1) {
  const [left, top, right, bottom] = bounds(shores.flat())
  const depth = field([left - reach - step * 2, top - reach - step * 2, right + reach + step * 2, bottom + reach + step * 2], step)
  const { x, y, across, down, values } = depth, dry = new Uint8Array(values.length)
  values.fill(reach * 2)
  for (const shore of shores) {
    for (let k = 0; k < shore.length; k++) {
      const [ax, ay] = shore[k], [bx, by] = shore[(k + 1) % shore.length], dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy || 1
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - x) / step)), i1 = Math.min(across - 1, Math.ceil((Math.max(ax, bx) + reach - x) / step))
      const j0 = Math.max(0, Math.floor((Math.min(ay, by) - reach - y) / step)), j1 = Math.min(down - 1, Math.ceil((Math.max(ay, by) + reach - y) / step))
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = x + i * step - ax, py = y + j * step - ay, t = Math.max(0, Math.min(1, (px * dx + py * dy) / long))
        const off = Math.hypot(px - dx * t, py - dy * t), at = j * across + i
        if (off < values[at]) values[at] = off
      }
    }
    // Along each row of the lattice, land begins and ends where the shore crosses it.
    for (let j = 0; j < down; j++) {
      const row = y + j * step, cuts = []
      for (let k = 0, l = shore.length - 1; k < shore.length; l = k++) {
        const [ax, ay] = shore[k], [bx, by] = shore[l]
        if (ay > row !== by > row) cuts.push(((bx - ax) * (row - ay)) / (by - ay) + ax)
      }
      cuts.sort((a, b) => a - b)
      for (let k = 0; k < cuts.length - 1; k += 2) for (let i = Math.max(0, Math.ceil((cuts[k] - x) / step)); i <= Math.min(across - 1, Math.floor((cuts[k + 1] - x) / step)); i++) dry[j * across + i] = 1
    }
  }
  for (let i = 0; i < values.length; i++) if (dry[i]) values[i] = -values[i]
  return depth
}

// The lines along which a field has a value, each a list of points that ends
// where it began if it closes. Higher ground is on their right.
export function isolines({ x, y, step, across, down, values }, level) {
  const next = new Map()
  // The four sides of a square of the lattice, each known by its first corner
  // and which way it runs, and which corners are above the level.
  const flat = (i, j) => 2 * (j * across + i), upright = (i, j) => 2 * (j * across + i) + 1
  for (let j = 0; j < down - 1; j++) for (let i = 0; i < across - 1; i++) {
    const at = j * across + i, a = values[at] > level, b = values[at + 1] > level, c = values[at + across + 1] > level, d = values[at + across] > level
    if (a === b && b === c && c === d) continue
    const north = flat(i, j), east = upright(i + 1, j), south = flat(i, j + 1), west = upright(i, j)
    // Going round the square, the line leaves by a side where the ground falls
    // below the level and came in where it rose above it.
    const falls = [], rises = []
    for (const [from, to, side] of [[a, b, north], [b, c, east], [c, d, south], [d, a, west]]) if (from !== to) (from ? falls : rises).push(side)
    if (falls.length === 2 && a) rises.reverse()
    falls.forEach((side, k) => next.set(side, rises[k]))
  }
  const place = (side) => {
    const at = side >> 1, i = at % across, j = Math.floor(at / across), a = values[at], b = values[side & 1 ? at + across : at + 1], t = (level - a) / (b - a)
    return side & 1 ? [x + i * step, y + (j + t) * step] : [x + (i + t) * step, y + j * step]
  }
  const lines = [], arrived = new Set(next.values())
  const follow = (start) => {
    const line = [place(start)]
    let side = start
    while (next.has(side)) { const to = next.get(side); next.delete(side); side = to; line.push(place(side)) }
    lines.push(line)
  }
  for (const side of [...next.keys()]) if (!arrived.has(side)) follow(side)
  for (const side of [...next.keys()]) if (next.has(side)) follow(side)
  return lines
}

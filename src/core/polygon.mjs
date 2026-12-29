// Ground cut up and fitted together: the blocks of a town and the lots in
// them, the rooms in a hull, and whatever must not stand in the way of
// something else.
//
// An area is an outline of [x, y] points, closed without repeating the first.
// It runs clockwise if its ground lies on the right of it, as seen on a sheet
// where y goes down.
import { mix, inside, bounds, nearest, field, isolines, soundings } from './geometry.mjs'

const next = (area, i) => area[(i + 1) % area.length]
const cross = ([ax, ay], [bx, by], [cx, cy]) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)

// ---- One area -------------------------------------------------------------
// Twice what an area covers: more than 0 if it runs clockwise, and less if not.
export const turning = (area) => area.reduce((sum, [x, y], i) => { const [u, v] = next(area, i); return sum + x * v - u * y }, 0)
// How much ground it covers, in square cells.
export const extent = (area) => Math.abs(turning(area)) / 2
export const clockwise = (area) => (turning(area) < 0 ? [...area].reverse() : area)
// The middle of its ground, where it would balance.
export function centre(area) {
  const all = turning(area) * 3
  if (Math.abs(all) < 1e-9) return [0, 1].map((k) => area.reduce((sum, p) => sum + p[k], 0) / area.length)
  let x = 0, y = 0
  area.forEach(([ax, ay], i) => { const [bx, by] = next(area, i), w = ax * by - bx * ay; x += (ax + bx) * w; y += (ay + by) * w })
  return [x / all, y / all]
}
export const convex = (area) => { const way = Math.sign(turning(area)); return area.every((p, i) => cross(p, next(area, i), next(area, i + 1)) * way > -1e-9) }

// Points drawn about a middle of their own, set down at x, y and turned
// clockwise in degrees.
export const laid = (points, x, y, turn = 0) => { const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180); return points.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]) }
// A box, w across and h down about its middle, turned clockwise in degrees. Its
// first corner is the top left, before it is turned.
export function box(x, y, w, h, turn = 0) {
  const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180)
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c])
}
// A round one, of so many sides.
export const round = (x, y, rx, ry = rx, sides = 20) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] })

// The outline that a string would take, pulled tight round some points.
export function hull(points) {
  const list = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (from) => {
    const out = []
    for (const p of from) { while (out.length > 1 && cross(out.at(-2), out.at(-1), p) <= 0) out.pop(); out.push(p) }
    return out.slice(0, -1)
  }
  return [...half(list), ...half(list.reverse())]
}

// How far it is from a place, going the way `heading` says in radians, to where
// an outline is crossed, and the edge it is crossed at: [distance, i]. It is
// Infinity if it never is. Crossings nearer than `past` are not counted, so
// that a place on the outline can look across to the other side.
export function reach(area, [x, y], heading, past = 1e-6) {
  const dx = Math.cos(heading), dy = Math.sin(heading)
  let best = [Infinity, -1]
  area.forEach(([ax, ay], i) => {
    const [bx, by] = next(area, i), ex = bx - ax, ey = by - ay, slant = dx * ey - dy * ex
    if (Math.abs(slant) < 1e-12) return
    const t = ((ax - x) * ey - (ay - y) * ex) / slant, u = ((ax - x) * dy - (ay - y) * dx) / slant
    if (t > past && t < best[0] && u >= -1e-9 && u <= 1 + 1e-9) best = [t, i]
  })
  return best
}

// The strokes that hatch an area the way `heading` says, `gap` apart, as pairs of
// points. The strokes of two areas that touch line up.
export function strokes(area, heading, gap) {
  const c = Math.cos(heading), s = Math.sin(heading), across = area.map(([x, y]) => y * c - x * s), out = []
  for (let k = Math.ceil(Math.min(...across) / gap); k * gap < Math.max(...across); k++) {
    const cuts = []
    area.forEach((p, i) => { const a = across[i] - k * gap, b = across[(i + 1) % area.length] - k * gap; if (a < 0 !== b < 0) cuts.push(mix(p, next(area, i), a / (a - b))) })
    cuts.sort((a, b) => (a[0] - b[0]) * c + (a[1] - b[1]) * s)
    for (let i = 0; i + 1 < cuts.length; i += 2) out.push([cuts[i], cuts[i + 1]])
  }
  return out
}
// How an area lies: [the heading of its longer way, how long it is that way, how
// wide across it], by the smallest box that goes round it.
export function lie(area) {
  let best = [0, 0, 0], least = Infinity
  area.forEach(([x, y], i) => {
    const [u, v] = next(area, i), h = Math.atan2(v - y, u - x), c = Math.cos(h), s = Math.sin(h), us = area.map(([x, y]) => x * c + y * s), vs = area.map(([x, y]) => y * c - x * s)
    const long = Math.max(...us) - Math.min(...us), wide = Math.max(...vs) - Math.min(...vs)
    if (long * wide < least - 1e-9) { least = long * wide; best = long >= wide ? [h, long, wide] : [h + Math.PI / 2, wide, long] }
  })
  return best
}

// ---- Two areas ------------------------------------------------------------
// The ground that two convex areas share, as an area of its own.
export function common(a, b) {
  let left = clockwise(a)
  const edges = clockwise(b)
  for (let i = 0; i < edges.length && left.length; i++) {
    const p = edges[i], q = next(edges, i), out = []
    left.forEach((from, j) => {
      const to = next(left, j), here = cross(p, q, from), there = cross(p, q, to)
      if (here >= 0) out.push(from)
      if (here > 0 !== there > 0 && here !== there) out.push(mix(from, to, here / (here - there)))
    })
    left = out
  }
  return left.length > 2 ? left : []
}
// An area as convex pieces, by cutting off one corner after another.
export function pieces(area) {
  if (area.length < 4 || convex(area)) return [area]
  const left = [...clockwise(area)], out = []
  for (let guard = left.length * left.length; left.length > 3 && guard; guard--) {
    const i = left.findIndex((p, i) => {
      const before = left.at(i - 1), after = next(left, i)
      return cross(before, p, after) > 1e-12 && !left.some((q) => q !== before && q !== p && q !== after && inside([before, p, after], ...q))
    })
    // What cannot be cut any more is a sliver, or crosses itself: its flattest corner goes.
    if (i < 0) { const flat = left.map((p, k) => Math.abs(cross(left.at(k - 1), p, next(left, k)))); left.splice(flat.indexOf(Math.min(...flat)), 1); continue }
    out.push([left.at(i - 1), left[i], next(left, i)])
    left.splice(i, 1)
  }
  return [...out, left]
}
const apartAtAll = (a, b) => { const [l, t, r, u] = bounds(a), [m, n, s, v] = bounds(b); return l > s || m > r || t > v || n > u }
// How much ground two areas share, in square cells.
export function overlap(a, b) {
  if (apartAtAll(a, b)) return 0
  let sum = 0
  for (const p of pieces(a)) for (const q of pieces(b)) if (!apartAtAll(p, q)) sum += extent(common(p, q))
  return sum
}
const crossed = (a, b, c, d) => cross(a, b, c) > 0 !== cross(a, b, d) > 0 && cross(c, d, a) > 0 !== cross(c, d, b) > 0
// Whether the outlines of two areas cross, or one lies in the other.
export function meets(a, b) {
  if (apartAtAll(a, b)) return false
  return inside(a, ...b[0]) || inside(b, ...a[0]) || a.some((p, i) => b.some((q, j) => crossed(p, next(a, i), q, next(b, j))))
}
// Whether an area holds all of another.
export const holds = (outer, inner) => inner.every((p) => inside(outer, ...p)) && !outer.some((p, i) => inner.some((q, j) => crossed(p, next(outer, i), q, next(inner, j))))
// How far a place is from the outline of an area.
export function offEdge(area, [x, y]) {
  let best = Infinity
  area.forEach(([ax, ay], i) => {
    const [bx, by] = next(area, i), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t))
  })
  return best
}
// The least way between two areas, 0 if they meet.
export const between = (a, b) => (meets(a, b) ? 0 : Math.min(...a.map((p) => offEdge(b, p)), ...b.map((p) => offEdge(a, p))))
// Whether a line, so wide to each side, keeps clear of some areas.
export const misses = (line, wide, areas) => !areas.some((area) =>
  line.some((p) => inside(area, ...p) || offEdge(area, p) < wide) ||
  area.some((p, i) => nearest(line, p)[2] < wide ||
    line.some((q, j) => j > 0 && crossed(line[j - 1], q, p, next(area, i)))))
// The ground that a thing takes up, as a list of areas: an area itself, a box
// { x, y, w, h } by its corner, a circle { x, y, r }, a way { line, width } or some
// { lines, width }, or anything with an `outline` or an `area` of its own. A way with a `side` lies all to the
// right of its line, or to the left with side -1, as the face of a ledge does.
export function groundOf(one) {
  if (Array.isArray(one)) return [one]
  if (one.outline ?? one.area) return [one.outline ?? one.area]
  if (one.lines && one.width) return one.lines.flatMap((line) => groundOf({ line, width: one.width }))
  if (one.line) {
    const wide = one.width ?? one.r * 2, [near, far] = one.side ? [0, one.side * wide] : [-wide / 2, wide / 2]
    return one.line.slice(1).map((b, i) => { const a = one.line[i], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = -(b[1] - a[1]) / long, v = (b[0] - a[0]) / long; return [[a[0] + u * near, a[1] + v * near], [b[0] + u * near, b[1] + v * near], [b[0] + u * far, b[1] + v * far], [a[0] + u * far, a[1] + v * far]] })
  }
  return one.r ? [round(one.x, one.y, one.r)] : [box(one.x + one.w / 2, one.y + one.h / 2, one.w, one.h)]
}

// An area in two, cut from one place on its outline to another along a line. The
// first is on the right of the line.
export function severed(area, line) {
  const on = (p) => area.reduce((best, a, i) => { const off = offEdge([a, next(area, i)], p); return off < best[0] ? [off, i] : best }, [Infinity, 0])[1]
  const from = on(line[0]), to = on(line.at(-1)), n = area.length, walk = (a, b) => { const out = []; for (let i = (a + 1) % n, k = (b - a + n) % n; k > 0; k--, i = (i + 1) % n) out.push(area[i]); return out }
  return [[...line, ...walk(to, from)], [...[...line].reverse(), ...walk(from, to)]]
}
// The runs of a line that lie in an area.
export function within(area, line) {
  const out = []
  let run = []
  const end = () => { if (run.length > 1) out.push(run); run = [] }
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], ts = [0, 1]
    area.forEach((p, j) => { const q = next(area, j); if (crossed(a, b, p, q)) { const u = cross(p, q, a), v = cross(p, q, b); ts.push(u / (u - v)) } })
    ts.sort((s, t) => s - t)
    for (let k = 0; k + 1 < ts.length; k++) {
      if (ts[k + 1] - ts[k] < 1e-9) continue
      if (!inside(area, ...mix(a, b, (ts[k] + ts[k + 1]) / 2))) { end(); continue }
      if (!run.length) run.push(mix(a, b, ts[k]))
      run.push(mix(a, b, ts[k + 1]))
    }
  }
  end()
  return out
}

// ---- Outlines -------------------------------------------------------------
// A line without the points that lie closer than `by` to the way past them.
export function plain(points, by = 0.03, closed = false) {
  if (closed) {
    // It is held at two corners far apart, and each side is done as a line.
    const far = points.reduce((best, p, i) => (Math.hypot(p[0] - points[0][0], p[1] - points[0][1]) > Math.hypot(points[best][0] - points[0][0], points[best][1] - points[0][1]) ? i : best), 0)
    return [...plain(points.slice(0, far + 1), by).slice(0, -1), ...plain([...points.slice(far), points[0]], by).slice(0, -1)]
  }
  if (points.length < 3) return points
  const [a, b] = [points[0], points.at(-1)], long = Math.hypot(b[0] - a[0], b[1] - a[1])
  let most = 0, at = 0
  for (let i = 1; i < points.length - 1; i++) {
    const off = long < 1e-9 ? Math.hypot(points[i][0] - a[0], points[i][1] - a[1]) : Math.abs(cross(a, b, points[i])) / long
    if (off > most) { most = off; at = i }
  }
  return most <= by ? [a, b] : [...plain(points.slice(0, at + 1), by).slice(0, -1), ...plain(points.slice(at), by)]
}
// Where the lines through two pairs of points meet, or null if they run side
// by side.
function joint([a, b], [c, d]) {
  const ex = b[0] - a[0], ey = b[1] - a[1], gx = d[0] - c[0], gy = d[1] - c[1], slant = ex * gy - ey * gx
  if (Math.abs(slant) < 1e-9) return null
  const t = ((c[0] - a[0]) * gy - (c[1] - a[1]) * gx) / slant
  return [a[0] + ex * t, a[1] + ey * t]
}
// An outline whose blunt corners, with a side across them shorter than `least`,
// are carried on to a point, if that `fits`.
function cornered(area, least = 0.16, fits = () => true) {
  let left = area
  for (let i = 0; i < left.length && left.length > 4; i++) {
    const a = left.at(i - 1), b = left[i], c = next(left, i), d = next(left, i + 1)
    if (Math.hypot(c[0] - b[0], c[1] - b[1]) >= least) continue
    const met = joint([a, b], [d, c]), middle = mix(b, c, 0.5), to = met && Math.hypot(met[0] - middle[0], met[1] - middle[1]) < least * 1.5 && fits(met) ? met : middle
    left = i + 1 < left.length ? [...left.slice(0, i), to, ...left.slice(i + 2)] : [to, ...left.slice(1, i)]
    i--
  }
  return left
}

// A counterclockwise contour surrounds a hole. Open it with a horizontal cut
// so each result can still be used as a single outline. Cut between vertex
// heights so every crossing has exactly one edge coming in and one going out.
function openHoles(rings) {
  const holes = new Set(rings.filter((ring) => turning(ring) < 0))
  if (!holes.size) return rings
  const follow = new Map(), holeAt = new Map()
  for (const ring of rings) ring.forEach((p, i) => {
    follow.set(p, next(ring, i))
    if (holes.has(ring)) holeAt.set(p, ring)
  })
  for (const hole of holes) {
    const [, top, , bottom] = bounds(hole), middle = (top + bottom) / 2
    let above = top, below = bottom
    for (const [, y] of follow.keys()) {
      if (y <= middle) above = Math.max(above, y)
      else below = Math.min(below, y)
    }
    const y = (above + below) / 2, across = []
    for (const [a, b] of follow) {
      if ((a[1] > y) === (b[1] > y)) continue
      const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])
      across.push({ a, b, at: [x, y], hole: holeAt.get(a) })
    }
    // Each pair spans solid ground. Walk it once in each direction with
    // separate vertices, leaving unrelated outlines intact.
    across.sort((a, b) => a.at[0] - b.at[0])
    for (let i = 0; i < across.length; i += 2) {
      const left = across[i], right = across[i + 1]
      if (!holes.has(left.hole) && !holes.has(right.hole)) continue
      for (const [from, to] of [[left, right], [right, left]]) {
        const a = [...from.at], b = [...to.at]
        follow.set(from.a, a).set(a, b).set(b, to.b)
      }
    }
    // One cut can open several holes.
    for (const crossing of across) holes.delete(crossing.hole)
  }
  const pieces = []
  for (const start of follow.keys()) {
    const piece = []
    let point = start
    do {
      piece.push(point)
      point = follow.get(point)
      follow.delete(piece.at(-1))
    } while (point !== start)
    pieces.push(piece)
  }
  return pieces
}

// What is left of an area once ways have been cut through it, each { line,
// width }, and other ground taken out of it, each an area or { area, margin }:
// a list of areas. Ways may cross, end anywhere or run off the edge. step is how
// finely the ground is looked over. A piece smaller than `least` is not kept.
export function parted(area, ways = [], taken = [], { step = 0.1, least = 0.3 } = {}) {
  const [left, top, right, bottom] = bounds(area), lattice = field([left - step * 2, top - step * 2, right + step * 2, bottom + step * 2], step), { x, y, across, down, values } = lattice
  const far = step * 3
  values.fill(far)
  // Every point is as deep in what is left as it is far from the nearest edge.
  const line = (ax, ay, bx, by, wide, sign) => {
    const dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy || 1, out = wide + far
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - out - x) / step)), i1 = Math.min(across - 1, Math.ceil((Math.max(ax, bx) + out - x) / step))
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - out - y) / step)), j1 = Math.min(down - 1, Math.ceil((Math.max(ay, by) + out - y) / step))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = x + i * step - ax, py = y + j * step - ay, t = Math.max(0, Math.min(1, (px * dx + py * dy) / long)), off = Math.hypot(px - dx * t, py - dy * t) - wide
      sign(j * across + i, off)
    }
  }
  const cut = (outline, margin, within) => {
    const off = new Float32Array(values.length).fill(far * 4), dry = new Uint8Array(values.length)
    outline.forEach(([ax, ay], i) => { const [bx, by] = next(outline, i); line(ax, ay, bx, by, margin, (at, d) => { off[at] = Math.min(off[at], d + margin) }) })
    for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) dry[j * across + i] = inside(outline, x + i * step, y + j * step) ? 1 : 0
    for (let at = 0; at < values.length; at++) {
      const near = off[at] < far * 4
      values[at] = Math.min(values[at], within ? (dry[at] ? (near ? off[at] : far) : near ? -off[at] : -far) : dry[at] ? (near ? -off[at] - margin : -far) : near ? off[at] - margin : far)
    }
  }
  cut(area, 0, true)
  for (const one of taken) { const { area: ground = one, margin = 0 } = one; cut(ground, margin, false) }
  for (const { line: points, width } of ways) for (let i = 0; i < points.length - 1; i++) line(...points[i], ...points[i + 1], width / 2, (at, d) => { values[at] = Math.min(values[at], d) })
  const fits = (p) => (inside(area, ...p) || offEdge(area, p) < step / 2) && !taken.some((one) => inside(one.area ?? one, ...p))
  // Looked for at a value no point of the lattice has, so that no line runs through one.
  const rings = isolines(lattice, 1e-5).map((ring) => ring.slice(0, -1)).filter((ring) => ring.length > 3)
  // Preserve the winding of the contours until all cutouts have been opened.
  return openHoles(rings).map((ring) => cornered(plain(ring, step * 0.35, true), step * 1.6, fits))
    .filter((ring) => ring.length > 2 && turning(ring) / 2 >= least)
}
// An area drawn in by so many cells on every side. It may come apart.
export const inset = (area, by, options) => parted(area, [{ line: [...area, area[0]], width: by * 2 }], [], options)
// An outline that runs round an area so many cells outside it, for a moat or a
// wall about a town. Its corners are rounded.
export const around = (area, by, step = Math.min(0.2, by / 3)) => { const ring = isolines(soundings([area], by + step * 3, step), by).map((line) => clockwise(line.slice(0, -1))).reduce((best, line) => (extent(line) > extent(best) ? line : best), []); return plain(ring, step * 0.15, true) }

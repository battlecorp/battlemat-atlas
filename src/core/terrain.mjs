// Ground that rises and falls, as a field of heights for any style to draw: contours and
// hachures in Atlas, ledges and shade in Paint and Ink. Heights are in cells, like all else.
//
//   const land = terrain([0, 0, 22, 15], [{ hill: [6, 5], r: 5, height: 3 }, { valley: road, width: 2, edge: 3 }])
//   reading(land, 6, 5)      how high it is there
//   slopeAt(land, 8, 6)      how steep, and which way is down
//   above(land, 2)           the ground higher than that
//   reliefOf(land)           its ledges and its shade, as a layout for `scene`
//   passOf(area)             a road between two sides of a mountain
//   contours(land)           the same ground in Atlas
import { field, reading, isolines, smooth, course, bounds, nearest, inside } from './geometry.mjs'
import { centre, offEdge } from './polygon.mjs'
import { noise, seedAt } from './random.mjs'

const DEG = 180 / Math.PI
const ease = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }

// ---- Heights ----------------------------------------------------------------
// High ground about some spines, each a line whose points may carry a height after their
// x and y, as part of the whole. Lesser spurs run down from them to `breadth` across.
export function raised(spines, { height = 6, breadth = 5, seed = 1, step = 0.12 } = {}) {
  const ridges = (typeof spines[0][0] === 'number' ? [spines] : spines).map((spine) => smooth(spine, { step: 0.3 })), half = breadth / 2, [left, top, right, bottom] = bounds(ridges.flat())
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

// How much each form of the land adds to the height at a place, or takes from it.
const FORMS = {
  hill: ({ hill: [cx, cy], r = 4, height = 2 }) => (x, y, h) => { const t = Math.hypot(x - cx, y - cy) / r; return t < 1 ? h + height * (1 - t * t) ** 2 : h },
  ridge: ({ ridge, breadth = 5, height = 3 }) => (x, y, h) => h + height * ease(1 - nearest(ridge, [x, y])[2] / (breadth / 2)),
  plateau: ({ plateau, height = 2, edge = 0.8 }) => (x, y, h) => h + height * (inside(plateau, x, y) ? 1 : ease(1 - offEdge(plateau, [x, y]) / edge)),
  hollow: ({ hollow, depth = 1, edge = 0.8 }) => (x, y, h) => h - depth * (inside(hollow, x, y) ? ease(offEdge(hollow, [x, y]) / edge) : 0),
  valley: ({ valley, width = 2, floor = 0, edge = 2 }) => (x, y, h) => { const t = ease((nearest(valley, [x, y])[2] - width / 2) / edge); return h > floor ? floor + (h - floor) * t : h },
  tilt: ({ tilt, rise = 0.1 }) => { const a = tilt / DEG; return (x, y, h) => h + (x * Math.cos(a) + y * Math.sin(a)) * rise },
  level: ({ level, at, edge = 1 }, before) => { const flat = at ?? before(...centre(level)); return (x, y, h) => (inside(level, x, y) ? flat : flat + (h - flat) * ease((offEdge(level, [x, y]) - 0.4) / edge)) },
}
// Forms that keep to where they are said to be, for a road or a camp to lie on.
const EXACT = ['valley', 'tilt', 'level']
// Heights over a stretch of ground, [left, top, right, bottom] or an area, from the forms
// of the land, in their order:
//
//   { hill: [x, y], r, height }             a rounded top, r cells from there to its foot
//   { ridge: line, breadth, height }        a long one, along a line
//   { plateau: area, height, edge }         flat on top, with sides `edge` cells across
//   { hollow: area, depth, edge }           the same, sunk
//   { valley: line, width, floor, edge }    cut down to `floor` along a line
//   { level: area, at, edge }               made level for something to stand on, `at` a
//                                           height or at that of its middle
//   { tilt: degrees, rise }                 all of it rises that way, by so much in a cell
//
// rough is how broken it is, from 0 to 1: how far its edges wander, and how uneven it is
// where it is high. A valley and level ground keep to where they are, so that a road along
// the one or a camp on the other lies flat.
export function terrain(area, forms, { step = 0.2, rough = 0.4, seed = 1 } = {}) {
  const swing = (x, y, s) => ((noise(x * 0.34, y * 0.34, s) - 0.5) * 3.4 + (noise(x * 0.9, y * 0.9, s + 1) - 0.5) * 1.3) * rough, done = []
  // How high it is once the first few forms have been laid down.
  const height = (x, y, most = done.length) => {
    const u = x + swing(x, y, seed * 7 + 2), v = y + swing(x, y, seed * 7 + 5), uneven = 1 + rough * ((noise(x * 0.7, y * 0.7, seed * 7) - 0.5) * 0.5 + (noise(x * 2.1, y * 2.1, seed * 7 + 1) - 0.5) * 0.2)
    let h = 0
    for (let i = 0; i < most; i++) { const [form, exact] = done[i]; h = exact ? form(x, y, h) : h + (form(u, v, h) - h) * uneven }
    return h
  }
  for (const form of forms) {
    const kind = Object.keys(FORMS).find((name) => form[name] !== undefined), so = done.length
    if (!kind) throw new Error(`there is no such form of the land as ${Object.keys(form)[0]}: choose from ${Object.keys(FORMS).join(', ')}`)
    done.push([FORMS[kind](form, (x, y) => height(x, y, so)), EXACT.includes(kind)])
  }
  return field(typeof area[0] === 'number' ? area : bounds(area), step, (x, y) => height(x, y))
}

// ---- Slopes -----------------------------------------------------------------
const climb = (land, x, y, d = land.step) => [(reading(land, x + d, y) - reading(land, x - d, y)) / (2 * d), (reading(land, x, y + d) - reading(land, x, y - d)) / (2 * d)]
// How steep the ground is at a place, in cells down for each cell along, and the heading
// in degrees that water would run off it.
export function slopeAt(land, x, y) { const [u, v] = climb(land, x, y); return { steep: Math.hypot(u, v), heading: Math.atan2(-v, -u) * DEG } }
// The lines along one level, without the corners of the lattice they were found on, each
// as a `course`. Higher ground is on their right.
export const levels = (land, level) => isolines(land, level).flatMap((line) => {
  const way = course(line)
  if (way.length < 0.7) return []
  const closed = Math.hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < 0.01, eased = way.every(0.26).map(([x, y]) => [x, y])
  if (!closed || eased.length < 5) return [course(smooth(eased))]
  const round = smooth(eased.slice(0, -1), { closed: true })
  return [course([...round, round[0]])]
})
// The ground that is higher than a level, as a list of areas. They run to the edge of the
// land, and one inside another is a hole in it. value(x, y) gives something else to go by
// than the height, as how steep it is or how much snow would lie there.
export function above(land, level, value = (x, y) => reading(land, x, y)) {
  const { x, y, step, across, down } = land, rim = field([x - step, y - step, x + across * step, y + down * step], step, (u, v) => (u < x - step / 2 || v < y - step / 2 || u > x + (across - 0.5) * step || v > y + (down - 0.5) * step ? level - 1 : value(u, v)))
  return isolines(rim, level).filter((line) => course(line).length > step * 5).map((line) => course(line).every(step * 1.5).slice(0, -1).map(([u, v]) => [u, v])).filter((ring) => ring.length > 3)
}

// ---- As a layout --------------------------------------------------------------
// The ledges, cliffs and shade of some ground, as things that Paint and Ink draw.
//
//   every    how much higher each ledge is than the last, and from, how high the first is.
//            Half of the way from one to the next is rock, and the rest is a shelf
//   steep    how steep it has to be there for the ground to break into a ledge
//   light    the heading in degrees that light comes from, and low, how low it stands:
//            how far it drops in each cell along. Shadows are longer the less that is
//   shade    how strong shading is, from 0 to 1
//   contours how far apart contours are in height, if there are to be any. Each whole
//            cell of height has a heavy one, with the height on it
//
// A ledge takes up the ground that its face does, for the rest to keep off it. Gives
// { land, things }.
export function reliefOf(land, { every = 1, from = every / 2, steep = 0.5, light = 225, low = 1.2, shade = 0.6, contours = 0, seed = 1 } = {}) {
  if (!(every > 0) || !(low > 0)) throw new RangeError('every and low have to be more than 0')
  const things = [], most = land.values.reduce((a, b) => Math.max(a, b), -Infinity), a = light / DEG, lx = Math.cos(a), ly = Math.sin(a)
  if (shade > 0) {
    // How far each slope is turned from the light, and how far below its edge a shadow lies.
    const turned = (x, y) => { const [u, v] = climb(land, x, y); return (u * lx + v * ly) / Math.sqrt(1 + u * u + v * v) }
    const least = land.values.reduce((one, b) => Math.min(one, b), Infinity), reach = Math.min(12, (most - least) / low)
    const hidden = (x, y) => { const here = reading(land, x, y); let deep = 0; for (let t = land.step; t < reach; t += land.step) { const u = x + lx * t, v = y + ly * t; if (u < land.x || v < land.y || u > land.x + land.across * land.step || v > land.y + land.down * land.step) break; deep = Math.max(deep, reading(land, u, v) - here - low * t) } return deep }
    for (const [value, level, tone] of [[turned, 0.14, -0.3], [turned, 0.38, -0.3], [(x, y) => -turned(x, y), 0.14, 0.24], [(x, y) => -turned(x, y), 0.4, 0.24], [hidden, 0.05, -0.62]]) { const areas = above(land, level, value); if (areas.length) things.push({ kind: 'shading', areas, tone: tone * shade, light, cast: value === hidden }) }
  }
  if (contours > 0) for (let i = 1; i * contours < most; i++) for (const way of levels(land, i * contours)) {
    const level = Math.round(i * contours * 1000) / 1000, heavy = Number.isInteger(level)
    if (way.length > 1.5) things.push({ kind: 'contour', line: way.every(0.3).map(([x, y]) => [x, y]), level, heavy, height: heavy && way.length > 4 ? level : undefined })
  }
  for (let level = from; level < most; level += every) for (const way of levels(land, level)) {
    // Where it is steep it breaks. Short breaks and short gaps are neither.
    const points = way.every(0.3), hard = points.map(([x, y]) => slopeAt(land, x, y).steep >= steep), runs = []
    for (let i = 0; i < points.length;) { let j = i; while (j < points.length && hard[j] === hard[i]) j++; if (hard[i] || j - i < 4) { const last = runs.at(-1); if (last && last.to === i) last.to = j; else runs.push({ from: i, to: j }) } i = j }
    for (const { from: i, to: j } of runs) {
      if (j - i < 5) continue
      const line = points.slice(i, j).map(([x, y]) => [x, y]), mean = line.reduce((sum, [x, y]) => sum + slopeAt(land, x, y).steep, 0) / line.length, drop = Math.max(0.26, Math.min(0.9, (every / mean) * 0.5))
      things.push({ kind: 'ledge', line, side: -1, drop, width: drop + 0.12, level, seed: seedAt(...line[0], seed) })
    }
  }
  return { land, things }
}

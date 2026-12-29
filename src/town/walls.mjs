// The walls of a town from above: a walk along the top behind its battlements,
// with towers, bastions and gates.
import { INK, pt, f } from '../ink/pen.mjs'
import { mix, course, nearest, meetings } from '../core/geometry.mjs'
import { box, round, clockwise } from '../core/polygon.mjs'
import { blend } from '../core/color.mjs'
import { trace } from '../atlas/geometry.mjs'
import { part, together } from '../atlas/part.mjs'
import { roof, cone } from './roofs.mjs'
import { shadeOf } from './buildings.mjs'

const STONE = '#cfc3a4'
const at = ([x, y]) => pt(x, y).map(f).join(' ')
const go = ([x, y], heading, far) => [x + Math.cos(heading) * far, y + Math.sin(heading) * far]
const way = ([ax, ay], [bx, by]) => Math.atan2(by - ay, bx - ax)
const apart = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay)
const fill = (area, color, w = 1.5) => `<path d="${trace(area, true)}" fill="${color}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`
// Merlons along a line, as gaps in its ink.
const merlons = (line, closed = false, w = 3.4) => `<path d="${trace(line)}${closed ? 'Z' : ''}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-dasharray="4.2 3.2"/><path d="${trace(line)}${closed ? 'Z' : ''}" fill="none" stroke="#e9dfc4" stroke-width="${w - 1.8}" stroke-dasharray="2.6 4.8" stroke-dashoffset="-.8"/>`
const mark = (area, svg, tall, more = []) => { const xs = area.map(([x]) => x), ys = area.map(([, y]) => y), left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys); return { x: (left + right) / 2, y: bottom, w: right - left, h: bottom - top, svg, shade: shadeOf([area, ...more], tall) } }

// ---- Towers ----------------------------------------------------------------
// A tower on a wall about x, y, r cells to its side: round or square, with
// battlements round a walk, or a roof of its own if it is given a cover.
export function turret(x, y, r = 0.32, { kind = 'round', cover, turn = 0, name = 'a tower' } = {}) {
  if (!['round', 'square'].includes(kind)) throw new Error(`there is no such tower as ${kind}: choose from round, square`)
  const shape = (k) => (kind === 'round' ? round(x, y, r * k, r * k, 18) : box(x, y, r * 2 * k, r * 2 * k, turn)), rim = shape(1)
  const top = cover ? (kind === 'round' ? cone(x, y, r * 0.84, { cover }) : roof(shape(0.84), { shape: 'pyramid', cover })) : `<path d="${trace(shape(0.66), true)}" fill="${blend(STONE, '#ffffff', 0.22)}" stroke="${INK}" stroke-width=".9"/>` + fill(box(x + r * 0.12, y + r * 0.1, r * 0.34, r * 0.3, turn), '#7a6048', 0.8)
  return part({ marks: [mark(rim, fill(rim, STONE, 1.6) + (cover ? '' : merlons(shape(0.86), true, 3)) + top, cover ? 0.75 : 0.62)], clear: [{ area: rim, of: { name } }] })
}
// A bastion about x, y for guns: an arrow head of earth behind stone, which
// points the way `turn` says, clockwise from the north in degrees.
export function bastion(x, y, turn = 0, { size = 1.1, guns = true } = {}) {
  const h = ((turn - 90) * Math.PI) / 180, on = (u, v, k = 1) => [x + (Math.cos(h) * u - Math.sin(h) * v) * size * k, y + (Math.sin(h) * u + Math.cos(h) * v) * size * k]
  const outer = [on(-0.45, -0.34), on(-0.1, -0.72), on(0.78, 0), on(-0.1, 0.72), on(-0.45, 0.34)], inner = [on(-0.45, -0.18), on(-0.06, -0.52), on(0.52, 0), on(-0.06, 0.52), on(-0.45, 0.18)]
  let cannon = ''
  if (guns) for (const [p, q, side] of [[outer[1], outer[2], -1], [outer[2], outer[3], 1]]) for (const t of [0.34, 0.68]) { const m = mix(p, q, t), out = way(p, q) - Math.PI / 2; cannon += `<path d="M${at(go(m, out + Math.PI, size * 0.26))}L${at(go(m, out, size * 0.02))}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="${trace(box(...go(m, out + Math.PI, size * 0.22), 0.1, 0.12, (out * 180) / Math.PI), true)}" fill="#8a6a48" stroke="${INK}" stroke-width=".7"/>` }
  return part({ marks: [mark(outer, fill(outer, STONE, 1.8) + `<path d="${trace(inner, true)}" fill="#b9bd8a" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/>` + merlons(outer.map((p, i) => mix(p, inner[i], 0.24))) + cannon, 0.34)], clear: [{ area: outer, of: { name: 'a bastion' } }] })
}
// A gatehouse about x, y for a way of heading `turn` to go through, clockwise from
// the east in degrees: a passage under a roof, between two towers.
export function gate(x, y, turn = 0, { width = 0.5, deep = 0.62, r = 0.3, cover = 'slate', name = 'a gate' } = {}) {
  const h = (turn * Math.PI) / 180, side = (v, u = 0) => [x + Math.cos(h) * u - Math.sin(h) * v, y + Math.sin(h) * u + Math.cos(h) * v], half = width / 2, house = box(x, y, deep, width + 0.1, turn), wide = box(x, y, deep, width + r * 2.4, turn)
  const passage = box(x, y, deep + 0.12, width * 0.72, turn)
  const front = part({ marks: [mark(wide, `<path d="${trace(passage, true)}" fill="#2a2018" stroke="${INK}" stroke-width="1"/>` + roof([side(-half - 0.05, deep / 2), side(half + 0.05, deep / 2), side(half + 0.05, -deep / 2), side(-half - 0.05, -deep / 2)], { shape: 'gabled', ridge: 'across', cover }), 0.6, [house])], clear: [{ area: wide, of: { name } }] })
  return together(front, [-1, 1].map((k) => turret(...side(k * (half + r * 0.92)), r, { cover, name })).map(({ marks }) => part({ marks: marks.map((one) => ({ ...one, y: one.y + 0.01 })) })))
}

// ---- Walls -----------------------------------------------------------------
// A wall along some points, or round a town if it is closed. Its battlements are
// on the outer side: the left of its way, unless side is -1. Closed, it runs
// clockwise, with the town within.
//
//   width   how thick it is, in cells
//   towers  round, square, bastion or false, at each corner and every so many cells
//   every   how far apart those between the corners are, or false for none
//   gates   where it is open: streets, which have one wherever they cross it, or
//           { at: [x, y], name, width }
//   cover   what the roofs of its towers are laid with, or false for none
//
// It keeps its line as `course`, and says where its `gates` and `towers` stand.
export function wall(points, { closed = false, width = 0.2, towers = 'round', every = 3.2, r = width * 1.55, gates = [], cover = false, side = 1, height = 0.42 } = {}) {
  if (towers && !['round', 'square', 'bastion'].includes(towers)) throw new Error(`there is no such tower as ${towers}: choose from round, square, bastion`)
  const corners = closed ? clockwise(points) : points, line = closed ? [...corners, corners[0]] : corners, road = course(line), long = road.length
  const along = ([x, y]) => { let best = [Infinity, 0], sum = 0; for (let i = 0; i < line.length - 1; i++) { const [px, py, off] = nearest([line[i], line[i + 1]], [x, y]); if (off < best[0]) best = [off, sum + apart(line[i], [px, py])]; sum += apart(line[i], line[i + 1]) } return best[1] }
  const doors = gates.flatMap((one) => {
    const lane = one.line ?? one.course ?? (Array.isArray(one) ? one : null)
    if (!lane) return [{ width: 0.5, ...one, s: along(one.at) }]
    const met = meetings(line, lane)
    if (!met.length) throw new Error(`a gate has to be where a street crosses the wall: the one from ${lane[0].map((n) => n.toFixed(1))} does not`)
    return met.map((on) => ({ width: one.width ?? 0.5, name: one.name, s: along(on) }))
  }).map((one) => { const [x, y, h] = road.at(one.s); return { ...one, x, y, turn: (h * 180) / Math.PI + 90 } })
  // The wall in lengths, straight from corner to corner and open at its gates.
  const strips = [], turns = line.slice(1, closed ? undefined : -1).map((p, i) => i + 1)
  for (let i = 0; i < line.length - 1; i++) {
    const h = way(line[i], line[i + 1]), out = h - (Math.PI / 2) * side
    strips.push({ a: line[i], b: line[i + 1], h, out, quad: [go(line[i], out, width / 2), go(line[i + 1], out, width / 2), go(line[i + 1], out + Math.PI, width / 2), go(line[i], out + Math.PI, width / 2)] })
  }
  const walk = strips.map(({ quad }) => trace(quad, true)).join(''), joints = line.map(([x, y]) => trace(round(x, y, width / 2, undefined, 12), true)).join('')
  const outer = strips.map(({ a, b, out }) => merlons([go(a, out, width * 0.36), go(b, out, width * 0.36)])).join('')
  const spots = []
  if (towers) {
    for (const i of closed ? line.slice(0, -1).keys() : line.keys()) {
      const before = strips[(i - 1 + strips.length) % strips.length], after = strips[i % strips.length], here = closed || (i && i < line.length - 1) ? [before, after] : [i ? before : after]
      const bend = here.length > 1 ? Math.abs(Math.atan2(Math.sin(after.h - before.h), Math.cos(after.h - before.h))) : 1
      if (bend > 0.16) { const out = here.reduce(([u, v], one) => [u + Math.cos(one.out), v + Math.sin(one.out)], [0, 0]); spots.push({ x: line[i][0], y: line[i][1], turn: (Math.atan2(out[1], out[0]) * 180) / Math.PI + 90, s: along(line[i]), corner: true }) }
    }
    if (every) {
      const stops = [...(closed ? [] : [0, long]), ...spots.filter((one) => one.corner).map(({ s }) => s), ...doors.map(({ s }) => s)].sort((a, b) => a - b), all = closed ? [...stops, (stops[0] ?? 0) + long] : stops
      if (closed && !stops.length) all.unshift(0)
      for (let i = 0; i < all.length - 1; i++) { const gap = all[i + 1] - all[i], n = Math.round(gap / every); for (let k = 1; k < n; k++) { const s = (all[i] + (gap * k) / n) % long, [x, y, h] = road.at(s); spots.push({ x, y, turn: ((h - (Math.PI / 2) * side) * 180) / Math.PI + 90, s }) } }
    }
  }
  const stand = spots.filter(({ x, y }) => !doors.some((door) => Math.hypot(door.x - x, door.y - y) < door.width / 2 + r * 2.4))
  // What stands on it is drawn over it, so it has its foot where it is farthest.
  const body = part({
    marks: [{ x: line[0][0], y: Math.min(...line.map(([, y]) => y)) - width, w: 0, h: 0, shade: strips.map(({ quad }) => shadeOf([quad], height)).join(''), svg: `<path d="${walk}${joints}" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="${walk}${joints}" fill="${STONE}"/>${outer}` }],
    clear: [{ line, r: width / 2 + 0.1 }],
  })
  return Object.assign(together(body, stand.map(({ x, y, turn }) => (towers === 'bastion' ? bastion(x, y, turn, { size: r * 3.4 }) : turret(x, y, r, { kind: towers, cover: cover || undefined, turn }))), doors.map(({ x, y, turn, width: wide, name }) => gate(x, y, turn, { width: wide, r: Math.max(0.24, r * 0.9), cover: cover || 'slate', name: name ? `"${name}"` : undefined }))), { course: line, line, width, gates: doors, towers: stand })
}

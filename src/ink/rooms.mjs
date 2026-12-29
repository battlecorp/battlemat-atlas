// The inside of a house in pen and ink, in any outline: its floorboards and its walls.
// They are drawn from a layout of `houseOf`, or one by one. Sizes are in cells.
import { INK, FLOOR, pt, f, line, poly } from './pen.mjs'
import { hash } from '../core/random.mjs'
import { mix, inside } from '../core/geometry.mjs'
import { laid, strokes } from '../core/polygon.mjs'
import { postsOf } from '../core/house.mjs'

const at = ([x, y]) => pt(x, y).map(f).join(' ')
// Floorboards over an area, so wide each, that run the way `turn` says: long thin strokes,
// with the end of a board here and there. edge is the width of the line about them.
export function boards(area, { turn = 0, wide = 0.4, edge = 1.4 } = {}) {
  const runs = strokes(area, (turn * Math.PI) / 180, wide), a = ((turn + 90) * Math.PI) / 180
  return `${poly(area, { fill: FLOOR, w: edge, waver: 0.5 })}<path d="${runs.map(([p, q]) => `M${at(p)}L${at(q)}`).join('')}${runs.flatMap(([p, q]) => { const long = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(long / 3.2); return Array.from({ length: n }, (_, i) => { const e = mix(p, q, (i + 0.2 + hash(Math.round(p[1] * 40), i, 3) * 0.7) / n), o = [e[0] + Math.cos(a) * wide, e[1] + Math.sin(a) * wide]; return inside(area, ...o) ? `M${at(e)}L${at(o)}` : '' }) }).join('')}" fill="none" stroke="${INK}" stroke-width=".9" opacity=".38"/>`
}

// A timbered wall along a line, or a list of lines so that they join, with posts at its ends
// and corners and every few cells between.
export function timberWall(lines, { width = 0.3 } = {}) {
  const all = typeof lines[0][0] === 'number' ? [lines] : lines, W = width * 50, s = width / 2, each = (o) => all.map((points) => line(points, { cap: 'square', waver: 0.4, ...o })).join('')
  return each({ w: W }) + each({ w: W - 6, ink: '#cdbb96' }) + postsOf(all).map(([x, y, a]) => poly(laid([[-s, -s], [s, -s], [s, s], [-s, s]], x, y, (a * 180) / Math.PI), { fill: INK, w: 1.2, waver: 0.2 })).join('')
}

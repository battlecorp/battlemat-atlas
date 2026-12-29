// Ways through the land, and what divides it: roads and tracks, bridges and
// fords, borders, long walls, and washes of colour.
import { INK, pt, f, quill, flick, deg } from '../ink/pen.mjs'
import { part, LAND, RED, TINTS } from './part.mjs'
import { trace, smooth, ragged, course, soundings, isolines } from './geometry.mjs'

const stroke = (d, w, ink, dash) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`

const KINDS = {
  // Two thin lines, broken now and then, which no river's banks are.
  road: (d, ink) => stroke(d, 4.6, ink, '13 2.6').replace('stroke-linecap="round"', 'stroke-linecap="butt"') + stroke(d, 2.8, LAND),
  track: (d, ink) => stroke(d, 1.9, ink, '9 7'),
  path: (d, ink) => stroke(d, 2.4, ink, '.1 6.5'),
}
// A way through some points: a made road between two lines, a track in dashes
// or a path in dots. Its line is kept as `course`, to build bridges on.
export function road(list, { kind = 'track', wander = 0.25, ink = kind === 'road' ? INK : RED, seed = 1 } = {}) {
  if (!KINDS[kind]) throw new Error(`there is no such way as ${kind}: choose from ${Object.keys(KINDS).join(', ')}`)
  const line = ragged(smooth(list, { step: 1.6 }), { rough: wander, step: 0.7, ease: 0.12, seed })
  return Object.assign(part({ ways: KINDS[kind](trace(line), ink), clear: [{ line, r: kind === 'road' ? 0.12 : 0.08 }] }), { course: line })
}

const MARKS = {
  dots: (d, ink) => stroke(d, 2.6, ink, '.1 8'),
  dashes: (d, ink) => stroke(d, 1.6, ink, '14 8'),
  chain: (d, ink) => stroke(d, 1.7, ink, '15 7 .1 7'),
  double: (d, ink) => stroke(d, 6, ink) + stroke(d, 3, LAND),
}
// A border along some points: dots, dashes, a chain of both, or a double line.
// rough matches a coast's, so that a border can leave a shore or keep to one.
export function border(list, { kind = 'chain', rough = 0.25, ink = RED, seed = 1 } = {}) {
  if (!MARKS[kind]) throw new Error(`there is no such border as ${kind}: choose from ${Object.keys(MARKS).join(', ')}`)
  const line = ragged(smooth(list, { step: 1.6 }), { rough, seed })
  return Object.assign(part({ ways: MARKS[kind](trace(line), ink), clear: [{ line, r: 0.04 }] }), { course: line })
}

// A wall across the land, with a tower at every so many cells.
export function rampart(list, { every = 1.6, ink = INK } = {}) {
  const way = course(smooth(list)), line = way.every(0.1)
  let ticks = ''
  for (const [x, y, turn] of way.every(0.16)) ticks += flick([x + Math.sin(turn) * 0.045, y - Math.cos(turn) * 0.045], [x + Math.sin(turn) * 0.13, y - Math.cos(turn) * 0.13], 2.4)
  const towers = every ? way.every(every).map(([x, y]) => `<path d="${trace([[x - 0.09, y + 0.09], [x - 0.09, y - 0.14], [x + 0.09, y - 0.14], [x + 0.09, y + 0.09]], true)}" fill="${LAND}" stroke="${ink}" stroke-width="1.5"/><path d="${flick([x + 0.05, y - 0.13], [x + 0.05, y + 0.08], 2.4)}" fill="${ink}"/>`).join('') : ''
  // Its two faces, a wall-walk apart.
  const face = (off) => quill(way.every(0.1).map(([x, y, turn]) => [x - Math.sin(turn) * off, y + Math.cos(turn) * off]), 1.4)
  return part({ ways: `<path d="${trace(line)}" fill="none" stroke="${LAND}" stroke-width="5"/><path d="${face(-0.045)}${face(0.045)}${ticks}" fill="${ink}"/>${towers}`, clear: [{ line, r: 0.15 }] })
}

// A bridge at x, y that carries a way of heading `turn`, in degrees. crossing()
// finds all three where a road's course meets a river's.
export function bridge(x, y, turn = 0, { length = 0.5, breadth = 0.2, ink = INK } = {}) {
  const c = Math.cos(deg(turn)), s = Math.sin(deg(turn)), at = (u, v) => [x + u * c - v * s, y + u * s + v * c], half = length / 2, side = breadth / 2
  // Each parapet turns out at its ends, as abutments do.
  const rail = (v) => quill([at(-half, v * 1.8), at(-half * 0.72, v), at(0, v), at(half * 0.72, v), at(half, v * 1.8)], 2.2)
  let planks = ''
  for (let u = -half * 0.6; u <= half * 0.61; u += 0.075) planks += flick(at(u, -side), at(u, side), 1)
  return part({
    ways: `<path d="${trace([at(-half * 0.72, -side), at(half * 0.72, -side), at(half * 0.72, side), at(-half * 0.72, side)], true)}" fill="${LAND}"/><path d="${rail(-side)}${rail(side)}${planks}" fill="${ink}"/>`,
    clear: [{ x, y, r: length * 0.55, of: { name: 'a bridge' } }],
  })
}
// A ford: stones across the water.
export function ford(x, y, turn = 0, { length = 0.45, ink = INK } = {}) {
  const c = Math.cos(deg(turn)), s = Math.sin(deg(turn))
  let stones = ''
  for (let i = 0; i < 5; i++) for (const v of [-0.045, 0.045]) { const u = (i / 4 - 0.5) * length + v * 0.5, [px, py] = pt(x + u * c - v * s, y + u * s + v * c); stones += `<circle cx="${f(px)}" cy="${f(py)}" r="1.7"/>` }
  return part({ ways: `<g fill="${LAND}" stroke="${ink}" stroke-width="1">${stones}</g>`, clear: [{ x, y, r: length * 0.55, of: { name: 'a ford' } }] })
}

// A wash of colour over an area: a realm, a wood. It lies over the ink and lets
// it through, has pooled at its edge, and stops at the shore. band colours only
// so many cells inside the edge, as the realms of a country are told apart. The
// colour is one of TINTS or any other.
export function wash(area, color = 'ochre', { band, strength = 0.4, seed = 1 } = {}) {
  const edge = ragged(area, { closed: true, rough: 0.12, step: 0.3, seed }), paint = TINTS[color] ?? color
  let d = trace(edge, true)
  if (band) {
    const depth = soundings([edge], band * 1.5)
    depth.values.forEach((value, i) => { depth.values[i] = -value })
    d += isolines(depth, band).filter((line) => line.length > 6).map((line) => trace(smooth(course(line).every(0.4).map(([x, y]) => [x, y])), true)).join('')
  }
  return part({ wash: `<path d="${d}" fill="${paint}" fill-rule="evenodd" opacity="${strength}"/><path d="${trace(edge, true)}" fill="none" stroke="${paint}" stroke-width="3" stroke-linejoin="round" opacity="${f(strength * 0.9)}"/>` })
}

// How the streets of a town run: as they grew, as they were ruled, or out from
// a middle. A street is { line, width, kind }, with its line down the middle
// of it. Lay your own in the same way, and mix them with these.
import { hash } from '../core/random.mjs'
import { course, inside, ragged, smooth } from '../core/geometry.mjs'
import { extent, centre, lie, reach, round, severed, within, misses } from '../core/polygon.mjs'

const go = ([x, y], heading, far) => [x + Math.cos(heading) * far, y + Math.sin(heading) * far]
// How wide a street is that cuts a quarter in two, one that cuts a half of it,
// and so on down to the lanes.
const WIDTHS = [0.6, 0.46, 0.4, 0.32]
// How far a cut may lie from the middle, how much it may slant, and how it bends.
const CUTS = { medieval: { stray: 0.34, slant: 0.34, wander: 0.2 }, grid: { stray: 0, slant: 0, wander: 0 } }

// Streets that cut up an area until no piece is much over `size` square cells.
function cutUp(area, { style, size, widths = WIDTHS, seed, spare = [], squares = [], depth = 0, axis, past = 0 }) {
  const { stray, slant, wander } = CUTS[style], all = extent(area), [x, y] = centre(area), luck = (k) => hash(Math.round(x * 64) + k * 7919, Math.round(y * 64), seed)
  // A street leads to an open place before it leads anywhere else.
  const place = squares.find((one) => inside(area, ...centre(one)))
  if (all < size * (style === 'grid' ? 1.5 : 1.35 + luck(0) * 0.6) && !place) return []
  const [head, long, wide] = lie(area), ruled = style === 'grid' && axis !== undefined, h = ruled ? axis + (Math.abs(Math.cos(head - axis)) > 0.7 ? 0 : Math.PI / 2) : head
  // A ruled quarter is cut so that the blocks come out even.
  const side = Math.sqrt(size), n = Math.max(2, Math.round(long / (side * (wide > side * 1.6 ? 1.25 : 1)))), even = style === 'grid' ? Math.floor(n / 2) / n : 0.5
  // The middle of its length is not where it balances, if it is wider at one end.
  const c = Math.cos(h), s = Math.sin(h), us = area.map(([px, py]) => (px - x) * c + (py - y) * s), from = Math.min(...us), run = Math.max(...us) - from
  for (let k = 0; k < 14; k++) {
    const t = even + (luck(k * 2 + 1) - 0.5) * (stray + (k > 2 ? k * 0.05 : 0)), turn = h + Math.PI / 2 + (luck(k * 2 + 2) - 0.5) * (slant + (k > 5 ? 0.5 : 0)), on = place && k < 7 ? centre(place) : go([x, y], h, from + run * t)
    if (!inside(area, ...on)) continue
    const p = go(on, turn + Math.PI, reach(area, on, turn + Math.PI)[0]), q = go(on, turn, reach(area, on, turn)[0]), width = widths[Math.min(widths.length - 1, depth)]
    const line = wander ? smooth(ragged([p, q], { rough: wander, step: 1.7, seed }), { step: 0.4 }) : [p, q]
    // Include the ends that extend to the middle of the adjoining street.
    const out = past ? [go(p, turn + Math.PI, past), ...line, go(q, turn, past)] : line
    if (line.slice(1, -1).some((at) => !inside(area, ...at)) || !misses(out, width / 2 + 0.06, spare)) continue
    // One that would only clip the corner of a square goes elsewhere.
    if (squares.some((one) => one !== place && !misses(line, width / 2 + 0.3, [one]))) continue
    const halves = severed(area, line), rest = { style, size, widths, seed, spare, squares: squares.filter((one) => one !== place), depth: depth + 1, axis: axis ?? h, past: 0 }
    if (halves.some((half) => extent(half) < size * 0.22)) continue
    return [{ line: out, width, kind: depth ? 'street' : 'main' }, ...halves.flatMap((half) => cutUp(half, rest))]
  }
  return []
}

const PATTERNS = {
  medieval: (area, o) => cutUp(area, { ...o, style: 'medieval' }),
  grid: (area, o) => cutUp(area, { ...o, style: 'grid' }),
  // Out from an open place in the middle, with rings about it.
  radial(area, { size, seed, spare, about = centre(area) }) {
    const far = Math.max(...area.map(([x, y]) => Math.hypot(x - about[0], y - about[1]))), side = Math.sqrt(size), n = Math.max(5, Math.min(9, Math.round((far * 3.6) / side))), first = hash(Math.round(about[0] * 64), Math.round(about[1] * 64), seed) * 6.3
    const spokes = Array.from({ length: n }, (_, i) => { const turn = first + ((i + (hash(i, n, seed) - 0.5) * 0.22) / n) * Math.PI * 2; return { line: [about, go(about, turn, far * 1.1)], width: 0.5, kind: 'main' } }), rings = []
    for (let r = side * 1.35; r < far; r += side * 0.95) { const ring = round(...about, r, r, 48); rings.push({ line: [...ring, ring[0]], width: 0.4, kind: 'street' }) }
    return [...spokes, ...rings].flatMap(({ line, ...rest }) => within(area, line).map((run) => ({ line: run, ...rest }))).filter(({ line, width }) => course(line).length > 0.6 && misses(line, width / 2, spare))
  },
}
export const patterns = Object.keys(PATTERNS)

// Streets over an area, as a list of { line, width, kind }. pattern is
// medieval, grid or radial, size about how many square cells a block is to
// have, squares a list of areas for streets to lead to, and spare one of areas
// that none may run through. widths are those of the first street, the next, and
// so on, and past how far each runs on over the edge, to the middle of the
// street that is there.
export function streetsOf(area, { pattern = 'medieval', size = 18, seed = 1, spare = [], ...more } = {}) {
  if (!Number.isFinite(size) || size <= 0) throw new RangeError('block size must be a positive finite number')
  if (!PATTERNS[pattern]) throw new Error(`there is no such pattern as ${pattern}: choose from ${patterns.join(', ')}`)
  return PATTERNS[pattern](area, { size, seed, spare, ...more })
}

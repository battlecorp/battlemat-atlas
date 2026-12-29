// The shape of the ground in pen and ink: strokes over slopes that are turned from the
// light, closer and crossed where high ground throws a shadow, and contours. `reliefOf`
// in core works all of them out from a field of heights. Sizes are in cells.
import { INK, line, quill, text, blot } from './pen.mjs'
import { hash } from '../core/random.mjs'
import { course } from '../core/geometry.mjs'

// Stretches of a line, each list from, to, from, to, and so on, as one such list.
const merged = (lists) => lists.flatMap((list) => list.flatMap((from, i) => (i % 2 ? [] : [[from, list[i + 1]]]))).sort(([a], [b]) => a - b).reduce((out, [from, to]) => { if (out.length && from <= out.at(-1)) out[out.length - 1] = Math.max(out.at(-1), to); else out.push(from, to); return out }, [])
// Strokes of the pen over some areas, an area inside another being a hole in it unless
// they are to be `joined`, as many shadows are into one. tone is
// how dark it is, from 0 to -1, and light is the heading in degrees that light comes from:
// the strokes run away from it, or across it for a shadow that something has `cast`. Paper
// cannot be made any brighter, so a tone of more than 0 draws nothing.
export function shading(areas, { tone = -0.3, light = 225, cast = false, joined = false, seed = 3 } = {}) {
  if (tone >= 0) return ''
  const a = ((light + (cast ? 78 : 0)) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), gap = Math.max(0.09, 0.2 + tone * 0.2)
  // Turned so that the strokes run along x, each crosses the edges of the areas at some
  // places, and lies between the first and the second of them, the third and the fourth.
  const rings = areas.map((area) => area.map(([x, y]) => [x * c + y * s, y * c - x * s])), all = rings.flat().map(([, v]) => v), top = Math.min(...all), foot = Math.max(...all)
  let d = ''
  for (let k = Math.ceil(top / gap); k * gap < foot; k++) {
    const v = k * gap, across = (ring) => { const at = []; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[j], [bx, by] = ring[i]; if (ay > v !== by > v) at.push(ax + ((v - ay) / (by - ay)) * (bx - ax)) } return at.sort((p, q) => p - q) }
    const cuts = joined ? merged(rings.map(across)) : rings.flatMap(across).sort((p, q) => p - q)
    for (let i = 0; i + 1 < cuts.length; i += 2) for (let from = cuts[i], n = 0; from < cuts[i + 1] - 0.06; n++) {
      const luck = hash(k, Math.round(cuts[i] * 9) + n, seed), to = Math.min(cuts[i + 1], from + 0.5 + luck * 0.9), at = (u) => { const w = v + (hash(k, n, seed + 1) - 0.5) * gap * 0.3; return [u * c - w * s, u * s + w * c] }
      if (to - from > 0.1) d += quill([at(from), at((from + to) / 2), at(to)], [0.7, 1.25, 0.5])
      from = to + 0.05 + luck * 0.07
    }
  }
  return `<path d="${d}" fill="${INK}" opacity=".8"/>`
}

// A line along which the ground is all of one height. Every few of them one is heavy, and
// may have its height written on it.
export function contour(points, { heavy = false, height } = {}) {
  const [x, y] = points[points.length >> 1]
  return line(points, { w: heavy ? 1.9 : 1.1, waver: 0.6, step: 0.6, opacity: 0.75 }) + (height === undefined ? '' : text(x, y + 0.1, String(height), { size: 0.34, halo: true }))
}

// Snow that lies over some areas: a dotted edge, as maps have it.
export const snowfield = (areas, { seed = 5 } = {}) => areas.flatMap((area) => course([...area, area[0]]).every(0.2)).map(([x, y, a], i) => { const off = (hash(i, seed, 1) - 0.5) * 0.12; return blot(x - Math.sin(a) * off, y + Math.cos(a) * off, 0.018 + hash(i, seed, 2) * 0.012) }).join('')

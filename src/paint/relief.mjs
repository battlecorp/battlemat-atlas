// The shape of the ground in paint: shade on slopes that are turned from the light, sun on
// those that face it, the shadows that high ground throws, and contours. `reliefOf` in
// core works all of them out from a field of heights. Sizes are in cells.
import { f, px, inPx, curve, whole, label } from './drawing.mjs'
import { idOf } from '../core/random.mjs'
import { scatter } from '../core/geometry.mjs'

const line = (points, closed) => `M${points.map(([x, y]) => `${f(px(x))} ${f(px(y))}`).join('L')}${closed ? 'Z' : ''}`

// Shade over some areas, or light. An area inside another is a hole in it, unless they
// are to be `joined`, as many shadows are into one. tone is how
// dark it is, from 0 to -1, or how bright, from 0 to 1. A shadow that something has `cast`
// has a firmer edge than the shade on a slope.
export const shading = (areas, { tone = -0.3, cast = false, joined = false } = {}) => `<path d="${areas.map((area) => line(area, true)).join('')}" fill="${tone < 0 ? '#0b0f1c' : '#fff1bf'}" fill-rule="${joined ? 'nonzero' : 'evenodd'}" opacity="${f(Math.abs(tone) * 100) / 100}" filter="url(#${cast ? 'soft' : 'softer'})"/>`

// A line along which the ground is all of one height. Every few of them one is heavy, and
// may have its height written on it.
export function contour(points, { heavy = false, height } = {}) {
  const [x, y] = points[points.length >> 1]
  return `<g><g filter="url(#ink)" fill="none" stroke-linejoin="round" stroke-linecap="round">${whole}<path d="${line(points)}" stroke="#20170c" stroke-width="${heavy ? 3 : 1.8}" opacity="${heavy ? 0.5 : 0.38}"/></g>${height === undefined ? '' : label(x, y + 0.1, String(height), { size: 0.26, spacing: 0 })}</g>`
}

// Snow that lies over some areas, an area inside another being bare ground. The wind has
// left ripples in it.
export function snowfield(areas, r) {
  const d = areas.map((area) => curve(inPx(area), true)).join(''), id = idOf('snowfield', d), seed = Math.floor(r() * 1e9)
  const ripples = areas.flatMap((area) => scatter(area, 0.85, { seed })).map(([x, y]) => { const w = 16 + r() * 34; return `M${f(px(x) - w)} ${f(px(y))}q${f(w * 0.5)} ${f(-5 - r() * 6)} ${f(w)} ${f(-2 + r() * 4)}t${f(w)} ${f(r() * 5)}` }).join('')
  return `<g><path d="${d}" transform="translate(4 6)" fill="#3c4758" fill-rule="evenodd" opacity=".45" filter="url(#blur2)"/><path d="${d}" fill="#dfe6ee" fill-rule="evenodd" stroke="#aab6c6" stroke-width="2"/>
    <clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})"><path d="${d}" transform="translate(-6 -7)" fill="#fbfcfd" fill-rule="evenodd" filter="url(#soft)"/>
      <path d="${ripples}" fill="none" stroke="#b3c1d2" stroke-width="2.6" stroke-linecap="round" opacity=".5"/><path d="${ripples}" transform="translate(0 -3)" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g></g>`
}

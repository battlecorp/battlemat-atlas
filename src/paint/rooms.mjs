// The inside of a house from above, in any outline: its floorboards and its walls. They are
// drawn from a layout of `houseOf`, or one by one. Sizes are in cells, and r is a seeded
// generator. A room that is a plain rectangle can have a map of its own with `boardsMap`.
import { px, f, inPx, whole } from './drawing.mjs'
import { laid } from '../core/polygon.mjs'
import { blend } from '../core/color.mjs'
import { idOf } from '../core/random.mjs'
import { postsOf } from '../core/house.mjs'

const INK = '#1a120a'
const lit = (color, k) => (k > 0 ? blend(color, '#fff6dc', Math.min(0.9, k)) : blend(color, '#0f0904', Math.min(0.9, -k)))
const line = (points, closed) => `M${inPx(points).map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${closed ? 'Z' : ''}`

// Floorboards over an area, so wide each, that run the way `turn` says.
export function boards(area, r, { turn = 0, wide = 0.4, color = '#84592f' } = {}) {
  const c = area.reduce(([a, b], [x, y]) => [a + x / area.length, b + y / area.length], [0, 0]), flat = laid(area.map(([x, y]) => [x - c[0], y - c[1]]), 0, 0, -turn), us = flat.map(([u]) => u), vs = flat.map(([, v]) => v), [from, to, low, high] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)]
  const id = idOf('planks', `${line(area, true)}${turn}`), tones = ['', '', '', '', ''], run = (points) => line(laid(points, ...c, turn))
  let seams = '', butts = '', nails = ''
  for (let v = low - r() * wide; v < high; v += wide) {
    tones[Math.floor(r() * 5)] += run([[from, v + wide / 2], [to, v + wide / 2]]); seams += run([[from, v], [to, v]])
    for (let u = from + r() * 3.4; u < to; u += 2.6 + r() * 2) { butts += run([[u, v], [u, v + wide]]); for (const k of [-0.05, 0.05]) for (const j of [0.28, 0.72]) nails += `${run([[u + k, v + wide * j]])}h0` }
  }
  return `<clipPath id="${id}"><path d="${line(area, true)}"/></clipPath><g clip-path="url(#${id})" fill="none">${tones.map((d, i) => (d ? `<path d="${d}" stroke="${lit(color, (i - 2) * 0.055)}" stroke-width="${f(px(wide) + 0.8)}"/>` : '')).join('')}<path d="${seams}" stroke="#4a3018" stroke-width="1.7" opacity=".62"/><path d="${butts}" stroke="#4a3018" stroke-width="1.6" opacity=".6"/><path d="${nails}" stroke="#2e1d0e" stroke-width="2.4" stroke-linecap="round" opacity=".55"/></g>`
}

// A timbered wall along a line, or a list of lines so that they join, with posts at its ends
// and corners and every few cells between.
export function timberWall(lines, { width = 0.3, plaster = '#a8977a', wood = '#5a3d20' } = {}) {
  const all = typeof lines[0][0] === 'number' ? [lines] : lines, d = all.map((points) => line(points)).join(''), W = px(width)
  const s = W * 1.12, post = postsOf(all).map(([x, y, a]) => `<g transform="translate(${px(x)} ${px(y)}) rotate(${f((a * 180) / Math.PI)})"><rect x="${f(-s / 2)}" y="${f(-s / 2)}" width="${f(s)}" height="${f(s)}" rx="2.5"/></g>`).join('')
  return `<g fill="none" stroke-linecap="square" stroke-linejoin="round"><g filter="url(#soft)" opacity=".5">${whole}<path d="${d}" stroke="#000" stroke-width="${f(W * 2)}"/><path d="${d}" transform="translate(9 13)" stroke="#000" stroke-width="${f(W + 6)}"/></g><path d="${d}" stroke="${INK}" stroke-width="${f(W + 6)}"/><path d="${d}" stroke="${plaster}" stroke-width="${f(W - 1)}"/><path d="${d}" stroke="${lit(plaster, 0.42)}" stroke-width="${f(W * 0.24)}" stroke-dasharray="46 20 70 14" opacity=".55"/><path d="${d}" stroke="${lit(plaster, -0.5)}" stroke-width="2" opacity=".6"/><g fill="${wood}" stroke="${INK}" stroke-width="3">${post}</g></g>`
}

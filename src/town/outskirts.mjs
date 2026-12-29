// Outside the walls: farms, mills, hay and fences.
import { INK, pt, f } from '../ink/pen.mjs'
import { rng, hash, seedAt } from '../core/random.mjs'
import { course } from '../core/geometry.mjs'
import { box, round, laid } from '../core/polygon.mjs'
import { trace } from '../atlas/geometry.mjs'
import { part, together } from '../atlas/part.mjs'
import { raise, lotAt, shadeOf } from './buildings.mjs'
import { cone } from './roofs.mjs'
import { tree } from './greens.mjs'

const at = ([x, y]) => pt(x, y).map(f).join(' ')
const face = (area, color, w = 1.2, ink = INK) => `<path d="${trace(area, true)}" fill="${color}"${w ? ` stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`

// A fence along some points, of posts and a rail.
export function fence(points, { every = 0.24, ink = '#5b4226' } = {}) {
  const road = course(points), d = trace(points)
  let posts = ''
  for (const [x, y] of road.every(every)) posts += trace(round(x, y, 0.022, 0.022, 6), true)
  return part({ shade: `<path d="${trace(points.map(([x, y]) => [x + 0.03, y + 0.04]))}" fill="none" stroke="${INK}" stroke-width="1.6"/>`, ways: `<path d="${d}" fill="none" stroke="${ink}" stroke-width="1.3"/><path d="${posts}" fill="${ink}" stroke="${ink}" stroke-width="1"/>`, clear: [{ line: points, r: 0.06 }] })
}
// A stack of hay about x, y.
export function haystack(x, y, r = 0.16) {
  let d = ''
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + hash(i, Math.round(x * 50), 3) * 0.3, k = 0.25 + hash(i, Math.round(y * 50), 4) * 0.3; d += `M${at([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k])}L${at([x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93])}` }
  return part({ marks: [{ x, y: y + r, w: r * 2, h: r * 2, svg: face(round(x, y, r, r, 12), '#d9bd73', 1.2, '#5b461f') + face(round(x - r * 0.15, y - r * 0.2, r * 0.5, undefined, 9), '#ecd898', 0) + `<path d="${d}" fill="none" stroke="#8a6c30" stroke-width=".8"/>`, shade: shadeOf([round(x, y, r, r, 10)], r) }], clear: [{ x, y, r }] })
}

// A farm about x, y, with its gate to the south until it is turned: a house and
// a barn on a yard, sheds, hay and a midden, with a fence round it. w is how wide
// its yard is and d how deep.
export function farm(x, y, { turn = 0, w = 3.2, d = 2.6, cover = 'thatch', fenced = true, seed = seedAt(x, y) } = {}) {
  const r = rng(seed), flip = r() < 0.5 ? -1 : 1, on = (u, v) => laid([[u * flip, v]], x, y, turn)[0], stands = (kind, u, v, wide, deep, more, own = {}) => raise(kind, lotAt(...on(u, v), wide, deep, turn + more), { cover, seed: Math.floor(r() * 1e9), ...own })
  const yard = laid(box(0, 0, w, d), x, y, turn), half = w / 2, low = d / 2, ring = [on(0.3, low), on(half, low), on(half, -low), on(-half, -low), on(-half, low), on(-0.3, low)]
  const house = stands('house', -w * 0.24, -d * 0.24, Math.min(1.5, w * 0.42), 0.78, 0, { roof: 'hipped' }), barn = stands('barn', w * 0.29, -d * 0.02, Math.min(1.05, w * 0.3), Math.min(1.8, d * 0.64), 0), shed = stands('shed', -w * 0.36, d * 0.2, 0.52, 0.66, -90 * flip)
  const midden = on(w * 0.02, d * 0.02)
  return Object.assign(together(
    part({ ground: face(yard, '#d8c79c', 0) + face(round(...midden, 0.2, 0.15, 10), '#8a6c46', 0.8, '#5b461f'), clear: [{ area: yard }] }),
    house, barn, shed, haystack(...on(w * 0.06, -d * 0.36), 0.17), haystack(...on(w * 0.1, d * 0.3), 0.14), tree(...on(-w * 0.44, -d * 0.44), 0.24), tree(...on(-w * 0.08, d * 0.28), 0.17, { kind: 'fruit' }), fenced && fence(ring),
  ), { yard, buildings: [house, barn, shed] })
}

// A windmill about x, y, with its sails spread. turn is how far round they are.
export function windmill(x, y, { size = 0.5, turn = 24, cover = 'shingle' } = {}) {
  const base = round(x, y, size * 0.55, undefined, 8), hub = [x - size * 0.1, y + size * 0.16]
  let sails = ''
  for (let i = 0; i < 4; i++) {
    const on = (list) => laid(list, ...hub, turn + i * 90), [tip] = on([[size * 1.35, 0]]), cloth = on([[size * 0.24, 0], [size * 1.32, 0], [size * 1.32, size * 0.26], [size * 0.24, size * 0.2]])
    let bars = ''
    for (let k = 1; k < 6; k++) { const [p, q] = on([[size * (0.24 + k * 0.18), 0], [size * (0.24 + k * 0.18), size * 0.24]]); bars += `M${at(p)}L${at(q)}` }
    sails += face(cloth, '#f1e7cc', 1) + `<path d="${bars}" fill="none" stroke="${INK}" stroke-width=".7"/><path d="M${at(hub)}L${at(tip)}" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`
  }
  const spread = Array.from({ length: 4 }, (_, i) => laid([[size * 0.24, 0], [size * 1.32, 0], [size * 1.32, size * 0.26], [size * 0.24, size * 0.2]], ...hub, turn + i * 90).map(([u, v]) => [u + size * 0.3, v + size * 0.42]))
  return part({ marks: [{ x, y: y + size * 0.6, w: size * 2, h: size * 2, svg: face(round(x, y, size * 0.72, undefined, 14), '#cbbf9f', 1.3) + face(base, '#e6dcc2', 1.2) + cone(x, y, size * 0.46, { cover, sides: 8 }) + sails + face(round(...hub, size * 0.09, undefined, 8), '#5b4226', 1), shade: shadeOf([base], 0.7) + shadeOf(spread, 0) }], clear: [{ x, y, r: size * 1.1, of: { name: 'a windmill' } }] })
}
// A watermill about x, y, with its wheel in the stream along its eastern side
// until it is turned.
export function watermill(x, y, { turn = 0, w = 1, d = 1.3, cover = 'shingle', seed = seedAt(x, y) } = {}) {
  const on = (list) => laid(list, x, y, turn), house = raise('house', lotAt(x, y, w, d, turn), { cover, seed }), out = w / 2 + 0.11, wheel = on([[out - 0.09, -0.36], [out + 0.09, -0.36], [out + 0.09, 0.36], [out - 0.09, 0.36]])
  let paddles = ''
  for (let v = -0.32; v < 0.35; v += 0.08) { const [p, q] = on([[out - 0.09, v], [out + 0.09, v]]); paddles += `M${at(p)}L${at(q)}` }
  const [axle, hub] = on([[w / 2 - 0.02, 0], [out + 0.13, 0]])
  return Object.assign(together(house, part({ marks: [{ x, y: Math.max(...house.outline.map((p) => p[1])) + 0.01, w: 0.3, h: 0.7, svg: `<path d="M${at(axle)}L${at(hub)}" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>` + face(wheel, '#a47c50', 1.4) + `<path d="${paddles}" fill="none" stroke="${INK}" stroke-width="1.2"/>`, shade: shadeOf([wheel], 0.14) }] })), { outline: house.outline, wings: house.wings, kind: 'watermill', front: house.front, door: house.door })
}

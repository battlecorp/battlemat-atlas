// Where people live, or did: dwellings, strongholds and older things. Each is
// drawn with its foot at x, y, and size is about how tall it is, in cells.
import { INK, pt, f, quill, flick, blot } from '../ink/pen.mjs'
import { rng } from '../core/random.mjs'
import { part, stand, standing, sketch, together, named, LAND } from './part.mjs'
import { seedAt } from './geometry.mjs'
import { label, HANDS } from './lettering.mjs'

// ---- Dwellings ------------------------------------------------------------
// The mark of a place too small to draw. ring puts a circle round it.
export const dot = (x, y, r = 0.08, { ring = false, ink = INK } = {}) => part({
  ways: (ring ? `<circle cx="${f(pt(x, y)[0])}" cy="${f(pt(x, y)[1])}" r="${f(r * 92)}" fill="${LAND}" stroke="${ink}" stroke-width="1.4"/>` : '') + blot(x, y, r, { ink }),
  clear: [{ x, y, r: r * 3, of: { name: 'a dot' } }],
})
const hut = (x, y, size, { ink = INK, seed = 1, flip = false } = {}) => {
  const d = sketch(x, y, size, { ink, seed }), k = flip ? -1 : 1, m = (points) => points.map(([u, v]) => [u * k, v])
  // The gable, the long side, and the roof over it.
  return d.face(m([[-0.5, 0], [-0.5, 0.4], [-0.3, 0.8], [-0.1, 0.4], [-0.1, 0]])) + d.face(m([[-0.1, 0], [-0.1, 0.4], [0.5, 0.4], [0.5, 0]])) +
    d.face(m([[-0.3, 0.8], [0.34, 0.8], [0.56, 0.38], [-0.08, 0.38]])) + d.shade(...m([[-0.22, 0.78], [0.34, 0.78], [0, 0.4], [0.52, 0.42]]), Math.max(3, Math.round(size * 12))) + d.dark(m([[-0.36, 0], [-0.36, 0.25], [-0.24, 0.25], [-0.24, 0]]))
}
export const house = (x, y, size = 0.45, o) => stand(x, y, size * 1.1, size * 0.85, hut(x, y, size, o))
const roofs = (x, y, size, places, { ink, seed = seedAt(x, y) } = {}) => {
  const r = rng(seed)
  return places.map(([u, v, k]) => ({ y: y - v * size, svg: hut(x + u * size, y - v * size, size * k * (0.92 + r() * 0.16), { ink, seed: Math.floor(r() * 1e6), flip: r() < 0.4 }) }))
}
export const village = (x, y, size = 0.7, o) => stand(x, y, size * 1.5, size * 0.95, standing(roofs(x, y, size, [[-0.42, 0, 0.5], [0.4, 0.05, 0.46], [0.02, 0.36, 0.5]], o)))
export function town(x, y, size = 1, { ink = INK, seed = seedAt(x, y) } = {}) {
  const d = sketch(x, y, size, { ink, seed })
  // A hall in the midst, with a spire.
  const hall = d.face([[-0.12, 0.3], [-0.12, 0.72], [0.1, 0.72], [0.1, 0.3]]) + d.face([[-0.16, 0.7], [-0.01, 1.18], [0.14, 0.7]]) + d.shade([0, 1.12], [0.1, 0.76], [0, 0.72], [0.1, 0.72], 3) + d.shade([0.1, 0.68], [0.1, 0.34], [0.02, 0.66], [0.02, 0.32], 4)
  return stand(x, y, size * 1.7, size * 1.1, standing([...roofs(x, y, size, [[-0.62, 0.16, 0.36], [0.58, 0.2, 0.36], [-0.34, 0.42, 0.32], [0.36, 0.46, 0.32], [-0.3, 0, 0.4], [0.24, 0.02, 0.4], [0.72, -0.02, 0.32]], { ink, seed }), { y: y - 0.3 * size, svg: hall }]))
}

// ---- Strongholds ----------------------------------------------------------
// A tower's shaft and its battlements, from its foot at u, v.
function shaft(d, u, v, w, h, { roof = false, slit = true } = {}) {
  const a = w / 2, top = v + h, cap = a * 1.32, lip = Math.min(0.09, h * 0.16)
  let s = d.face([[u - a, v], [u - a * 0.86, top], [u + a * 0.86, top], [u + a, v]]) + d.shade([u + a * 0.88, top], [u + a, v + h * 0.06], [u + a * 0.12, top - h * 0.03], [u + a * 0.2, v], Math.max(4, Math.round(h * 13)))
  if (roof) s += d.face([[u - cap, top - lip * 0.3], [u, top + w * 1.5], [u + cap, top - lip * 0.3]]) + d.shade([u + cap * 0.1, top + w * 1.3], [u + cap * 0.8, top + lip * 0.4], [u + cap * 0.05, top], [u + cap * 0.6, top], 4)
  else {
    // Three merlons on a lip that stands out from the wall.
    const m = cap / 2.5, up = top + lip * 1.1, teeth = [[u - cap, top - lip * 0.6]]
    for (let i = 0; i < 3; i++) teeth.push([u - cap + i * 2 * m, up], [u - cap + (i * 2 + 1) * m, up], ...(i < 2 ? [[u - cap + (i * 2 + 1) * m, up - lip * 0.8], [u - cap + (i * 2 + 2) * m, up - lip * 0.8]] : []))
    s += d.face([...teeth, [u + cap, top - lip * 0.6]])
  }
  return s + (slit ? d.line([[u - a * 0.3, v + h * 0.55], [u - a * 0.3, v + h * 0.68]], 1.5) : '')
}
export function tower(x, y, size = 1.1, { ink = INK, seed = seedAt(x, y), roof = false } = {}) {
  const d = sketch(x, y, size, { ink, seed })
  // It stands on a knuckle of rock.
  return stand(x, y, size * 0.5, size, d.face([[-0.3, 0], [-0.2, 0.1], [-0.13, 0.13], [0.14, 0.13], [0.22, 0.07], [0.32, 0]]) + d.shade([0.12, 0.12], [0.26, 0.05], [0.14, 0.01], [0.3, 0], 4) + shaft(d, 0, 0.09, 0.26, roof ? 0.6 : 0.78, { roof }))
}
export function keep(x, y, size = 1, { ink = INK, seed = seedAt(x, y) } = {}) {
  const d = sketch(x, y, size, { ink, seed }), wall = [[-0.5, 0.02], [-0.5, 0.36]]
  for (let i = 0; i < 6; i++) wall.push([-0.5 + i / 6 + 0.02, 0.44], [-0.5 + (i + 0.55) / 6, 0.44], [-0.5 + (i + 0.55) / 6, 0.37], [-0.5 + (i + 1) / 6, 0.37])
  return stand(x, y, size * 1.3, size, shaft(d, 0.04, 0.3, 0.36, 0.58) + d.face([...wall, [0.5, 0.02]]) + d.dark([[-0.09, 0.02], [-0.09, 0.2], [0, 0.29], [0.09, 0.2], [0.09, 0.02]]) + shaft(d, -0.5, 0, 0.26, 0.54) + shaft(d, 0.5, 0, 0.26, 0.54))
}
export function city(x, y, size = 1.5, { ink = INK, seed = seedAt(x, y) } = {}) {
  const d = sketch(x, y, size, { ink, seed }), front = [], back = []
  for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 - i / 12); front.push([Math.cos(a) * 0.62, 0.2 - Math.sin(a) * 0.17]); back.push([Math.cos(a) * 0.62, 0.36 - Math.sin(a) * 0.17]) }
  let wall = d.face([...front, ...[...back].reverse()])
  for (let i = 1; i < 24; i++) { const a = Math.PI * (1 - i / 24), u = Math.cos(a) * 0.62, v = 0.36 - Math.sin(a) * 0.17; wall += d.line([[u, v], [u, v + 0.035]], 1.6) }
  const inner = standing(roofs(x, y - size * 0.2, size, [[-0.4, 0.06, 0.2], [0.42, 0.06, 0.2], [-0.22, 0.13, 0.2], [0.26, 0.14, 0.2], [-0.44, 0.17, 0.17], [0.45, 0.18, 0.17], [-0.16, 0.0, 0.2], [0.2, 0.0, 0.2]], { ink, seed }))
  return stand(x, y, size * 1.5, size * 1.1, shaft(d, 0.24, 0.42, 0.11, 0.3, { roof: true }) + shaft(d, -0.26, 0.42, 0.11, 0.26, { roof: true }) + shaft(d, 0, 0.4, 0.17, 0.5, { roof: true }) + inner + wall +
    shaft(d, -0.62, 0.14, 0.15, 0.32, { slit: false }) + shaft(d, 0.62, 0.14, 0.15, 0.32, { slit: false }) + shaft(d, -0.17, 0.01, 0.12, 0.28, { slit: false }) + shaft(d, 0.17, 0.01, 0.12, 0.28, { slit: false }) + d.dark([[-0.07, 0.03], [-0.07, 0.13], [0, 0.18], [0.07, 0.13], [0.07, 0.03]]))
}

// ---- What is left of others -----------------------------------------------
export function ruin(x, y, size = 0.8, { ink = INK, seed = seedAt(x, y) } = {}) {
  const d = sketch(x, y, size, { ink, seed })
  return stand(x, y, size * 1.3, size * 0.95,
    d.face([[-0.34, 0], [-0.32, 0.62], [-0.25, 0.7], [-0.2, 0.58], [-0.12, 0.82], [-0.04, 0.94], [0, 0.7], [0.06, 0.6], [0.09, 0]]) + d.shade([0.03, 0.62], [0.09, 0.06], [-0.1, 0.55], [-0.06, 0], 8) + d.dark([[-0.24, 0.3], [-0.24, 0.42], [-0.2, 0.46], [-0.16, 0.42], [-0.16, 0.3]]) +
    d.face([[0.24, 0], [0.24, 0.3], [0.3, 0.36], [0.36, 0.24], [0.46, 0.2], [0.5, 0.08], [0.58, 0]]) + d.shade([0.36, 0.22], [0.54, 0.05], [0.32, 0.04], [0.46, 0], 4) + d.face([[-0.6, 0], [-0.58, 0.1], [-0.48, 0.12], [-0.44, 0]]) + d.face([[0.12, -0.06], [0.14, 0.03], [0.22, 0.02], [0.22, -0.06]]))
}
// Standing stones, in a ring.
export function stones(x, y, size = 0.7, { ink = INK, seed = seedAt(x, y), count = 9 } = {}) {
  const r = rng(seed), d = sketch(x, y, size, { ink, seed }), ring = []
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.2, u = Math.cos(a) * 0.72, v = 0.26 + Math.sin(a) * 0.26, h = 0.3 + r() * 0.14, w = 0.075 + r() * 0.03, lean = (r() - 0.5) * 0.06
    ring.push({ x: 0, y: -v, svg: d.face([[u - w, v], [u - w * 0.8 + lean, v + h * 0.94], [u + w * 0.5 + lean, v + h], [u + w, v]]) + d.shade([u + w * 0.6 + lean, v + h * 0.9], [u + w, v + 0.04], [u + lean, v + h * 0.8], [u + w * 0.2, v], 4) })
  }
  return stand(x, y, size * 1.6, size * 0.9, standing(ring))
}
// A grave-mound, with a door.
export function barrow(x, y, size = 0.7, { ink = INK, seed = seedAt(x, y) } = {}) {
  const d = sketch(x, y, size, { ink, seed }), top = []
  for (let i = 0; i <= 14; i++) { const t = i / 14; top.push([-0.8 + 1.6 * t, 0.62 * Math.sin(Math.PI * t) ** 0.7]) }
  let grass = ''
  for (let i = 0; i < 9; i++) { const t = 0.5 + i * 0.05, [u, v] = top[Math.min(13, Math.round(t * 14))]; grass += d.shade([u, v * 0.95], [u, v * 0.95], [u + (t - 0.4) * 0.3, v * 0.42], [u + (t - 0.4) * 0.3, v * 0.42], 1) }
  return stand(x, y, size * 1.6, size * 0.65, d.face(top) + grass + d.face([[-0.24, 0], [-0.24, 0.3], [-0.29, 0.3], [-0.29, 0.38], [0.13, 0.38], [0.13, 0.3], [0.08, 0.3], [0.08, 0]]) + d.dark([[-0.17, 0], [-0.17, 0.29], [0.01, 0.29], [0.01, 0]]))
}
// The mouth of a cave. mine props it with timber.
export function cave(x, y, size = 0.8, { ink = INK, seed = seedAt(x, y), mine = false } = {}) {
  const d = sketch(x, y, size, { ink, seed })
  return stand(x, y, size * 1.4, size * 0.85, d.face([[-0.7, 0], [-0.6, 0.24], [-0.42, 0.36], [-0.36, 0.6], [-0.14, 0.8], [0.12, 0.74], [0.3, 0.56], [0.36, 0.36], [0.56, 0.22], [0.7, 0]]) + d.shade([0.12, 0.72], [0.6, 0.14], [0.26, 0.4], [0.62, 0.02], 8) +
    d.dark([[-0.26, 0], [-0.25, 0.28], [-0.14, 0.44], [0.04, 0.46], [0.16, 0.3], [0.18, 0]]) + (mine ? d.face([[-0.31, 0], [-0.31, 0.42], [-0.23, 0.42], [-0.23, 0]]) + d.face([[0.13, 0], [0.13, 0.42], [0.21, 0.42], [0.21, 0]]) + d.face([[-0.36, 0.4], [-0.36, 0.49], [0.26, 0.49], [0.26, 0.4]]) : ''))
}

// ---- For a season ---------------------------------------------------------
export function camp(x, y, size = 0.6, { ink = INK, seed = seedAt(x, y) } = {}) {
  const d = sketch(x, y, size, { ink, seed })
  const tent = (u, v, k) => d.face([[u - 0.4 * k, v], [u - 0.05 * k, v + 0.75 * k], [u + 0.42 * k, v]]) + d.face([[u - 0.05 * k, v + 0.75 * k], [u + 0.1 * k, v], [u + 0.42 * k, v]]) + d.shade([u, v + 0.62 * k], [u + 0.36 * k, v + 0.08 * k], [u + 0.08 * k, v + 0.1 * k], [u + 0.18 * k, v], 5) + d.line([[u - 0.05 * k, v + 0.75 * k], [u - 0.05 * k, v + 0.92 * k]])
  return stand(x, y, size * 1.6, size, tent(0.05, 0.3, 0.85) + tent(-0.45, 0.02, 0.9) + tent(0.45, 0, 0.95))
}
// A beacon, lit.
export function beacon(x, y, size = 0.8, { ink = INK, seed = seedAt(x, y), fire = ink } = {}) {
  const d = sketch(x, y, size, { ink, seed })
  let flame = quill([[-0.1, 0.52], [-0.13, 0.66], [-0.04, 0.78], [-0.05, 0.94]].map(d.at), [2.4, 3.6, 0.4]) + quill([[0.02, 0.52], [0.07, 0.7], [0.01, 0.84], [0.05, 1.02]].map(d.at), [2.6, 4, 0.4]) + quill([[0.11, 0.52], [0.16, 0.62], [0.11, 0.72], [0.15, 0.82]].map(d.at), [2, 2.8, 0.4])
  for (let i = 0; i < 5; i++) { const a = Math.PI * (0.12 + i * 0.19); flame += flick(d.at([Math.cos(a) * 0.36, 0.72 + Math.sin(a) * 0.38]), d.at([Math.cos(a) * 0.52, 0.72 + Math.sin(a) * 0.54]), 1.4) }
  return stand(x, y, size * 0.8, size, d.line([[-0.2, 0], [0.06, 0.42]]) + d.line([[0.22, 0], [-0.04, 0.42]]) + d.line([[0.01, 0], [0.01, 0.42]]) + d.face([[-0.16, 0.5], [-0.1, 0.38], [0.12, 0.38], [0.18, 0.5]]) + `<path d="${flame}" fill="${fire}"/>`)
}
export function mill(x, y, size = 0.9, { ink = INK, seed = seedAt(x, y) } = {}) {
  const d = sketch(x, y, size, { ink, seed }), hub = [0, 0.62]
  let sails = ''
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * (0.2 + i / 2), u = Math.cos(a), v = Math.sin(a), on = (along, off) => [hub[0] + u * along - v * off, hub[1] + v * along + u * off]
    sails += d.line([hub, on(0.44, 0)], 1.1) + d.line([on(0.12, 0), on(0.12, 0.1), on(0.44, 0.1), on(0.44, 0)], 0.75) + d.line([on(0.23, 0), on(0.23, 0.1)], 0.6) + d.line([on(0.34, 0), on(0.34, 0.1)], 0.6)
  }
  return stand(x, y, size * 0.8, size, d.face([[-0.2, 0], [-0.13, 0.56], [0.13, 0.56], [0.2, 0]]) + d.shade([0.12, 0.54], [0.19, 0.03], [0.02, 0.5], [0.04, 0], 8) + d.face([[-0.17, 0.55], [0, 0.78], [0.17, 0.55]]) + d.dark([[-0.06, 0], [-0.06, 0.15], [0.03, 0.15], [0.03, 0]]) + sails)
}

// ---- With its name --------------------------------------------------------
// A symbol, any function of x, y and a size, with its name beside it. side is
// where the name stands: 'e', 'w', 'n', 's' or a corner such as 'ne'. size is
// the symbol's, and letters the size of the name's. The rest of the options are
// the label's, but for `with`, which are the symbol's own.
export function place(symbol, x, y, name, { size, side = 'e', gap = 0.12, kind = 'town', letters, with: own, ...hand } = {}) {
  const drawn = symbol(x, y, size, own)
  if (!name) return drawn
  const mark = drawn.marks?.[0] ?? { w: 0.3, h: 0.15 }, low = drawn.marks ? 0 : 0.15, em = letters ?? HANDS[kind]?.size ?? 0.4, rows = name.split('\n').length - 1
  const across = side.includes('e') ? 1 : side.includes('w') ? -1 : 0, up = side.includes('n') ? 1 : side.includes('s') ? -1 : 0
  const nx = x + across * (mark.w / 2 + gap) * (up ? 0.8 : 1), ny = up > 0 ? y - mark.h - gap - em * 0.15 - rows * em * 1.12 : up < 0 ? y + low + gap + em * 0.72 : y + low - (mark.h + low) / 2 + em * 0.27 - (rows * em * 1.12) / 2
  return named(together(drawn, label(name, [nx, ny], { kind, anchor: across > 0 ? 'start' : across < 0 ? 'end' : 'middle', ...(letters && { size: letters }), ...hand })), `"${name.replaceAll('\n', ' ')}"`)
}

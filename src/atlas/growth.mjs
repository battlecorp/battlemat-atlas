// What grows on the land, and what will not: trees and woods, marsh, grass,
// sand, stones and ploughland. A wood is its trees, each drawn over those
// behind it, so that it shows crowns all through and trunks along its near side.
import { INK, hash, noise, pt, f, quill, flick } from '../ink/pen.mjs'
import { rng } from '../core/random.mjs'
import { part, stand, strewn, together, LAND } from './part.mjs'
import { mix, seedAt, trace, ragged, rounded, scatter, nearest, bounds } from './geometry.mjs'
import { wash } from './ways.mjs'

const leaf = (d, ink, w = 1.15) => `<path d="${d}" fill="${LAND}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"/>`
const fill = (d, ink) => `<path d="${d}" fill="${ink}"/>`

// ---- Trees ----------------------------------------------------------------
// A crown of leaf round cx, cy: one lobe after another.
function crown(cx, cy, rx, ry, lobes, r, out = 1.42) {
  const turn = r() * 0.9, at = Array.from({ length: lobes }, (_, i) => turn + ((i + (r() - 0.5) * 0.4) / lobes) * Math.PI * 2)
  const edge = (a, k) => pt(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k).map(f).join(' ')
  return `M${edge(at[0], 0.86)}${at.map((a, i) => { const b = at[i + 1] ?? at[0] + Math.PI * 2; return `Q${edge((a + b) / 2, out * (0.94 + r() * 0.12))} ${edge(b, 0.86)}` }).join('')}Z`
}
const round = (cx, cy, rx, ry, a) => [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]
// Each kind draws a tree s tall with its foot at x, y, and says how wide it is
// for its height.
const KINDS = {
  oak: { wide: 0.78, draw(x, y, s, r, ink) {
    const rx = s * (0.34 + r() * 0.05), ry = s * (0.3 + r() * 0.05), cy = y - s * 0.64
    const trunk = flick([x, y + s * 0.01], [x + s * 0.015, y - s * 0.4], s * 5.2) + flick([x, y], [x + s * 0.07, y + s * 0.02], s * 2.4), strokes = s < 0.45 ? 2 : 4
    let shade = ''
    for (let i = 0; i < strokes; i++) { const a = -0.35 + (i * 1.7) / strokes + r() * 0.25; shade += flick(round(x, cy, rx * 0.84, ry * 0.84, a), round(x, cy, rx * 0.5, ry * 0.62, a + 0.85), 1.3, -0.25) }
    return fill(trunk, ink) + leaf(crown(x, cy, rx, ry, 6 + Math.floor(r() * 3), r), ink) + fill(shade, ink)
  } },
  // A domed head on a clear stem.
  beech: { wide: 0.7, draw(x, y, s, r, ink) {
    const half = s * (0.32 + r() * 0.05), base = y - s * 0.42, top = y - s * (0.96 + r() * 0.08), lean = (r() - 0.5) * s * 0.1, p = (a, b) => pt(a, b).map(f).join(' ')
    const head = `M${p(x - half, base)}C${p(x - half * 1.15, y - s * 0.75)} ${p(x - half * 0.5 + lean, top)} ${p(x + lean, top)}C${p(x + half * 0.6 + lean, top)} ${p(x + half * 1.15, y - s * 0.75)} ${p(x + half, base)}Q${p(x + half * 0.5, base + s * 0.1)} ${p(x + s * 0.05, base + s * 0.02)}Q${p(x - half * 0.5, base + s * 0.1)} ${p(x - half, base)}Z`
    let d = flick([x, y], [x, base - s * 0.12], s * 4.4, 0), shade = ''
    for (let i = 0; i < 4; i++) { const t = i / 4; shade += flick([x + half * (0.5 + t * 0.34), y - s * (0.86 - t * 0.3)], [x + half * (0.42 + t * 0.3), y - s * (0.66 - t * 0.2)], 1.2, -0.12) }
    return fill(d, ink) + leaf(head, ink) + fill(shade, ink)
  } },
  fir: { wide: 0.5, draw(x, y, s, r, ink) {
    const tiers = s < 0.5 ? 3 : 4, half = s * 0.24, top = [x + (r() - 0.5) * s * 0.05, y - s], left = [], right = []
    for (let i = 1; i <= tiers; i++) {
      const t = i / tiers, level = y - s + s * 0.87 * t, reach = half * (0.3 + 0.7 * t)
      for (const [side, list] of [[-1, left], [1, right]]) { list.push([x + side * reach * (0.92 + r() * 0.16), level + s * 0.015]); if (i < tiers) list.push([x + side * reach * 0.48, level - s * 0.03]) }
    }
    let d = ''
    for (let i = 0; i < tiers * 2 - 1; i++) { const t = 0.2 + (i * 0.74) / (tiers * 2 - 1), level = y - s + s * 0.87 * t; d += flick([x + half * 0.02, level], [x + half * (0.25 + 0.7 * t) * 0.95, level + s * 0.035], 1.5, 0.05) }
    return fill(flick([x, y - s * 0.16], [x, y + s * 0.02], s * 3.4), ink) + leaf(trace([top, ...right, ...left.reverse()], true), ink, 1.05) + fill(d, ink)
  } },
  poplar: { wide: 0.34, draw(x, y, s, r, ink) {
    const half = s * (0.13 + r() * 0.03), p = (a, b) => pt(a, b).map(f).join(' '), base = y - s * 0.16
    let d = ''
    for (let i = 0; i < 5; i++) { const level = y - s * (0.82 - i * 0.14); d += flick([x + half * 0.8, level - s * 0.03], [x + half * 0.05, level + s * 0.05], 1.2, 0.1) }
    return fill(flick([x, y], [x, y - s * 0.3], s * 3.2), ink) + leaf(`M${p(x, y - s)}C${p(x + half * 1.3, y - s * 0.7)} ${p(x + half * 1.5, y - s * 0.3)} ${p(x + half * 0.3, base)}Q${p(x, base + s * 0.02)} ${p(x - half * 0.3, base)}C${p(x - half * 1.5, y - s * 0.3)} ${p(x - half * 1.3, y - s * 0.7)} ${p(x, y - s)}Z`, ink) + fill(d, ink)
  } },
  // Boughs that spring up and fall, in three clumps, one before another.
  willow: { wide: 1, draw(x, y, s, r, ink) {
    const clump = (cx, top, wide, foot, count) => {
      let boughs = ''
      const edge = []
      for (let i = 0; i < count; i++) {
        const u = (i / (count - 1)) * 2 - 1 + (r() - 0.5) * 0.12, low = foot + (r() - 0.35) * s * 0.16, bough = []
        for (let k = 0; k <= 5; k++) { const t = k / 5; bough.push([cx + u * wide * Math.sin((Math.PI / 2) * Math.min(1, t * 1.5)) + (r() - 0.5) * s * 0.015, top + (low - top) * t ** 1.6]) }
        edge.push(bough); boughs += quill(bough, [0.8, u > 0.1 ? 1.9 : 1.2, 0.4])
      }
      return `<path d="${trace([...edge[0], ...edge.at(-1).reverse()], true)}" fill="${LAND}"/>` + fill(boughs, ink)
    }
    return fill(quill([[x + s * 0.03, y], [x - s * 0.02, y - s * 0.25], [x + s * 0.02, y - s * 0.6]], [s * 6, s * 3.6, s * 2]), ink) +
      clump(x + s * 0.03, y - s, s * 0.27, y - s * 0.42, 6) + clump(x - s * 0.22, y - s * 0.84, s * 0.25, y - s * 0.16, 6) + clump(x + s * 0.24, y - s * 0.8, s * 0.24, y - s * 0.18, 6)
  } },
  palm: { wide: 0.8, draw(x, y, s, r, ink) {
    const lean = (r() - 0.5) * s * 0.5, head = [x + lean, y - s * 0.86]
    let d = quill([[x, y], [x + lean * 0.3, y - s * 0.4], head], [s * 4, s * 2])
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.02 + (i / 6) * 0.96), long = s * (0.34 + r() * 0.08), end = [head[0] + Math.cos(a) * long, head[1] + Math.sin(a) * long * 0.5 + Math.abs(Math.cos(a)) * s * 0.16]; d += flick(head, end, 2.4, Math.cos(a) < 0 ? -0.22 : 0.22) }
    return fill(d, ink)
  } },
  // Bare boughs.
  dead: { wide: 0.6, draw(x, y, s, r, ink) {
    const lean = (r() - 0.5) * 0.24 * s, top = [x + lean, y - s]
    let d = quill([[x, y], mix([x, y], top, 0.5), top], [s * 5, s * 3, 0.5])
    for (let i = 0; i < 5; i++) {
      const a = mix([x, y], top, 0.36 + i * 0.13), side = i % 2 ? 1 : -1, long = s * (0.34 - i * 0.045) * (0.8 + r() * 0.4), b = [a[0] + side * long * 0.8, a[1] - long * 0.75]
      d += flick(a, b, s * 2.6, side * 0.16) + flick(mix(a, b, 0.55), [mix(a, b, 0.55)[0] + side * long * 0.1, a[1] - long * 0.95], s * 1.6, 0)
    }
    return fill(d, ink)
  } },
}

// A tree with its foot at x, y. kind is oak, beech, fir, poplar, willow, palm
// or dead.
export function tree(x, y, size = 0.7, { kind = 'oak', seed = seedAt(x, y), ink = INK } = {}) {
  if (!KINDS[kind]) throw new Error(`there is no such tree as ${kind}: choose from ${Object.keys(KINDS).join(', ')}`)
  const { wide, draw } = KINDS[kind], r = rng(seed)
  return stand(x, y, size * wide, size, draw(x, y, size, r, ink))
}
// A wood over an area. Given a list of kinds, it has stands of each. tint
// washes it with a colour (see `wash`). The outline of a wood, or of anything
// else that grows or lies about, can be a few corners, which are rounded off.
export function forest(outline, { kind = 'oak', size = 0.62, gap = size * 0.72, seed = 1, ink, tint } = {}) {
  const kinds = [kind].flat(), area = rounded(outline)
  const trees = strewn(scatter(area, gap, { squash: 0.72, seed }).map(([x, y]) => {
    const drift = noise(x / 2.4, y / 2.4, seed + 20) * 1.5 - 0.25 + (hash(Math.round(x * 30), Math.round(y * 30), seed) - 0.5) * 0.3
    const which = Math.max(0, Math.min(kinds.length - 1, Math.floor(drift * kinds.length)))
    return tree(x, y, size * (0.84 + hash(Math.round(x * 40), Math.round(y * 40), seed) * 0.32), { kind: kinds[which], seed: seedAt(x, y, seed), ink })
  }))
  // The trees stand up from their feet, and so does the colour.
  return tint ? together(trees, wash(area.map(([x, y]) => [x, y - size * 0.45]), tint, { strength: 0.32, seed })) : trees
}

// ---- Low growth and bare ground -------------------------------------------
// A tuft of grass or sedge.
export function tuft(x, y, size = 0.3, { seed = seedAt(x, y), ink = INK } = {}) {
  const r = rng(seed), blades = 4 + Math.floor(r() * 2)
  let d = ''
  for (let i = 0; i < blades; i++) { const t = i / (blades - 1) - 0.5; d += flick([x + t * size * 0.35, y], [x + t * size * 1.25, y - size * (1 - Math.abs(t) * 0.9) * (0.8 + r() * 0.35)], 1.4, t * 0.3) }
  return stand(x, y, size, size, fill(d, ink))
}
export const grass = (area, { size = 0.22, gap = 1, seed = 1, ink } = {}) => strewn(scatter(rounded(area), gap, { squash: 0.8, seed, stray: 0.9 }).map(([x, y]) => tuft(x, y, size * (0.8 + hash(Math.round(x * 20), Math.round(y * 20), seed) * 0.5), { seed: seedAt(x, y, seed), ink })))
// Marsh: sedge, with still water lying between.
export const marsh = (area, { size = 0.3, gap = 0.62, seed = 1, ink = INK } = {}) => strewn(scatter(rounded(area), gap, { squash: 0.62, seed, stray: 0.75 }).map(([x, y]) => {
  const luck = (k) => hash(Math.round(x * 25), Math.round(y * 25), seed + k), long = gap * (0.35 + luck(1) * 0.55)
  const pool = fill(quill([[x - long / 2, y + 0.02], [x, y + 0.035], [x + long / 2, y + 0.02]], [0.4, 1.3, 0.4]) + (luck(2) < 0.6 ? quill([[x - long * 0.2, y + 0.1], [x + long * 0.45, y + 0.1]], [0.4, 1.1]) : ''), ink)
  return luck(3) < 0.62 ? stand(x, y, size, size, pool + tuft(x, y, size * (0.8 + luck(4) * 0.4), { seed: seedAt(x, y, seed), ink })) : stand(x, y, long, 0.1, pool)
}))
// Sand, heaped by the wind, with grains on the lee side of each heap.
export const dunes = (area, { size = 1, gap = size * 0.95, seed = 1, ink = INK } = {}) => strewn(scatter(rounded(area), gap, { squash: 0.5, seed, stray: 0.8 }).map(([x, y]) => {
  const r = rng(seedAt(x, y, seed)), w = size * (0.6 + r() * 0.5), h = w * 0.17, top = []
  for (let i = 0; i <= 8; i++) { const t = i / 8; top.push([x - w / 2 + w * t, y - h * Math.sin(Math.PI * t ** 0.8)]) }
  let grains = ''
  for (let i = 0; i < 12 * size; i++) { const t = 0.4 + r() * 0.55, [gx, gy] = pt(x - w / 2 + w * t, y - h * Math.sin(Math.PI * t ** 0.8) * r() * 0.85 + 0.02); grains += `M${f(gx)} ${f(gy)}h.1` }
  return stand(x, y, w, h, fill(quill(top, [0.4, 1.5, 0.5]), ink) + `<path d="${grains}" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>`)
}))
// Stony waste: pebbles and dust.
export const waste = (area, { gap = 0.42, seed = 1, ink = INK } = {}) => strewn(scatter(rounded(area), gap, { squash: 0.9, seed, stray: 1 }).map(([x, y]) => {
  const r = rng(seedAt(x, y, seed))
  let dust = '', stones = ''
  for (let i = 0; i < 4; i++) dust += `M${pt(x + (r() - 0.5) * gap * 0.9, y + (r() - 0.5) * gap * 0.7).map(f).join(' ')}h.1`
  if (r() < 0.36) { const s = 0.04 + r() * 0.06; stones = leaf(trace([[x - s, y], [x - s * 0.5, y - s * 1.1], [x + s * 0.6, y - s], [x + s, y]], true), ink, 1) }
  return stand(x, y, 0.1, 0.1, `<path d="${dust}" stroke="${ink}" stroke-width="1.3" stroke-linecap="round"/>${stones}`)
}))

// ---- Ploughland -----------------------------------------------------------
// An area cut in two across the way it is longest.
function halves(area, r) {
  const [left, top, right, bottom] = bounds(area), wide = right - left > bottom - top, at = 0.38 + r() * 0.24, tilt = (r() - 0.5) * 0.3
  const middle = [left + (right - left) * (wide ? at : 0.5), top + (bottom - top) * (wide ? 0.5 : at)], side = ([x, y]) => (wide ? x - middle[0] - (y - middle[1]) * tilt : y - middle[1] - (x - middle[0]) * tilt)
  const parts = [[], []]
  area.forEach((p, i) => {
    const q = area[(i + 1) % area.length], a = side(p), b = side(q)
    parts[a < 0 ? 0 : 1].push(p)
    if (a < 0 !== b < 0) { const cut = mix(p, q, a / (a - b)); parts[0].push(cut); parts[1].push(cut) }
  })
  return parts
}
const extent = (area) => Math.abs(area.reduce((sum, [x, y], i) => { const [u, v] = area[(i + 1) % area.length]; return sum + x * v - u * y }, 0) / 2)
// Fields: an area parted by hedges, and ploughed this way and that. size is
// about how many cells a field covers.
export function fields(area, { size = 0.9, seed = 1, ink = INK } = {}) {
  const r = rng(seed), plots = []
  const divide = (plot) => { if (extent(plot) < size * (0.7 + r() * 0.8)) plots.push(plot); else halves(plot, r).filter((half) => half.length > 2).forEach(divide) }
  divide(area)
  let hedges = '', furrows = ''
  for (const plot of plots) {
    // Drawn in a little, so that a lane is left between one field and the next.
    const cx = plot.reduce((sum, p) => sum + p[0], 0) / plot.length, cy = plot.reduce((sum, p) => sum + p[1], 0) / plot.length
    const edge = ragged(plot.map((p) => { const off = Math.hypot(p[0] - cx, p[1] - cy) || 1; return mix(p, [cx, cy], Math.min(0.4, 0.05 / off)) }), { closed: true, rough: 0.16, step: 0.2, seed })
    hedges += trace(edge, true)
    if (r() < 0.22) continue
    // Where each furrow, a line at a slant, comes to the hedge on either side.
    const a = r() < 0.5 ? 0.12 + r() * 0.3 : 1.4 + r() * 0.35, ux = Math.cos(a), uy = Math.sin(a), gap = 0.085 + r() * 0.05
    const across = edge.map(([x, y]) => x * -uy + y * ux), low = Math.min(...across), high = Math.max(...across)
    for (let c = low + gap; c < high - gap * 0.4; c += gap) {
      const cuts = []
      edge.forEach((p, i) => { const q = edge[(i + 1) % edge.length], m = across[i] - c, n = across[(i + 1) % edge.length] - c; if (m < 0 !== n < 0) cuts.push(mix(p, q, m / (m - n))) })
      const long = cuts.length === 2 ? Math.hypot(cuts[0][0] - cuts[1][0], cuts[0][1] - cuts[1][1]) : 0, off = 0.04 / long
      // One that runs along a hedge would only thicken it.
      if (long > 0.16 && nearest([...edge, edge[0]], mix(cuts[0], cuts[1], 0.5))[2] > 0.035) furrows += flick(mix(cuts[0], cuts[1], off + r() * 0.05), mix(cuts[0], cuts[1], 1 - off), 1)
    }
  }
  return part({ ground: `<path d="${hedges}" fill="none" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/><path d="${furrows}" fill="${ink}" opacity=".75"/>`, clear: [{ area }] })
}

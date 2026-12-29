// What grows in a town and round it, from above: trees and hedges, gardens and
// orchards, ploughland, and the graves behind a temple.
import { INK, pt, f, path, flick, quill, blot } from '../ink/pen.mjs'
import { rng, hash, seedAt } from '../core/random.mjs'
import { mix, course, bounds, inside, scatter, rounded } from '../core/geometry.mjs'
import { box, centre, extent, strokes, round, inset, lie, common, convex } from '../core/polygon.mjs'
import { blend } from '../core/color.mjs'
import { trace } from '../atlas/geometry.mjs'
import { part, together, strewn } from '../atlas/part.mjs'
import { shadeOf } from './buildings.mjs'

export const GREEN = { grass: '#bcc48d', yard: '#c3c68f', leaf: '#8fa45d', dark: '#64793f', light: '#b5c57e', ink: '#36431f' }
const at = ([x, y]) => pt(x, y).map(f).join(' ')
const apart = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay)
const way = ([ax, ay], [bx, by]) => Math.atan2(by - ay, bx - ax)

// ---- Trees ----------------------------------------------------------------
// An outline that goes in and out, as leaf does.
function lobed(x, y, r, lobes, luck, depth = 0.3) {
  const turn = luck() * 6.3, ring = Array.from({ length: lobes }, (_, i) => turn + ((i + (luck() - 0.5) * 0.4) / lobes) * Math.PI * 2), on = (a, k) => at([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k])
  return `M${on(ring[0], 1 - depth / 2)}${ring.map((a, i) => { const b = ring[i + 1] ?? ring[0] + Math.PI * 2; return `Q${on((a + b) / 2, (1 + depth) * (0.94 + luck() * 0.14))} ${on(b, 1 - depth / 2)}` }).join('')}Z`
}
const TREES = {
  oak: (x, y, r, luck, leaf) => `<path d="${lobed(x, y, r, 8, luck)}" fill="${blend(leaf, GREEN.dark, 0.35)}" stroke="${GREEN.ink}" stroke-width="1.1"/><path d="${lobed(x - r * 0.14, y - r * 0.16, r * 0.68, 7, luck)}" fill="${leaf}"/><path d="${lobed(x - r * 0.26, y - r * 0.3, r * 0.36, 5, luck)}" fill="${blend(leaf, GREEN.light, 0.8)}"/>` + leaves(x, y, r, luck),
  // Set out in rows, with fruit on it.
  fruit: (x, y, r, luck, leaf) => `<path d="${lobed(x, y, r, 6, luck, 0.22)}" fill="${leaf}" stroke="${GREEN.ink}" stroke-width="1"/><path d="${lobed(x - r * 0.18, y - r * 0.2, r * 0.5, 5, luck, 0.2)}" fill="${blend(leaf, GREEN.light, 0.75)}"/>` + Array.from({ length: 4 }, () => { const a = luck() * 6.3, d = luck() * r * 0.65; return blot(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.018, { ink: '#b4483a' }) }).join(''),
  fir: (x, y, r, luck, leaf) => [1, 0.68, 0.36].map((k, i) => { const n = 9, turn = luck(); return `<path d="${trace(Array.from({ length: n * 2 }, (_, j) => { const a = turn + (j / n) * Math.PI, d = r * k * (j % 2 ? 0.62 : 1.05); return [x - r * 0.05 * i + Math.cos(a) * d, y - r * 0.06 * i + Math.sin(a) * d] }), true)}" fill="${blend('#4f6b48', leaf, i * 0.32)}" stroke="${GREEN.ink}" stroke-width="${i ? 0.6 : 1}" stroke-linejoin="round"/>` }).join(''),
  // Bare, for a graveyard or a hard winter.
  bare: (x, y, r, luck) => { let d = ''; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.3 + luck() * 0.5, to = [x + Math.cos(a) * r, y + Math.sin(a) * r], m = mix([x, y], to, 0.5); d += flick([x, y], to, 1.9, 0.1) + flick(m, [m[0] + Math.cos(a + 0.7) * r * 0.42, m[1] + Math.sin(a + 0.7) * r * 0.42], 1.2) } return `<path d="${d}" fill="${INK}"/>` },
}
const leaves = (x, y, r, luck) => { let d = ''; for (let i = 0; i < 5; i++) { const a = 0.1 + luck() * 1.5, k = r * (0.5 + luck() * 0.4), p = [x + Math.cos(a) * k, y + Math.sin(a) * k]; d += flick(p, [p[0] - Math.sin(a) * r * 0.22, p[1] + Math.cos(a) * r * 0.22], 1.1, 0.25) } return `<path d="${d}" fill="${GREEN.ink}" opacity=".7"/>` }
// A tree whose crown is r cells across from its middle. kind is oak, fruit, fir
// or bare, and hue any colour for its leaves.
export function tree(x, y, r = 0.26, { kind = 'oak', hue = GREEN.leaf, seed = seedAt(x, y) } = {}) {
  if (!TREES[kind]) throw new Error(`there is no such tree as ${kind}: choose from ${Object.keys(TREES).join(', ')}`)
  const luck = rng(seed), leaf = blend(hue, luck() < 0.5 ? '#6f8a4a' : '#b0b364', luck() * 0.3)
  return part({ marks: [{ x, y: y + r * 0.3, w: r * 1.9, h: r, svg: TREES[kind](x, y, r, luck, leaf), shade: kind === 'bare' ? '' : shadeOf([round(x, y, r * 0.95, r * 0.95, 12)], r * 0.85) }], clear: [{ x, y, r: r * 0.8 }] })
}
// Trees strewn over an area. They give way to whatever is set down there.
export const trees = (area, { r = 0.26, gap = r * 2.3, kind = 'oak', hue, seed = 1, rows = false } = {}) => strewn(planted(area, gap, { seed, rows }).map(([x, y]) => tree(x, y, r * (0.8 + hash(Math.round(x * 40), Math.round(y * 40), seed) * 0.4), { kind: [kind].flat()[Math.floor(hash(Math.round(x * 30), Math.round(y * 30), seed + 1) * [kind].flat().length)], hue, seed: seedAt(x, y, seed) })))
// Places over an area, in rows along it or anyhow.
function planted(area, gap, { seed, rows }) {
  if (!rows) return scatter(rounded(area), gap, { seed })
  const [h] = lie(area), out = []
  strokes(box(...centre(area), 200, 200, 0), h, gap).forEach(([p, q], j) => { for (let t = (j % 2) * gap * 0.5, long = apart(p, q); t < long; t += gap) { const [x, y] = mix(p, q, t / long); if (inside(area, x, y)) out.push([x, y]) } })
  return out
}

// ---- Hedges and gardens -----------------------------------------------------
// A hedge along a line.
export function hedge(line, { width = 0.13, hue = '#7c9150', seed = 1 } = {}) {
  const road = course(line), n = Math.max(2, Math.round(road.length / (width * 1.1))), leaf = []
  let crowns = '', lights = ''
  for (let i = 0; i <= n; i++) { const [x, y] = road.at((road.length * i) / n), k = (0.85 + hash(i, Math.round(x * 50), seed) * 0.35) * width * 0.5; leaf.push([x, y]); crowns += trace(round(x, y, k, k, 8), true); lights += trace(round(x - k * 0.25, y - k * 0.3, k * 0.5, k * 0.5, 6), true) }
  return part({ shade: shadeOf(leaf.slice(1).map((q, i) => { const p = leaf[i], h = way(p, q) + Math.PI / 2, c = Math.cos(h) * width * 0.45, s = Math.sin(h) * width * 0.45; return [[p[0] + c, p[1] + s], [p[0] - c, p[1] - s], [q[0] - c, q[1] - s], [q[0] + c, q[1] + s]] }), 0.09), ways: `<path d="${crowns}" fill="${GREEN.ink}" stroke="${GREEN.ink}" stroke-width="1.6"/><path d="${crowns}" fill="${hue}"/><path d="${lights}" fill="${blend(hue, GREEN.light, 0.7)}"/>`, clear: [{ line, r: width * 0.6 }] })
}
const patch = (area, color, w = 0, ink = GREEN.ink) => `<path d="${trace(area, true)}" fill="${color}"${w ? ` stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`
// As much of a bed as there is room for.
const fitted = (bed, area) => (convex(area) ? common(bed, area) : bed.every((p) => inside(area, ...p)) ? bed : [])
const rowsOf = (area, h, gap, color, w, luck = () => 1) => { let d = ''; for (const [p, q] of strokes(area, h, gap)) if (apart(p, q) > 0.08 && luck() > 0.08) d += `M${at(mix(p, q, 0.03))}L${at(mix(p, q, 0.97))}`; return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>` }

const GARDENS = {
  // Beds of green stuff.
  kitchen(area, luck) {
    const [h, long, wide] = lie(area), n = Math.max(1, Math.round(long / 0.62)), c = Math.cos(h), s = Math.sin(h), [x, y] = centre(area)
    let beds = ''
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * long, bed = fitted(box(x + u * c, y + u * s, (long / n) * 0.78, wide * 0.76, (h * 180) / Math.PI), convex(area) ? inset(area, 0.07, { step: 0.05, least: 0.05 })[0] ?? area : area)
      if (bed.length > 2) beds += patch(bed, blend('#a58a5e', '#93a35c', luck()), 0.7) + rowsOf(bed, h + (luck() < 0.5 ? Math.PI / 2 : 0), 0.085, luck() < 0.75 ? '#5f7a38' : '#b06a4a', 2.1, luck)
    }
    return patch(area, blend(GREEN.yard, '#cdbd8e', luck() * 0.6)) + beds
  },
  lawn: (area, luck) => patch(area, blend(GREEN.grass, GREEN.leaf, luck() * 0.35)) + tufts(area, luck),
  // Walks and clipped beds about a middle.
  formal(area) {
    const [h, long, wide] = lie(area), [x, y] = centre(area), c = Math.cos(h), s = Math.sin(h), on = (u, v) => [x + u * c - v * s, y + u * s + v * c], a = long * 0.42, b = wide * 0.4, r = Math.min(a, b) * 0.32
    let beds = ''
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const bed = [on(i * 0.07, j * r * 1.25), on(i * 0.07, j * b), on(i * a, j * b), on(i * a, j * 0.07), on(i * r * 1.25, j * 0.07)]; if (bed.every((p) => inside(area, ...p))) beds += patch(bed, '#97ab62', 1) + rowsOf(bed, h, 0.1, '#c98a86', 1.6) }
    return patch(area, '#e3d8b6', 0.8) + beds + `<path d="${trace(round(x, y, r * 0.8, undefined, 16), true)}" fill="#a9bf95" stroke="${GREEN.ink}" stroke-width="1"/><path d="${trace(round(x, y, r * 0.3, undefined, 10), true)}" fill="#efe6cf" stroke="${INK}" stroke-width="1"/>`
  },
}
function tufts(area, luck, n = extent(area) * 5) {
  const [l, t, r, b] = bounds(area)
  let d = ''
  for (let i = 0; i < n; i++) { const x = l + luck() * (r - l), y = t + luck() * (b - t); if (inside(area, x, y)) d += flick([x, y], [x - 0.02, y - 0.06], 1, 0.1) + flick([x + 0.03, y], [x + 0.05, y - 0.05], 1, -0.1) }
  return `<path d="${d}" fill="${GREEN.dark}" opacity=".7"/>`
}
// A garden over an area: kitchen, with beds of green stuff, lawn, or formal,
// with walks about a pond.
export function garden(area, { kind = 'kitchen', seed = seedAt(...centre(area)) } = {}) {
  if (!GARDENS[kind]) throw new Error(`there is no such garden as ${kind}: choose from ${Object.keys(GARDENS).join(', ')}`)
  return part({ ground: GARDENS[kind](area, rng(seed)) })
}
// Fruit trees in rows on grass.
export const orchard = (area, { r = 0.2, gap = 0.56, hue, seed = 1 } = {}) => together(part({ ground: patch(area, blend(GREEN.grass, GREEN.leaf, 0.25)) + tufts(area, rng(seed)) }), trees(area, { r, gap, hue, seed, kind: 'fruit', rows: true }))

// Graves in rows inside a wall, with a walk between them, and a yew or two.
export function graveyard(area, { seed = seedAt(...centre(area)), wall = true } = {}) {
  const luck = rng(seed), [h] = lie(area), inner = inset(area, 0.16)[0] ?? area, stones = [], places = planted(inner, 0.34, { rows: true })
  const middle = centre(area)
  let svg = patch(area, blend(GREEN.grass, '#a3ad84', 0.5)) + tufts(area, luck), d = '', graves = ''
  const across = (p) => Math.abs((p[1] - middle[1]) * Math.cos(h) - (p[0] - middle[0]) * Math.sin(h))
  for (const p of places) {
    if (across(p) < 0.16 || luck() < 0.18) continue
    const [x, y] = [p[0] + (luck() - 0.5) * 0.06, p[1] + (luck() - 0.5) * 0.06], turn = (h * 180) / Math.PI + (luck() - 0.5) * 14, stone = box(x, y, 0.05, 0.11, turn)
    stones.push(stone)
    graves += patch(box(x + Math.cos(h) * 0.1, y + Math.sin(h) * 0.1, 0.16, 0.1, turn), '#a8a276', 0)
    d += luck() < 0.16 ? `<path d="M${at([x - 0.05, y])}L${at([x + 0.05, y])}M${at([x, y - 0.06])}L${at([x, y + 0.07])}" stroke="${INK}" stroke-width="1.9"/>` : patch(stone, '#e4dfd0', 0.9, INK)
  }
  const yews = planted(inner, 1.5, { seed }).slice(0, Math.max(1, Math.round(extent(area) / 3))).map(([x, y]) => tree(x, y, 0.2, { kind: 'fir', seed: seedAt(x, y, seed) }))
  return together(part({ ground: svg + graves, shade: shadeOf(stones, 0.08), ways: d + (wall ? `<path d="${path(area, { closed: true, waver: 0.6 })}" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/><path d="${path(area, { closed: true, waver: 0.6 })}" fill="none" stroke="#cfc4a8" stroke-width="2" stroke-linejoin="round"/>` : ''), clear: [{ area }] }), yews)
}

// ---- Ploughland -----------------------------------------------------------
const CROPS = [['#cdb873', '#9a8240'], ['#b4bb74', '#7d8a42'], ['#c2a676', '#8d6f45'], ['#a9b56b', '#70823c'], ['#d8c88c', '#a8924f']]
// Fields cut up into strips, each with its own crop. size is how many square
// cells a strip covers, and hedged puts a hedge round the whole.
export function fields(area, { size = 1.6, hedged = true, seed = seedAt(...centre(area)) } = {}) {
  const [h, long, wide] = lie(area), luck = rng(seed), n = Math.max(1, Math.round((long * wide) / size / Math.max(1, wide / 3))), rows = [], across = h + Math.PI / 2, c = Math.cos(h), s = Math.sin(h), [x, y] = centre(area)
  let svg = ''
  // Each strip is the area between two lines across it.
  let from = -long / 2 - 0.01
  for (let i = 0; i < n; i++) {
    const to = i === n - 1 ? long / 2 + 0.01 : from + (long / n) * (0.75 + luck() * 0.5), strip = clipped(area, (p) => (p[0] - x) * c + (p[1] - y) * s, from + 0.025, to - 0.025), [color, ink] = CROPS[Math.floor(luck() * CROPS.length)]
    from = to
    if (strip.length < 3) continue
    svg += patch(strip, color, 0.9, '#6d6236')
    const furrows = luck() < 0.8 ? strokes(strip, across, 0.09) : []
    let d = ''
    for (const [p, q] of furrows) { const long = apart(p, q); if (long > 0.15) d += quill([mix(p, q, 0.02), mix(p, q, 0.5), mix(p, q, 0.98)].map(([u, v], k) => (k === 1 ? [u + (luck() - 0.5) * 0.015, v] : [u, v])), [0.6, 1.4, 0.6]) }
    svg += d ? `<path d="${d}" fill="${ink}" opacity=".62"/>` : tufts(strip, luck)
    rows.push(strip)
  }
  return Object.assign(together(part({ ground: svg, clear: [{ area }] }), hedged && hedge([...area, area[0]], { seed })), { strips: rows })
}
// The part of a convex area where what `along` makes of a point is from a to b.
function clipped(area, along, a, b) {
  const cut = (list, keep, level) => list.flatMap((p, i) => { const q = list[(i + 1) % list.length], u = along(p) - level, v = along(q) - level; return [...(keep(u) ? [p] : []), ...(keep(u) !== keep(v) ? [mix(p, q, u / (u - v))] : [])] })
  return cut(cut(area, (u) => u >= 0, a), (u) => u <= 0, b)
}

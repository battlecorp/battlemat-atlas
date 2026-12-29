// Broken ground: rock shelves, ravines and fissures, scree, and the mouths of caves.
// A line is ragged where the rock has broken, by the place and not by what else is
// on the map. Sizes are in cells, and r is a seeded generator.
import { px, f, TAU, at, curve, inPx, whole } from './drawing.mjs'
import { boulder, rubble } from './terrain.mjs'
import { rng, noise, seedAt } from '../core/random.mjs'
import { smooth, ragged, course, scatter } from '../core/geometry.mjs'

const line = (points, closed) => `M${points.map(([x, y]) => `${f(px(x))} ${f(px(y))}`).join('L')}${closed ? 'Z' : ''}`
// A smooth line broken as rock breaks, about once in a cell and again between.
const broken = (points, rough, seed) => ragged(course(points).every(0.9).map(([x, y]) => [x, y]), { rough, step: 0.15, seed })
// How far a face that looks the way [nx, ny] is turned to the light, from -1 to 1.
const towards = (nx, ny) => -(nx + ny) / 1.4142

// The way that the ground falls at each point of a line, to the right of it or, with
// side -1, to the left.
const falls = (points, side) => points.map((_, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / long) * side, ((b[0] - a[0]) / long) * side] })

// A face of rock from a line down to one side, split into slabs that each catch the
// light a little differently. from and to are how far out from the line it begins
// and ends, and dark how far down the light has gone.
function face(points, side, from, to, r, { hue, sat, light, dark = 0 }) {
  const ways = falls(points, side), out = (i, far) => [points[i][0] + ways[i][0] * far, points[i][1] + ways[i][1] * far], deep = to - from
  let s = '', cracks = ''
  const slab = (corners, l) => { s += `<path d="${line(corners, true)}" fill="hsl(${f(hue + (r() - 0.5) * 9)} ${sat}% ${f(Math.max(4, l))}%)"/>` }
  for (let i = 0; i < points.length - 1;) {
    const j = Math.min(points.length - 1, i + 1 + Math.floor(r() * r() * 7)), m = (i + j) >> 1, l = light + towards(...ways[m]) * 15 - dark, jut = from + deep * (0.72 + r() * 0.42)
    const a = out(i, from * (0.86 + r() * 0.2)), b = out(j, from * (0.86 + r() * 0.2)), c = out(j, jut - deep * r() * 0.26), d = out(i, jut - deep * r() * 0.26), low = out(m, jut + deep * r() * 0.12), split = out(m, from + deep * (0.25 + r() * 0.45))
    // The upper part leans back into the light and the lower part does not.
    slab([a, ...points.slice(i + 1, j).map((_, k) => out(i + 1 + k, from)), b, split], l + 5 + r() * 5); slab([a, split, low, d], l + (r() - 0.6) * 9); slab([split, b, c, low], l - 3 + (r() - 0.5) * 9)
    if (r() < 0.6) cracks += line([a, d]); if (r() < 0.4) cracks += line([split, low])
    i = j
  }
  return `<g filter="url(#ink)">${whole}<g stroke="#1b1714" stroke-opacity=".38" stroke-width="1.1" stroke-linejoin="round">${s}</g><path d="${cracks}" fill="none" stroke="#15110e" stroke-width="2" stroke-linecap="round" opacity=".55"/></g>`
}

// A rock shelf along a line: the ground drops to the right of it, or to the left
// with side -1. drop is how much of the sheet its face takes, and past 0.7 it comes
// down in two steps. Shade lies on the low ground where the light is behind it.
export function ledge(points, r, { side = 1, drop = 0.5, rough = 0.5, hue = 32, sat = 7, light = 46, stones = 1, seed = 5 } = {}) {
  const edge = broken(smooth(points), rough, seed), ways = falls(edge, side), tiers = drop > 0.7 ? 2 : 1, foot = edge.map(([x, y], i) => [x + ways[i][0] * drop, y + ways[i][1] * drop])
  let faces = '', fallen = ''
  for (let k = tiers - 1; k >= 0; k--) faces += face(edge, side, (drop * k) / tiers, (drop * (k + 1)) / tiers, r, { hue, sat, light, dark: k * 6 })
  // It is in its own shade by as much as it is turned from the light.
  const shade = edge.map(([x, y], i) => { const k = drop * (1 + Math.max(0, -towards(...ways[i])) * 0.9); return [x + ways[i][0] * k + drop * 0.1, y + ways[i][1] * k + drop * 0.14] })
  for (const [i, [x, y]] of foot.entries()) if (r() < 0.16 * stones) fallen += rubble(x + ways[i][0] * r() * 0.3, y + ways[i][1] * r() * 0.3, r, 1 + Math.floor(r() * 3), 0.12)
  return `<g>
    <g filter="url(#soft)" opacity=".5">${whole}<path d="${line([...edge, ...shade.reverse()], true)}"/></g>${faces}
    <path d="${line(edge)}" fill="none" stroke="#1b1714" stroke-width="3" stroke-linejoin="round"/>
    <path d="${line(edge.map(([x, y], i) => [x - ways[i][0] * 0.045, y - ways[i][1] * 0.045]))}" fill="none" stroke="#e6dfd2" stroke-width="2.6" stroke-linejoin="round" opacity=".45"/>${fallen}
  </g>`
}

// A cleft along a line that is `width` across, with both its walls and the dark
// between them. A point of the line may carry a third number, how wide it is there
// for its whole width, so that it can narrow and close. floor is 'dark', or 'water'
// for a torrent at the bottom.
export function ravine(points, width = 2, r, { floor = 'dark', rough = 0.45, hue = 30, sat = 7, light = 44, seed = 3 } = {}) {
  const way = smooth(points.map(([x, y, w = 1]) => [x, y, w])), ways = falls(way, 1), rim = (side) => broken(way.map(([x, y, w], i) => [x + (ways[i][0] * side * w * width) / 2, y + (ways[i][1] * side * w * width) / 2]), rough, seed + side)
  const right = rim(1), left = rim(-1), all = [...left, ...[...right].reverse()], hole = line(all, true), mid = line(way), deep = width * 0.15
  const walls = [[left, 1], [right, -1]].map(([edge, side]) => [2, 1, 0].map((k) => face(edge, side, deep * k, deep * (k + 1), r, { hue, sat, light, dark: k * 13 })).join('')).join('')
  // Walls that would reach past the middle where it is narrow are cut to the hole.
  const id = `ravine-${seedAt(...points[0], Math.round(way.length * 7 + width * 1000)).toString(36)}`
  const torrent = `<path d="${mid}" fill="none" stroke="#123f4b" stroke-width="${f(px(width) * 0.36)}" stroke-linejoin="round"/><path d="${mid}" fill="none" stroke="#2b7381" stroke-width="${f(px(width) * 0.2)}"/><path d="${mid}" fill="none" stroke="#d9efee" stroke-width="2.4" stroke-dasharray="14 9 4 12" opacity=".6"/>`
  return `<g>
    <g filter="url(#soft)" opacity=".35">${whole}<path d="${hole}" fill="none" stroke="#000" stroke-width="26"/></g>
    <clipPath id="${id}"><path d="${hole}"/></clipPath>
    <g clip-path="url(#${id})"><path d="${hole}" fill="#0d0b0d"/>${floor === 'water' ? torrent : ''}${walls}
      <g filter="url(#soft)" opacity=".5">${whole}<path d="${line(left)}" transform="translate(${f(px(width) * 0.1)} ${f(px(width) * 0.15)})" fill="none" stroke="#000" stroke-width="${f(px(width) * 0.34)}"/></g></g>
    <path d="${line(left)}${line(right)}" fill="none" stroke="#1b1714" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="${line(left)}" transform="translate(-2.4 -2.8)" fill="none" stroke="#e6dfd2" stroke-width="2.4" opacity=".4"/><path d="${line(right)}" transform="translate(2.2 2.6)" fill="none" stroke="#e6dfd2" stroke-width="2.4" opacity=".28"/>
  </g>`
}

// A crack in the ground along a line, no wider than `width` and closed at its ends,
// with lesser ones running from it. glow is a colour that comes up out of it, as
// '#ff7a1a' for fire.
export function fissure(points, width = 0.3, r, { glow, branches = 1, seed = 9 } = {}) {
  const crack = (points, width, seed) => {
    const way = broken(smooth(points), 1.2, seed), n = way.length - 1, ways = falls(way, 1), w = (i) => (width / 2) * Math.min(1, Math.sin((i / n) * Math.PI) * 1.7) * (0.55 + 0.75 * noise(way[i][0] * 2.3, way[i][1] * 2.3, seed))
    return [way, [...way.map(([x, y], i) => [x - ways[i][0] * w(i), y - ways[i][1] * w(i)]), ...way.map(([x, y], i) => [x + ways[i][0] * w(i), y + ways[i][1] * w(i)]).reverse()]]
  }
  const [way, main] = crack(points, width, seed), all = [main], run = course(way)
  for (let i = 0; i < Math.round(run.length * 0.8 * branches); i++) { const [x, y, a] = run.at(run.length * (0.12 + r() * 0.76)), turn = a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7), long = 0.4 + r() * (0.5 + width * 2); all.push(crack([[x, y], [x + Math.cos(turn) * long * 0.5, y + Math.sin(turn) * long * 0.5], [x + Math.cos(turn + 0.3) * long, y + Math.sin(turn + 0.3) * long]], width * 0.45, seed + i)[1]) }
  const d = all.map((one) => line(one, true)).join('')
  return `<g stroke-linejoin="round">${glow ? `<g filter="url(#softer)" opacity=".4">${whole}<path d="${line(way)}" fill="none" stroke="${glow}" stroke-width="${f(px(width) * 3 + 20)}" stroke-linecap="round"/></g>` : ''}
    <path d="${d}" transform="translate(2 2.6)" fill="none" stroke="#efe8da" stroke-width="2.4" opacity="${glow ? 0.12 : 0.34}"/><path d="${d}" fill="${glow ? '#3a0f05' : '#0f0c0b'}" stroke="#15110e" stroke-width="2.4"/>
    ${glow ? `<path d="${line(way)}" fill="none" stroke="${glow}" stroke-width="${f(Math.max(3, px(width) * 0.42))}" stroke-linecap="round" opacity=".95"/><path d="${line(way)}" fill="none" stroke="#ffe9a0" stroke-width="${f(Math.max(1.4, px(width) * 0.15))}" stroke-linecap="round" stroke-dasharray="22 7 9 5"/>` : `<path d="${d}" transform="translate(1 1.6)" fill="none" stroke="#5d554c" stroke-width="1" opacity=".5"/>`}</g>`
}

// A slope of loose stones over an area. It runs down the way `fall` says in degrees,
// 90 being down the sheet, and the larger stones have rolled the farthest.
export function scree(area, r, { fall = 90, size = 0.12, density = 1, hue = 30, sat = 7, light = 48 } = {}) {
  const a = (fall * Math.PI) / 180, down = ([x, y]) => x * Math.cos(a) + y * Math.sin(a), ends = area.map(down), top = Math.min(...ends), long = Math.max(...ends) - top || 1, seed = Math.floor(r() * 1e9), stones = []
  for (const [gap, big, share] of [[0.17, 0.55, 1], [0.3, 1.25, 0.85], [0.62, 2.3, 0.6]]) for (const [x, y] of scatter(area, gap / Math.sqrt(density), { seed: seed + Math.round(big * 9), stray: 0.9 })) {
    const t = (down([x, y]) - top) / long, luck = rng(seedAt(x, y, seed))
    if (luck() > share * (big > 1 ? 0.15 + t * 1.1 : 1)) continue
    stones.push([x, y, size * big * (0.6 + t * 0.6) * (0.7 + luck() * 0.6), luck])
  }
  let dark = '', shade = ''
  const tones = ['', '', '', '']
  for (const [x, y, s, luck] of stones) {
    const n = 5 + Math.floor(luck() * 2), turn = luck() * TAU, ring = Array.from({ length: n }, (_, i) => { const b = turn + (i / n) * TAU, d = s * (0.72 + luck() * 0.4); return [x + Math.cos(b) * d, y + Math.sin(b) * d * 0.86] })
    shade += line(ring.map(([u, v]) => [u + s * 0.24, v + s * 0.34]), true); tones[Math.floor(luck() * 4)] += line(ring, true)
    if (s > 0.1) dark += line([ring[0], [x, y], ring[2]]) + line([[x, y], ring[3]])
  }
  return `<g stroke-linejoin="round"><path d="${curve(inPx(area), true)}" fill="hsl(${hue} ${sat}% ${f(light - 20)}%)" opacity=".55" filter="url(#soft)"/><path d="${shade}" fill="#000" opacity=".4"/>
    ${tones.map((d, i) => `<path d="${d}" fill="hsl(${f(hue + i * 2)} ${sat + (i % 2) * 2}% ${f(light - 8 + i * 6)}%)" stroke="#1b1714" stroke-width="1.5"/>`).join('')}<path d="${dark}" fill="none" stroke="#1b1714" stroke-width="1" opacity=".4"/></g>`
}

// The mouth of a cave at x, y, in a mass of rock: it opens down the sheet, or the way
// `turn` says, and is `width` across. The dark runs back into the rock.
export function caveMouth(x, y, turn = 0, width = 1.4, r, { depth = 1.1, hue = 30, sat = 7, light = 46 } = {}) {
  const w = width / 2, a = (turn * Math.PI) / 180, lit = (u, v) => towards(u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)), n = 9 + Math.round(width * 2)
  // The rock stands round the mouth and behind it. Its slabs are of all sizes, and
  // those in the outer ring lie lower.
  const at2 = Array.from({ length: n + 1 }, (_, i) => Math.PI * (0.9 + 1.2 * ((i + (i && i < n ? (r() - 0.5) * 0.7 : 0)) / n)))
  const ring = (k, jag) => at2.map((b, i) => { const end = i === 0 || i === n ? 0.6 : 1, j = 1 + (r() - 0.5) * jag; return [Math.cos(b) * (w + k * end) * j, Math.sin(b) * (depth + k * 0.86 * end) * j + 0.1] })
  const inner = ring(0.02, 0.12), middle = ring(0.36, 0.2), outer = ring(0.95, 0.3)
  let slabs = ''
  const slab = (corners, l) => { const u = corners.reduce((s, p) => s + p[0], 0), v = corners.reduce((s, p) => s + p[1], 0) + 0.4, long = Math.hypot(u, v) || 1; slabs += `<path d="${line(corners, true)}" fill="hsl(${f(hue + (r() - 0.5) * 9)} ${sat}% ${f(light + lit(u / long, v / long) * 15 + l + (r() - 0.5) * 9)}%)"/>` }
  for (let i = 0; i < n; i++) {
    const cut = r() < 0.5
    if (cut) { slab([outer[i], outer[i + 1], middle[i]], -2); slab([outer[i + 1], middle[i + 1], middle[i]], 4) } else { slab([outer[i], outer[i + 1], middle[i + 1]], -2); slab([outer[i], middle[i + 1], middle[i]], 4) }
    slab([middle[i], middle[i + 1], inner[i + 1], inner[i]], -7)
  }
  const hole = (k) => curve(inPx([[-w * k, 0.2], [-w * k * 0.98, -depth * 0.42 * k], [-w * 0.6 * k, -depth * 0.86 * k], [0.04, -depth * 0.98 * k], [w * 0.62 * k, -depth * 0.82 * k], [w * k * 0.97, -depth * 0.36 * k], [w * k, 0.2]])), c = f(px(0.17) * Math.cos(a) + px(0.24) * Math.sin(a)), d = f(px(0.24) * Math.cos(a) - px(0.17) * Math.sin(a))
  return at(x, y, turn, `
    <path d="${line([...outer, [w * 1.05, 0.2], [-w * 1.05, 0.2]], true)}" transform="translate(${c} ${d})" opacity=".45" filter="url(#soft)"/>
    <g filter="url(#ink)"><g stroke="#1b1714" stroke-width="1.6" stroke-linejoin="round">${slabs}</g><path d="${line(outer)}" fill="none" stroke="#1b1714" stroke-width="4" stroke-linejoin="round"/>
    <path d="${hole(1.06)}" fill="#241e1b"/><path d="${hole(0.9)}" fill="#171212"/><path d="${hole(0.74)}" fill="#0b0909"/><path d="${line(inner)}" fill="none" stroke="#120e0c" stroke-width="5" stroke-linejoin="round"/></g>
    <ellipse cx="0" cy="${f(px(0.2))}" rx="${f(px(w * 0.92))}" ry="${f(px(0.24))}" opacity=".55" filter="url(#soft)"/>
    ${[-1, 1].map((k) => boulder(k * (w + 0.2), 0.16, 0.24 + r() * 0.12, r, { hue, sat, light }) + boulder(k * (w + 0.62), 0.22, 0.15 + r() * 0.1, r, { hue, sat, light: light - 3 })).join('')}${rubble(-w * 0.4, 0.4, r, 4, 0.22)}${rubble(w * 0.6, 0.5, r, 3, 0.2)}`)
}

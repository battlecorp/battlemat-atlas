// Dressed stone out of doors, whole or fallen: columns, paving, walls along a line, and
// the steps round a temple. Sizes are in cells, and r is a seeded generator.
import { px, f, TAU, at, cast, whole } from './drawing.mjs'
import { rubble } from './terrain.mjs'
import { course, inside } from '../core/geometry.mjs'
import { lie, centre, laid, offEdge } from '../core/polygon.mjs'
import { hash, noise, idOf } from '../core/random.mjs'

const INK = '#1a1612', stone = (hue, sat, light) => `hsl(${f(hue)} ${f(sat)}% ${f(Math.max(3, Math.min(96, light)))}%)`
const line = (points, closed) => `M${points.map(([x, y]) => `${f(px(x))} ${f(px(y))}`).join('L')}${closed ? 'Z' : ''}`

const STATES = ['standing', 'broken', 'fallen']
// A fluted column on its base, with the top of it broken off, or fallen the way that
// `turn` says, clockwise from the east in degrees, in as many drums as its length has.
export function column(x, y, radius = 0.34, r, { state = 'standing', turn = 30, length = radius * 8, hue = 36, sat = 10, light = 66 } = {}) {
  if (!STATES.includes(state)) throw new Error(`there is no such state of a column as ${state}: choose from ${STATES.join(', ')}`)
  const R = px(radius), B = R * 1.32, up = state === 'standing', tone = (l) => stone(hue + (r() - 0.5) * 6, sat, light + l)
  const flutes = (k) => { let d = ''; for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU, m = a - TAU / 32; d += i ? `Q${f(Math.cos(m) * k * 0.9)} ${f(Math.sin(m) * k * 0.9)} ${f(Math.cos(a) * k)} ${f(Math.sin(a) * k)}` : `M${f(k)} 0` } return `${d}Z` }
  let s = `<rect x="${f(-B)}" y="${f(-B)}" width="${f(B * 2)}" height="${f(B * 2)}" rx="3" transform="translate(${up ? '10 14' : '4 6'})" opacity=".45" filter="url(#soft)"/>${up ? `<path d="M${f(-R * 0.7)} ${f(R * 0.7)}L${f(R * 0.7)} ${f(-R * 0.7)}l22 30l${f(-R * 1.4)} ${f(R * 1.4)}Z" opacity=".34" filter="url(#blur2)"/>` : ''}
    <rect x="${f(-B)}" y="${f(-B)}" width="${f(B * 2)}" height="${f(B * 2)}" rx="3" fill="${tone(-16)}" stroke="${INK}" stroke-width="2.8"/><path d="M${f(-B + 3)} ${f(B - 3)}V${f(-B + 3)}H${f(B - 3)}" fill="none" stroke="#fff" stroke-width="2" opacity=".3"/>`
  if (up) s += `<path d="${flutes(R)}" fill="${tone(0)}" stroke="${INK}" stroke-width="2.4"/><circle r="${f(R * 0.74)}" fill="${tone(8)}"/><path d="M${f(-R * 0.62)} ${f(R * 0.18)}A${f(R * 0.64)} ${f(R * 0.64)} 0 0 1 ${f(R * 0.18)} ${f(-R * 0.62)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/><path d="M${f(R * 0.6)} ${f(-R * 0.16)}A${f(R * 0.62)} ${f(R * 0.62)} 0 0 1 ${f(-R * 0.16)} ${f(R * 0.6)}" fill="none" stroke="#2a2018" stroke-width="3" stroke-linecap="round" opacity=".22"/>`
  else {
    // What is left of it, with the break across the top.
    const n = 9, rim = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, k = R * (0.5 + r() * 0.36); return [Math.cos(a) * k, Math.sin(a) * k] }), top = [(r() - 0.5) * R * 0.5, (r() - 0.5) * R * 0.5]
    s += `<path d="${flutes(R)}" fill="${tone(-9)}" stroke="${INK}" stroke-width="2.4"/>${rim.map((a, i) => { const b = rim[(i + 1) % n], m = (a[0] + b[0] + a[1] + b[1]) / 2 / R; return `<path d="M${f(top[0])} ${f(top[1])}L${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}Z" fill="${tone(-m * 9 - 5 + (r() - 0.5) * 9)}" stroke="${INK}" stroke-opacity=".4" stroke-width="1"/>` }).join('')}`
  }
  let drums = ''
  if (state === 'fallen') {
    const n = Math.max(2, Math.round(length / (radius * 2.1))), one = px(length) / n, [sx, sy] = cast(turn, 6, 9)
    for (let i = 0; i < n; i++) {
      const u = R * 1.5 + (i + 0.5) * one * 1.03, v = (r() - 0.5) * R * (0.2 + i * 0.14), a = (r() - 0.5) * (5 + i * 5), half = one * (0.44 + r() * 0.05), last = i === n - 1, k = last ? 1.16 : 1
      drums += `<g transform="translate(${f(u)} ${f(v)}) rotate(${f(a)})"><rect x="${f(-half)}" y="${f(-R * k)}" width="${f(half * 2)}" height="${f(R * 2 * k)}" rx="4" transform="translate(${f(sx)} ${f(sy)})" opacity=".42" filter="url(#blur2)"/><rect x="${f(-half)}" y="${f(-R * k)}" width="${f(half * 2)}" height="${f(R * 2 * k)}" rx="4" fill="${tone(-2)}" stroke="${INK}" stroke-width="2.4"/>${[-0.72, -0.42, -0.1, 0.24, 0.56, 0.82].map((t, j) => `<path d="M${f(-half + 3)} ${f(R * k * t)}H${f(half - 3)}" stroke="${j < 2 ? '#fff' : '#1d1610'}" stroke-width="${j < 2 ? 2.4 : 2}" opacity="${[0.4, 0.26, 0.16, 0.22, 0.3, 0.36][j]}"/>`).join('')}${last ? `<path d="M${f(half * 0.45)} ${f(-R * k)}V${f(R * k)}" stroke="${INK}" stroke-width="2"/>` : ''}</g>`
    }
    drums = `<g transform="rotate(${f(turn)})">${drums}</g>`
  }
  return at(x, y, 0, s + drums) + (up ? '' : rubble(x + radius * 0.6, y + radius * 0.9, r, state === 'broken' ? 7 : 4, radius * 1.3))
}

const LAID = { flags: { size: 0.72, hue: 34, sat: 8, light: 52 }, cobbles: { size: 0.27, hue: 32, sat: 9, light: 47 } }
// A floor of flagstones or cobbles in any outline, laid along its longer side in rows
// that fit it. gone is the share of the stones that is missing, in patches. What is under
// them shows there, or earth of the colour `bed`.
export function paved(area, r, { kind = 'flags', gone = 0, bed, size = LAID[kind]?.size, hue = LAID[kind]?.hue, sat = LAID[kind]?.sat, light = LAID[kind]?.light } = {}) {
  if (!LAID[kind]) throw new Error(`there is no such paving as ${kind}: choose from ${Object.keys(LAID).join(', ')}`)
  const salt = Math.floor(r() * 1e6), turn = ((((lie(area)[0] * 180) / Math.PI + 45) % 90) + 90) % 90 - 45, [cx, cy] = centre(area), back = laid(area.map(([x, y]) => [x - cx, y - cy]), 0, 0, -turn), xs = back.map(([x]) => x), ys = back.map(([, y]) => y), [l, t, k, b] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  const edge = line(area, true), id = idOf('paved', edge), chance = (i, j, s) => hash(i, j, salt + s), flags = kind === 'flags'
  const rows = Math.max(1, Math.round((b - t) / size)), high = (b - t) / rows, across = Math.max(1, Math.round((k - l) / size)), wide = (k - l) / across
  let under = '', stones = '', shine = '', cracks = ''
  for (let j = 0; j < rows; j++) for (let i = j % 2 ? -1 : 0; i < across; i++) {
    // Joints in a row are not under those of the row before it.
    const joint = (n) => (n <= 0 ? l : n >= across ? k : l + (n + (j % 2 ? 0.5 : 0) + (chance(n, j, 1) - 0.5) * (flags ? 0.44 : 0.16)) * wide), from = joint(i), to = joint(i + 1), top = t + j * high, foot = top + high, [x, y] = laid([[(from + to) / 2, (top + foot) / 2]], cx, cy, turn)[0]
    if (to - from < 0.05 || (!inside(area, x, y) && offEdge(area, [x, y]) > size)) continue
    if (gone && noise(x * 0.55 + 3, y * 0.55 + 3, salt) * 0.62 + chance(i, j, 2) * 0.38 < gone) continue
    const tone = light + (chance(i, j, 3) - 0.5) * 13, color = stone(hue + (chance(i, j, 4) - 0.5) * 12, sat * (0.6 + chance(i, j, 5) * 0.8), tone), pad = 0.022
    if (flags) {
      const corners = laid([[from + pad, top + pad], [to - pad, top + pad], [to - pad, foot - pad], [from + pad, foot - pad]], cx, cy, turn)
      under += line(corners, true); stones += `<path d="${line(corners, true)}" fill="${color}"/>`; shine += line([corners[3], corners[0], corners[1]])
      if (chance(i, j, 6) < 0.08 + gone * 0.5) { const [p, q] = [corners[Math.floor(chance(i, j, 7) * 2)], corners[2 + Math.floor(chance(i, j, 8) * 2)]], m = [(p[0] + q[0]) / 2 + (chance(i, j, 9) - 0.5) * size * 0.3, (p[1] + q[1]) / 2 + (chance(i, j, 10) - 0.5) * size * 0.3]; cracks += line([p, m, q]) }
    } else {
      const [u, v] = [px(x), px(y)]
      under += line(laid([[from, top], [to, top], [to, foot], [from, foot]], cx, cy, turn), true)
      stones += `<ellipse cx="${f(u)}" cy="${f(v)}" rx="${f(px(to - from) * 0.46)}" ry="${f(px(high) * 0.44)}" transform="rotate(${f(turn + (chance(i, j, 6) - 0.5) * 16)} ${f(u)} ${f(v)})" fill="${color}" stroke="${INK}" stroke-width="1.4"/>`
    }
  }
  return `<g><clipPath id="${id}"><path d="${edge}"/></clipPath><g clip-path="url(#${id})">${bed ? `<path d="${edge}" fill="${bed}"/><path d="${edge}" fill="#000" filter="url(#mottle)" opacity=".5"/>` : ''}<path d="${under}" fill="${flags ? '#2a241d' : '#3a3228'}" stroke="${flags ? '#2a241d' : '#3a3228'}" stroke-width="5" stroke-linejoin="round"/>${stones}${flags ? `<path d="${shine}" fill="none" stroke="#fff" stroke-width="1.8" opacity=".16"/><path d="${cracks}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" opacity=".6"/>` : ''}</g></g>`
}
// The steps up to a raised floor, all round the outside of it.
export function podium(area, { steps = 2, tread = 0.3, hue = 36, sat = 9, light = 56 } = {}) {
  const edge = line(area, true), step = (k, by, attrs, move = '') => `<path d="${edge}" ${move} stroke-width="${f(px(k * tread) * 2 + by)}" ${attrs}/>`
  let s = step(steps, 0, 'fill="#000" stroke="#000" opacity=".5" filter="url(#soft)"', 'transform="translate(8 12)"')
  for (let k = steps; k >= 0; k--) { const l = light - k * 5; s += step(k, 5, `fill="${INK}" stroke="${INK}"`) + step(k, 0, `fill="${stone(hue, sat, l - 10)}" stroke="${stone(hue, sat, l - 10)}"`) + step(k, -5, `fill="${stone(hue, sat, l + 9)}" stroke="${stone(hue, sat, l + 9)}"`, 'transform="translate(-1.5 -1.5)"') + step(k, -9, `fill="${stone(hue, sat, l)}" stroke="${stone(hue, sat, l)}"`) }
  return `<g stroke-linejoin="miter">${s}</g>`
}
// A wall of dressed stone along a line, or with low the courses that are left of it.
export function stoneWall(points, width = 0.5, r, { low = false, hue = 32, sat = 8, light = 52 } = {}) {
  const edge = line(points), rows = Math.max(1, Math.round(width / 0.27)), deep = width / rows, runs = [[points[0]]]
  let stones = '', shine = '', loose = ''
  // It is laid from corner to corner, and one of the two walls at a corner goes through.
  for (let i = 1; i < points.length; i++) {
    runs.at(-1).push(points[i])
    if (i < points.length - 1) { const [a, b, c] = points.slice(i - 1, i + 2), bend = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); if (Math.abs(Math.sin(bend)) > 0.4) runs.push([points[i]]) }
  }
  for (const [k, run] of runs.entries()) {
    const way = course(run), from = k ? width / 2 : 0, to = way.length + (k < runs.length - 1 ? width / 2 : 0), n = Math.max(1, Math.round((to - from) / 0.55)), one = (to - from) / n
    const on = (s, off) => { const [x, y, h] = way.at(Math.min(s, way.length)), past = Math.max(0, s - way.length); return [x + Math.cos(h) * past - Math.sin(h) * off, y + Math.sin(h) * past + Math.cos(h) * off] }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n + (j % 2); i++) {
      const a = from + Math.max(0, i - (j % 2 ? 0.5 : 0)) * one, b = from + Math.min(n, i + (j % 2 ? 0.5 : 1)) * one, v = -width / 2 + j * deep, pad = 0.018, rough = low ? 0.05 : 0.01, stray = () => (r() - 0.5) * rough * 2
      if (low && r() < 0.36) { if (r() < 0.6) { const [x, y] = on((a + b) / 2, 0); loose += rubble(x + (r() - 0.5) * width * 1.7, y + (r() - 0.5) * width * 1.7, r, 2, 0.14) } continue }
      const block = [on(a + pad + stray(), v + pad), on(b - pad + stray(), v + pad), on(b - pad + stray(), v + deep - pad + stray()), on(a + pad + stray(), v + deep - pad + stray())]
      stones += `<path d="${line(block, true)}" fill="${stone(hue + (r() - 0.5) * 10, sat + r() * 4, light - (low ? 9 : 0) + (r() - 0.5) * 14)}" stroke="${INK}" stroke-width="${low ? 3 : 1.2}" stroke-linejoin="round"/>`; shine += line([block[3], block[0], block[1]])
    }
  }
  return `<g><g filter="url(#soft)" opacity="${low ? 0.3 : 0.5}">${whole}<path d="${edge}" transform="translate(${low ? '4 6' : '13 18'})" fill="none" stroke="#000" stroke-width="${f(px(width))}"/></g>${low ? '' : `<path d="${edge}" fill="none" stroke="${INK}" stroke-width="${f(px(width) + 6)}"/><path d="${edge}" fill="none" stroke="#2a241d" stroke-width="${f(px(width))}"/>`}${stones}<path d="${shine}" fill="none" stroke="#fff" stroke-width="1.7" opacity="${low ? 0.14 : 0.24}"/>${loose}</g>`
}

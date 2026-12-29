// Seas and their shores, lakes and rivers.
//
//   const mainland = coast([[3, 2], [14, 3], [16, 11], [4, 12]])
//   const isle = coast([[18, 5], [20, 6], [18.6, 8]])
//   const water = [sea([mainland, isle]), river([[8, 4], [11, 8], [17, 10]])]
import { INK, hash, noise, f, quill } from '../ink/pen.mjs'
import { part, stand, strewn, LAND, SEA, TINTS } from './part.mjs'
import { mix, trace, smooth, ragged, course, nearest, meeting, scatter, soundings, isolines } from './geometry.mjs'

// A shore through a few points, as the area inside it: smoothed, then worn
// into bays and headlands. rough is from 0, for a shore drawn with one sweep of
// the pen, to about 1, for a broken one. Let it run off the map where the land does.
export function coast(list, { rough = 0.4, seed = 1 } = {}) {
  let line = smooth(list, { closed: true, step: 1.6 })
  // The few corners of an islet would leave it a box. It is drawn rounder than
  // they are, and has bays of its own size: all round, the shore goes in and out
  // from its middle.
  if (list.length < 6 && line.length < 14) {
    const around = course([...list, list[0]]).length, middle = [0, 1].map((k) => list.reduce((sum, p) => sum + p[k], 0) / list.length), often = 9 / around
    line = smooth(list, { closed: true, step: around / 16 })
    for (let k = 0; k < 4; k++) line = line.map((p, i) => mix(p, mix(line.at(i - 1), line[(i + 1) % line.length], 0.5), 0.5))
    line = line.map((p) => mix(middle, p, 1.08 + (noise(p[0] * often, p[1] * often, seed + 3) - 0.5) * rough * 1.6))
  }
  return ragged(line, { closed: true, rough, seed })
}

// Lines that follow a shore at growing depths, each fainter than the last and
// more broken, as if the pen were lifted. One that closes round a pool of deeper
// water is left out if it is shorter than `least`: it would pass for an islet.
function ripples(depth, { lines, gap, least, seed, ink }) {
  let svg = ''
  for (let k = 0, off = gap * 0.8; k < lines; k++, off += gap * (1 + k * 0.28)) {
    let d = ''
    for (const found of isolines(depth, off)) {
      const way = course(found), [x, y] = found[0], [u, v] = found.at(-1), pool = x === u && y === v && turning(found) > 0
      if (way.length < (pool ? least : 0.8)) continue
      // The farther from the shore, the less of its turns a line takes.
      const line = smooth(way.every(0.16 + k * 0.07).map(([x, y]) => [x, y]), { step: 0.12 })
      let run = []
      const lift = () => { if (run.length > 3) d += trace(run); run = [] }
      for (const p of line) { if (k && noise(p[0] * 0.8, p[1] * 0.8, seed + k * 5) < k * 0.085) lift(); else run.push(p) }
      lift()
    }
    svg += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f(Math.max(0.5, 1.15 - k * 0.13))}" stroke-linecap="round" stroke-linejoin="round" opacity="${f(Math.max(0.3, 0.85 - k * 0.1))}"/>`
  }
  return svg
}
// More than 0 for an outline that runs clockwise, and less for one that does not.
const turning = (line) => line.reduce((sum, [x, y], i) => { const [u, v] = line[(i + 1) % line.length]; return sum + x * v - u * y }, 0)
const reachOf = (lines, gap) => { let off = gap * 0.8; for (let k = 0; k < lines - 1; k++) off += gap * (1 + k * 0.28); return off + 0.2 }

// The sea round some lands, each an area. lines is how many follow the shore.
// tint colours the water along it, one of TINTS or any other, and it pales as
// it deepens.
export function sea(lands, { lines = 5, gap = 0.2, width = 2, seed = 1, ink = INK, tint } = {}) {
  const d = lands.map((land) => trace(land, true)).join('')
  let shoals = ''
  if (tint) {
    const depth = soundings(lands, 1.7, 0.14)
    for (const off of [1.5, 0.95, 0.5]) shoals += `<path d="${d}${isolines(depth, off).map((line) => trace(line, true)).join('')}" fill="${TINTS[tint] ?? tint}" fill-rule="evenodd" opacity=".2"/>`
  }
  return part({
    shoals,
    sea: lines ? ripples(soundings(lands, reachOf(lines, gap)), { lines, gap, least: 5, seed, ink }) : '',
    land: `<path d="${d}" fill="${LAND}"/>`,
    shore: `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${width}" stroke-linejoin="round"/>`,
    lands,
    // What is strewn on the sea keeps off the lines along the shore.
    clear: lands.map((land) => ({ line: [...land, land[0]], r: reachOf(lines, gap), only: 'sea' })),
  })
}
// A lake, or a sea within the land, inside an area. Its lines lie inside it.
export function lake(area, { lines = 2, gap = 0.14, width = 1.7, seed = 1, ink = INK } = {}) {
  let ripple = ''
  if (lines) {
    const depth = soundings([area], reachOf(lines, gap))
    depth.values.forEach((value, i) => { depth.values[i] = -value })
    ripple = ripples(depth, { lines, gap, least: 0.8, seed, ink })
  }
  const d = trace(area, true)
  return part({ banks: `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${width * 2}" stroke-linejoin="round"/>`, water: `<path d="${d}" fill="${SEA}"/>`, ground: ripple, clear: [{ area }] })
}

// A river from its source to its mouth. width is in pixels, at the one and at
// the other: a stream is a single line, and shows two banks as it widens.
// wander is how far it strays between the points. into, another river, has it
// end in that one's stream, and narrower than that is there unless it is given a
// width. Let a river that meets the sea run a little past the shore, and it
// opens a mouth there. Its line is kept as `course`.
export function river(list, { width, wander = 0.55, into, seed = 1, ink = INK } = {}) {
  const main = into?.course ?? into, end = main ? nearest(main, list.at(-1)).slice(0, 2) : list.at(-1)
  const line = ragged(smooth([...list.slice(0, -1), end], { step: 1.1 }), { rough: wander, step: 0.42, ease: 0.1, seed })
  // It is in the other's stream as soon as it reaches it, on whatever bend.
  if (main) for (let i = 1; i < line.length - 1; i++) { const met = meeting(line.slice(i - 1, i + 1), main); if (met) line.splice(i, line.length, met.slice(0, 2)) }
  const given = width ?? [1.2, into?.breadth ? Math.max(1.4, into.breadth(line.at(-1)) * 0.7) : 7], [source, mouth] = [given, given].flat()
  // A river that meets the sea widens at the last.
  const at = (t) => (source + (mouth - source) * t ** 0.8) * (into ? 1 : 1 + 0.5 * Math.max(0, (t - 0.94) / 0.06) ** 2)
  // Where it is broad, strokes along it for the way the water goes.
  const way = course(line)
  let flow = ''
  for (let d = 0.3, i = 0; d < way.length * 0.93; d += 0.34 + hash(i, seed, 5) * 0.4, i++) {
    const broad = at(d / way.length) / 100
    if (broad < 0.055) continue
    const off = (hash(i, seed, 6) - 0.5) * broad * 0.7, run = [0, 0.12, 0.24].map((on) => { const [x, y, turn] = way.at(d + on * (0.7 + hash(i, seed, 7) * 0.8)); return [x - Math.sin(turn) * off, y + Math.cos(turn) * off] })
    flow += quill(run, [0.3, 0.8, 0.3])
  }
  // How wide it is, in pixels, where it is nearest to some place.
  const breadth = ([x, y]) => at(line.reduce((best, p, i) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(line[best][0] - x, line[best][1] - y) ? i : best), 0) / (line.length - 1))
  return Object.assign(part({
    banks: `<path d="${quill(line, at)}" fill="${ink}"/>`,
    water: `<path d="${quill(line, (t) => at(t) - 2.3)}" fill="${SEA}"/>`,
    ground: flow && `<path d="${flow}" fill="${ink}" opacity=".8"/>`,
    clear: [{ line, r: mouth / 100 + 0.06 }],
  }), { course: line, breadth })
}

// Waves over an area of open sea.
export const waves = (area, { size = 0.5, gap = 1.7, seed = 1, ink = INK } = {}) => strewn(scatter(area, gap, { squash: 0.7, seed, stray: 0.9 }).map(([x, y]) => {
  const s = size * (0.7 + hash(Math.round(x * 20), Math.round(y * 20), seed) * 0.6), crest = (ox, oy, k) => quill([0, 1, 2, 3, 4, 5, 6].map((i) => [x + ox + (i / 6 - 0.5) * s * k, y + oy - Math.sin((i / 6) * Math.PI) * s * 0.2 * k]), [0.4, 1.4, 0.4])
  return stand(x, y, s, s * 0.3, `<path d="${crest(0, 0, 1) + crest(s * 0.62, s * 0.16, 0.7)}" fill="${ink}" opacity=".8"/>`)
}), 'sea')

// What is on a map but not in the land: its frame and its title, a compass, a
// scale, squares to measure by, and arrows to what lies off the sheet.
import { CELL, INK, pt, f, path, line, poly, circle, blot, quill, flick, deg, rectPoints, ringPoints } from '../ink/pen.mjs'
import { measure } from '../ink/letters.mjs'
import { part, together, named, LAND, RED } from './part.mjs'
import { mix, trace, smooth } from './geometry.mjs'
import { label, runes, HANDS } from './lettering.mjs'

// ---- The frame ------------------------------------------------------------
// The field of a map inside its frame, as [left, top, right, bottom].
export const fieldOf = (cols, rows, inset = 1, round = false) => {
  const [a, b, c, d] = [inset].flat().length > 1 ? inset : [inset, inset, inset, inset]
  if (!round) return [a, b, cols - c, rows - d]
  const r = Math.min(cols - a - c, rows - b - d) / 2, x = (a + cols - c) / 2, y = (b + rows - d) / 2
  return [x - r, y - r, x + r, y + r]
}

function checkSpacing(every) {
  if (!Number.isFinite(every) || every <= 0) throw new RangeError('every must be a positive finite number of cells')
}

// A frame about a field: 'plain' is one line, 'ruled' a thick and a thin one,
// 'scaled' has a band between them, chequered at every so many cells, and
// 'runes' has words cut in it. It says what lies within it as its `field`.
export function frame([left, top, right, bottom], { kind = 'ruled', round = false, every = 1, words = '', ink = INK } = {}) {
  const cx = (left + right) / 2, cy = (top + bottom) / 2, w = right - left, h = bottom - top
  // The line round the field, or one that far outside it.
  const about = (off) => (round ? ringPoints(cx, cy, w / 2 + off, w / 2 + off, { n: 180 }) : rectPoints(left - off, top - off, w + off * 2, h + off * 2))
  const draw = (off, w) => poly(about(off), { ink, w, waver: 0.7, step: 1, seed: 40 + Math.round(off * 100) })
  let over = '', field = path(about(0), { closed: true, waver: 0.7, step: 1, seed: 40 })
  const kinds = {
    plain: () => draw(0, 2.6),
    ruled: () => draw(0, 1.4) + draw(0.16, 4),
    scaled: () => {
      checkSpacing(every)
      let squares = ''
      if (round) for (let i = 0, n = Math.round((Math.PI * w) / every / 2) * 2; i < n; i += 2) squares += trace([...ringPoints(cx, cy, w / 2 + 0.07, w / 2 + 0.07, { from: (i / n) * Math.PI * 2, to: ((i + 1) / n) * Math.PI * 2 }), ...ringPoints(cx, cy, w / 2 + 0.23, w / 2 + 0.23, { from: (i / n) * Math.PI * 2, to: ((i + 1) / n) * Math.PI * 2 }).reverse()], true)
      else {
        const run = (from, to, at) => { for (let a = from; a < to - 0.01; a += every * 2) squares += trace(at(a, Math.min(to, a + every)), true) }
        run(left, right, (a, b) => [[a, top - 0.23], [b, top - 0.23], [b, top - 0.07], [a, top - 0.07]])
        run(left, right, (a, b) => [[a, bottom + 0.07], [b, bottom + 0.07], [b, bottom + 0.23], [a, bottom + 0.23]])
        run(top, bottom, (a, b) => [[left - 0.23, a], [left - 0.23, b], [left - 0.07, b], [left - 0.07, a]])
        run(top, bottom, (a, b) => [[right + 0.07, a], [right + 0.07, b], [right + 0.23, b], [right + 0.23, a]])
      }
      return draw(0, 1.4) + draw(0.3, 3) + `<path d="${squares}" fill="${ink}"/>`
    },
    runes: () => {
      const size = 0.5, off = 0.44
      let cut = ''
      if (round) cut = runes(words, ringPoints(cx, cy, w / 2 + off, w / 2 + off, { from: -Math.PI, to: Math.PI, n: 240 }).slice(0, -1), { size, spread: 0.985, ink, eased: false }).names
      else cut = [[[left, top - off], [right, top - off]], [[left, bottom + off], [right, bottom + off]]].map((way) => runes(words, way, { size, ink }).names).join('')
      return draw(0, 1.4) + draw(0.86, 1.4) + draw(1, 3.4) + cut
    },
  }
  if (!kinds[kind]) throw new Error(`there is no such frame as ${kind}: choose from ${Object.keys(kinds).join(', ')}`)
  over = kinds[kind]()
  return Object.assign(part({ over }), { field })
}

// ---- Titles ---------------------------------------------------------------
// A panel to write on, centred at x, y: 'ruled', 'notched' at its corners, or
// a 'scroll'. The map does not show through it.
export function panel(x, y, w, h, { kind = 'notched', ink = INK } = {}) {
  const l = x - w / 2, t = y - h / 2, r = x + w / 2, b = y + h / 2, o = { ink, waver: 0.5, step: 0.8, fill: 'none', seed: 7 }
  const notched = (off, cut) => {
    const [a, c, d, e] = [l + off, t + off, r - off, b - off], bite = (cx, cy, from) => ringPoints(cx, cy, cut, cut, { from: deg(from), to: deg(from - 90), n: 5 })
    return [...bite(a, c, 90), ...bite(d, c, 180), ...bite(d, e, 270), ...bite(a, e, 360)]
  }
  const kinds = {
    ruled: () => poly(rectPoints(l, t, w, h), { ...o, fill: LAND, w: 3.2 }) + poly(rectPoints(l + 0.13, t + 0.13, w - 0.26, h - 0.26), { ...o, w: 1.2 }),
    notched: () => poly(notched(0, 0.3), { ...o, fill: LAND, w: 2.8 }) + poly(notched(0.13, 0.3), { ...o, w: 1.1 }),
    scroll: () => {
      // Two rolls, with the sheet hanging between them.
      const roll = 0.17, wide = 0.22, bar = (cy) => poly([[l - wide, cy - roll], [r + wide, cy - roll], [r + wide + 0.09, cy], [r + wide, cy + roll], [l - wide, cy + roll], [l - wide - 0.09, cy]], { ...o, fill: LAND, w: 2 }) +
        [[l - wide + 0.02, -1], [r + wide - 0.02, 1]].map(([ex, side]) => `<path d="${quill(ringPoints(ex, cy, 0.1, 0.13, { from: side > 0 ? 0.4 : Math.PI + 0.4, to: side > 0 ? 5.6 : Math.PI + 5.6 }).map(([px, py]) => [px, py]), [1.6, 1, 0.5])}" fill="${ink}"/>`).join('')
      let shade = ''
      for (let u = l + 0.1; u < r; u += 0.11) shade += flick([u, t + roll + 0.02], [u + 0.02, t + roll + 0.1 + (Math.sin(u * 7) + 1) * 0.035], 1.1) + flick([u, b + roll - 0.02], [u + 0.02, b + roll * 0.45], 1)
      return poly([[l, t], [r, t], [r - 0.05, y - h * 0.15], [r, b], [l, b], [l + 0.05, y + h * 0.12]], { ...o, fill: LAND, w: 2, step: 0.4, waver: 1 }) + bar(t) + bar(b) + `<path d="${shade}" fill="${ink}"/>`
    },
  }
  if (!kinds[kind]) throw new Error(`there is no such panel as ${kind}: choose from ${Object.keys(kinds).join(', ')}`)
  return part({ panels: kinds[kind](), clear: [{ x: l - 0.3, y: t - 0.25, w: w + 0.6, h: h + 0.5, of: { name: 'a panel' } }] })
}
// A title in a panel made to its measure, centred at x, y. Each of the rows is
// its words, or [words, { … }] with the settings of a label. The first is
// lettered as a title and the rest as notes.
export function cartouche(x, y, rows, { kind, pad = 0.55, ink = INK } = {}) {
  const set = (typeof rows === 'string' ? [rows] : rows).flatMap((row, i) => {
    const [all, own = {}] = [row].flat(), kind = own.kind ?? (i ? 'note' : 'title'), hand = { font: 'hand', ...HANDS[kind], size: i ? 0.46 : 1, ink, ...own, kind }
    return all.split('\n').map((words) => ({ words, hand, size: hand.size, wide: measure(hand.caps ? words.toUpperCase() : words, hand) }))
  })
  const high = set.reduce((sum, { size }, i) => sum + size * (i ? 1.25 : 0.95), 0), wide = Math.max(...set.map((row) => row.wide))
  let foot = y - high / 2
  // The rolls of a scroll take up some of its height.
  return together(panel(x, y, wide + pad * 2.4, high + pad * 1.7 + (kind === 'scroll' ? 0.34 : 0), { kind, ink }), set.map(({ words, hand, size }, i) => { foot += size * (i ? 1.25 : 0.95); return part({ names: label(words, [x, foot - size * 0.2], hand).names }) }))
}

// ---- Compass, scale and squares -------------------------------------------
// A compass star of r cells about x, y. points is 4, 8 or 16. north is where
// that lies, in degrees from the top of the sheet, and letters what stands at
// the four quarters from there round by the east: runes, if runic.
export function rose(x, y, r = 1.6, { points = 8, north = 0, letters = 'NESW', runic = false, ring = true, ink = INK } = {}) {
  const at = (a, far) => { const t = deg(north + a - 90); return [x + Math.cos(t) * far, y + Math.sin(t) * far] }, o = { ink, waver: 0.2, step: 0.6, seed: 5 }
  const spike = (a, far, wide) => {
    const tip = at(a, far), left = at(a - 45, wide), right = at(a + 45, wide)
    return poly([[x, y], left, tip], { ...o, fill: LAND, w: 1.3 }) + poly([[x, y], tip, right], { ...o, fill: ink, w: 1.3 })
  }
  let s = ''
  if (ring) {
    s += circle(x, y, r * 0.66, { ...o, w: 1.8, fill: LAND }) + circle(x, y, r * 0.6, { ...o, w: 0.9 })
    for (let i = 0; i < 64; i++) if (i % 4) s += line([at((i * 360) / 64, r * 0.6), at((i * 360) / 64, r * (i % 2 ? 0.635 : 0.66))], { ...o, w: 0.9, waver: 0 })
  }
  if (points > 8) for (let i = 0; i < 8; i++) s += spike(22.5 + i * 45, r * 0.52, r * 0.1)
  if (points > 4) for (let i = 0; i < 4; i++) s += spike(45 + i * 90, r * 0.7, r * 0.15)
  for (let i = 0; i < 4; i++) s += spike(i * 90, r * (i ? 0.95 : 1.08), r * 0.17)
  s += circle(x, y, r * 0.075, { ...o, fill: LAND, w: 1.3, n: 12 }) + blot(x, y, r * 0.025, { ink })
  const size = r * 0.3, words = [...letters].slice(0, 4).map((letter, i) => { const [px, py] = at(i * 90, r * (i ? 1.16 : 1.3)); return runic ? runes(letter, [px, py + size * 0.5], { size, ink }) : label(letter, [px, py + size * 0.34], { size, font: 'uncial', ink, kind: 'town' }) })
  const [px, py] = pt(x, y), hole = `<circle cx="${f(px)}" cy="${f(py)}" r="${f(r * CELL * (ring ? 0.72 : 0.3))}"/>`
  return together(part({ over: s, gaps: hole, clear: [{ x, y, r: r * 1.15, of: { name: 'the compass' } }] }), words.map(({ names, gaps }) => part({ names, gaps })))
}

// A scale from x, y to the east: so many lengths of `every` cells, each of
// them `step` of whatever is measured.
export function scaleBar(x, y, { every = 2, count = 4, step = 10, words = 'Miles', size = 0.36, ink = INK } = {}) {
  const deep = 0.14, o = { ink, waver: 0.3, step: 0.8, seed: 3 }, long = every * count
  let s = poly(rectPoints(x, y, long, deep), { ...o, fill: LAND, w: 1.4 }) + line([[x, y + deep / 2], [x + long, y + deep / 2]], { ...o, w: 0.9 })
  // The first length is parted in four, for measuring what is short.
  const halves = Array.from({ length: 4 }, (_, i) => [x + (i * every) / 4, every / 4]).concat(Array.from({ length: count - 1 }, (_, i) => [x + (i + 1) * every, every]))
  halves.forEach(([left, wide], i) => { s += `<path d="${trace(rectPoints(left, y + (i % 2 ? deep / 2 : 0), wide, deep / 2), true)}" fill="${ink}"/>` })
  const marks = Array.from({ length: count + 1 }, (_, i) => [line([[x + i * every, y - 0.09], [x + i * every, y + deep]], { ...o, w: 1.3 }), label(String(i * step), [x + i * every, y - 0.17], { size, ink })])
  return together(part({ over: s + marks.map(([tick]) => tick).join(''), clear: [{ x: x - 0.3, y: y - 0.6, w: long + 0.6, h: 1.3, of: { name: 'the scale' } }] }), [...marks.map(([, number]) => number), words && label(words, [x + long / 2, y + deep + size * 1.05], { size: size * 1.05, italic: true, ink })].filter(Boolean).map(({ names, gaps }) => part({ names, gaps })))
}

// The squares of a surveyed map over a field, `every` so many cells, for the
// distance between two places to be counted off. They are lettered along the
// top and numbered down the side unless named is false.
export function squares([left, top, right, bottom], { every = 2, named = true, ink = RED, opacity = 0.42 } = {}) {
  checkSpacing(every)
  const o = { ink, waver: 0.4, step: 2, w: 1, opacity, seed: 11 }
  let lines = ''
  const names = []
  const name = (i) => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26))
  for (let x = left, i = 0; x < right - 0.01; x += every, i++) { if (i) lines += line([[x, top], [x, bottom]], o); if (named) names.push(label(name(i), [Math.min(x + every / 2, right - 0.3), top + 0.42], { size: 0.32, ink })) }
  for (let y = top, i = 0; y < bottom - 0.01; y += every, i++) { if (i) lines += line([[left, y], [right, y]], o); if (named) names.push(label(String(i + 1), [left + 0.3, Math.min(y + every / 2, bottom - 0.2) + 0.1], { size: 0.32, ink })) }
  return together(part({ ways: lines }), names)
}

// ---- Off the sheet --------------------------------------------------------
// A fletched arrow whose head is at x, y, flying the way `turn` says, in
// degrees from east. Words go along it, on its upper side.
export function pointer(x, y, turn = 0, { length = 2.2, words, size = 0.4, ink = RED } = {}) {
  const c = Math.cos(deg(turn)), s = Math.sin(deg(turn)), at = (u, v) => [x + u * c - v * s, y + u * s + v * c]
  let d = quill([at(-length, 0), at(-length / 2, 0.015), at(-0.1, 0)], [2, 2.4, 2]) + trace([at(0.04, 0), at(-0.32, -0.12), at(-0.23, 0), at(-0.32, 0.12)], true)
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) d += flick(at(-length + 0.12 + i * 0.075, 0), at(-length - 0.06 + i * 0.075, side * 0.13), 1.6, side * 0.1)
  const upright = Math.cos(deg(turn)) >= -0.01, wide = words ? measure(words, { size, font: 'hand', italic: true }) : 0
  // Words longer than the arrow run on behind it.
  const middle = Math.min(-length / 2, -wide / 2 - 0.05), foot = at(middle, upright ? -0.2 : 0.2)
  const arrow = part({ over: `<path d="${d}" fill="${ink}"/>`, gaps: `<path d="${d}" stroke="#000" stroke-width="8" stroke-linejoin="round"/>`, clear: roomAlong(at(-length, 0), at(0, 0), 0.22) })
  return named(together(arrow, words && label(words, foot, { size, italic: true, ink, turn: upright ? turn : turn + 180 })), words ? `"${words}"` : 'an arrow')
}
// Room for all of something long and thin, from a to b.
const roomAlong = (a, b, r) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / r); return Array.from({ length: n + 1 }, (_, i) => { const [x, y] = mix(a, b, i / n); return { x, y, r } }) }

// A hand that points the way `turn` says, its finger's end at x, y.
export function hand(x, y, turn = 0, { size = 1.2, ink = INK } = {}) {
  const c = Math.cos(deg(turn)), s = Math.sin(deg(turn)), flip = c < -0.01 ? -1 : 1, at = ([u, v]) => { const a = (u - 1) * size, b = v * size * flip; return [x + a * c - b * s, y + a * s + b * c] }
  const draw = (points, width = [1, 1.7, 1]) => quill(smooth(points, { step: 0.06 }).map(at), width), shape = (points) => trace(smooth(points, { closed: true, step: 0.05 }).map(at), true)
  const palm = [[0.26, -0.13], [0.4, -0.165], [0.55, -0.15], [0.78, -0.115], [0.97, -0.1], [1, -0.07], [0.97, -0.035], [0.76, -0.03], [0.68, 0.0], [0.7, 0.045], [0.66, 0.1], [0.66, 0.15], [0.59, 0.19], [0.42, 0.2], [0.26, 0.14]]
  const cuff = [[0.02, -0.2], [0.24, -0.19], [0.28, 0], [0.24, 0.2], [0.02, 0.21], [0.05, 0]]
  const d = draw([...palm]) +
    // The thumb, the bent fingers, and a nail.
    draw([[0.4, -0.1], [0.52, -0.075], [0.62, -0.02], [0.6, 0.02], [0.5, 0.01], [0.42, -0.01]]) + draw([[0.69, 0.0], [0.58, 0.035], [0.52, 0.03]]) + draw([[0.7, 0.05], [0.68, 0.095], [0.56, 0.095], [0.51, 0.08]]) + draw([[0.66, 0.1], [0.65, 0.15], [0.55, 0.15], [0.5, 0.13]]) + draw([[0.93, -0.095], [0.93, -0.07], [0.97, -0.062]], 0.9) +
    trace(cuff.map(at), true)
  const braid = draw([[0.085, -0.2], [0.11, 0], [0.085, 0.2]], 1.3) + draw([[0.19, -0.19], [0.225, 0], [0.19, 0.2]], 1.3)
  let shade = ''
  for (let i = 0; i < 9; i++) shade += flick(at([0.3 + i * 0.035, 0.155 + (i < 4 ? i * 0.012 : 0.04)]), at([0.33 + i * 0.035, 0.09 + (i < 4 ? i * 0.012 : 0.03)]), 1)
  return named(part({
    over: `<path d="${shape(palm)}" fill="${LAND}"/><path d="${d}${shade}" fill="${ink}"/><path d="${braid}" fill="${LAND}"/>`,
    gaps: `<path d="${shape(palm)}" stroke="#000" stroke-width="8"/>`,
    clear: roomAlong(at([0.1, 0]), at([1, 0]), size * 0.22),
  }), 'a hand')
}

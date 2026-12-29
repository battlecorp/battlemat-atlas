// Names on a map, straight or along a line, and runes.
//
// The ink of the map breaks off round the letters of a name, and strewn trees
// keep off them, one letter at a time. So a name spread wide over a country
// has the country showing through it. Where the letters are close, nothing is
// left between them, for it would be read as one of them.
import { CELL, INK, FACES, hash, pt, f, quill, deg } from '../ink/pen.mjs'
import { letters } from '../ink/letters.mjs'
import { part, RED } from './part.mjs'
import { mix, trace, smooth, course } from './geometry.mjs'

// How each kind of name is lettered: sizes and spacing in cells. lift is how
// far the foot of the letters stands above the line they follow, for their
// size. At about -0.3 the line runs through the middle of them. From 0 up they
// stand clear of it, its bends and their own tails, as a river's name does. At
// about -1 they hang below it, as a range's does, at the feet of its peaks. It
// has a second lift, for where the line goes up and down the sheet: there the
// peaks reach out to the side.
export const HANDS = {
  realm: { size: 0.95, spacing: 0.62, ink: RED, caps: true },
  region: { size: 0.62, spacing: 0.3, ink: RED, caps: true },
  range: { size: 0.56, spacing: 0.2, ink: RED, caps: true, lift: [-1.1, -2.7] },
  wood: { size: 0.56, spacing: 0.08, ink: RED },
  sea: { size: 0.9, spacing: 0.3, italic: true },
  water: { size: 0.42, spacing: 0.05, italic: true, lift: 0.4 },
  city: { size: 0.52, spacing: 0.02 },
  town: { size: 0.4, spacing: 0.01 },
  note: { size: 0.34, italic: true },
  title: { size: 1.4, font: 'uncial' },
}
const capitals = (words) => words.replace(/&#?\w+;|[^&]+/g, (s) => (s[0] === '&' ? s : s.toUpperCase()))

// Whether letters going this way would stand on their heads. Down the sheet,
// and a little back from it, they need not.
const backward = (dx, dy) => dx < 0 && -dx > Math.abs(dy) * 0.35
// Where each letter of a row stands: [x, y, turn], x and y the left end of its
// foot. where is a point, or the points of a line to follow. Letters that would
// stand on their heads go along the line the other way.
function setOut(widths, where, { size, spacing, anchor = 'middle', turn = 0, lift = -0.33, spread, at = 0.5, eased = true }) {
  const wide = widths.reduce((sum, w) => sum + w * size, 0), gaps = widths.length - 1
  if (typeof where[0] === 'number') {
    const c = Math.cos(deg(turn)), s = Math.sin(deg(turn)), long = wide + spacing * gaps
    let along = { start: 0, middle: -long / 2, end: -long }[anchor]
    return widths.map((w) => { const place = [where[0] + along * c, where[1] + along * s, turn]; along += w * size + spacing; return place })
  }
  const clear = lift >= 0 || lift < -0.7 || lift.length === 2
  // The line goes round its corners as the peaks and rivers on it do. Letters
  // that stand on it follow the drift of its wandering, and not its every turn.
  let way = course(eased ? smooth(where) : where)
  if (!clear && eased && where.length > 3) way = course(smooth(way.every(Math.max(1.2, way.length / 8))))
  const gap = spread ? Math.max(size * 0.06, (way.length * spread - wide) / Math.max(1, gaps)) : spacing, long = wide + gap * gaps, middle = way.length * at
  const [ax, ay] = way.at(middle - long / 2), [bx, by] = way.at(middle + long / 2), sign = backward(bx - ax, by - ay) ? -1 : 1
  let along = -long / 2
  const offs = widths.map((w) => { const off = along + (w * size) / 2; along += w * size + gap; return off })
  // Beside one, a name has an arc of its own, and so has each letter of one that
  // is spread out, which goes on as it was past the ends of the line.
  const arc = clear && !spread && beside(way, middle, long, { lift, size })
  const own = (off, w) => { const half = (w * size) / 2, so = middle + off * sign, on = Math.max(half, Math.min(way.length - half, so)); return beside(way, on, w * size, { lift, size, sign })((so - on) * sign) }
  return (clear && spread ? evenly(offs, widths, size, own) : offs).map((off, i) => {
    const w = widths[i], back = (w * size) / 2, up = clear ? 0 : lift * size
    const [x, y, heading] = arc ? arc(off) : clear ? own(off, w) : way.at(middle + off * sign)
    const a = clear || sign > 0 ? heading : heading + Math.PI, c = Math.cos(a), s = Math.sin(a)
    return [x - c * back + s * up, y - s * back - c * up, (a * 180) / Math.PI]
  })
}
// Where to set letters beside a line for even spaces between them, when they
// close up inside its bends and open out round them. They begin and end where
// they did, unless they would touch.
function evenly(offs, widths, size, own) {
  const half = widths.map((w) => (w * size) / 2), whole = offs.at(-1) - offs[0], sum = (list) => list.reduce((all, one) => all + one, 0)
  for (let k = 0; k < 8; k++) {
    const seen = offs.map((off, i) => { const [x, y, a] = own(off, widths[i]); return [x + Math.sin(a) * size * 0.3, y - Math.cos(a) * size * 0.3] })
    const far = seen.slice(1).map(([x, y], i) => Math.hypot(x - seen[i][0], y - seen[i][1])), room = far.map((_, i) => half[i] + half[i + 1])
    const space = (sum(far) - sum(room)) / far.length, least = size * 0.06, steps = far.map((d, i) => ((offs[i + 1] - offs[i]) * (Math.max(least, space) + room[i])) / (d || 1))
    const long = sum(steps), scale = space > least ? whole / long : 1, from = space > least ? offs[0] : offs[0] - (long - (offs.at(-1) - offs[0])) / 2
    offs = steps.reduce((list, step) => [...list, list.at(-1) + step * scale], [from])
  }
  return offs
}
// An arc for letters to stand on beside a line, `long` in all, about a place
// so far along it. It goes as that stretch of the line does, clear of whatever
// bends there are in it. This gives [x, y, heading] at a distance from its middle.
function beside(way, middle, long, { lift, size, sign }) {
  const about = Math.max(Math.min(long, way.length) / 2, Math.min(way.length - Math.min(long, way.length) / 2, middle))
  const reach = Math.max(long, 2) / 2 + size * 0.6, from = Math.max(0, about - reach), to = Math.min(way.length, about + reach), n = 24
  const stretch = Array.from({ length: n * 2 }, (_, i) => way.at(from + ((to - from) * (i + 0.5)) / (n * 2)))
  const mean = (list) => [0, 1].map((k) => list.reduce((sum, p) => sum + p[k], 0) / list.length)
  const [ox, oy] = mean(stretch), [px, py] = mean(stretch.slice(0, n)), [qx, qy] = mean(stretch.slice(n)), dir = sign ?? (backward(qx - px, qy - py) ? -1 : 1)
  const a = Math.atan2((qy - py) * dir, (qx - px) * dir), c = Math.cos(a), s = Math.sin(a)
  // Seen from the middle of the stretch, along it and up from it, this is the
  // bow that lies closest to it, though never so bent that the letters fan out.
  const seen = ([x, y]) => [(x - ox) * c + (y - oy) * s, (x - ox) * s - (y - oy) * c]
  const flat = stretch.map(seen), sum = (of) => flat.reduce((all, [u, v]) => all + of(u, v), 0)
  const uu = sum((u) => u * u) || 1, skew = sum((u) => u ** 3) / uu, bow = (u) => u * u - skew * u - uu / flat.length, most = 0.5 / Math.max(long, 1.5)
  const slope = sum((u, v) => u * v) / uu, bend = Math.max(-most, Math.min(most, sum((u, v) => v * bow(u)) / (sum((u) => bow(u) ** 2) || 1)))
  const [level, upright = level] = [lift].flat(), up = (level + (upright - level) * s * s) * size
  const arc = (u) => slope * u + bend * bow(u), side = up < 0 ? -1 : 1, [here] = seen(way.at(about))
  // How far the line comes over it. Another reach, beyond the letters, is let be.
  const over = way.every(0.06).map(seen).filter(([u]) => Math.abs(u - here) < long / 2 + size * 0.6).map(([u, v]) => (v - arc(u)) * side).sort((p, q) => p - q)
  let top = over.reduce((best, h) => (Math.abs(h) < Math.abs(best) ? h : best), over[0] ?? 0)
  for (const h of over) if (h > top && h < top + size * 1.4) top = h
  const line = course(Array.from({ length: 25 }, (_, i) => { const u = here + (i / 12 - 1) * reach, v = arc(u) + top * side + up; return [ox + u * c + v * s, oy + u * s - v * c] }))
  return (off) => line.at(line.length / 2 + off)
}
// Letters with tails, which want more room under them than the rest.
const TAILS = /[gjpqyçþ,;Q]/
// The room a row of letters wants: a circle about the middle of each, `up` from
// its foot, and others about their tails. If the row is not spread wide, there
// are more in the space between them. spaces is that same space, for the ink to
// break off in. A letter is { letter, width }.
function roomFor(places, list, size, of, { up = 0.3, r = 0.46 } = {}) {
  const about = ([x, y, turn], width, rise) => { const a = deg(turn), on = (width * size) / 2; return [x + Math.cos(a) * on + Math.sin(a) * rise * size, y + Math.sin(a) * on - Math.cos(a) * rise * size] }
  const clear = [], room = ([x, y], reach, more) => clear.push({ x, y, r: reach * size, soft: true, ...more, of })
  let spaces = '', last
  list.forEach(({ letter, width }, i) => {
    if (!letter.trim()) return
    const middle = about(places[i], width, up)
    room(middle, r)
    if (TAILS.test(letter)) room(about(places[i], width, -0.1), 0.24)
    const apart = last ? Math.hypot(middle[0] - last.middle[0], middle[1] - last.middle[1]) / size : Infinity
    if (apart < 2.4) for (let k = 1, n = Math.ceil(apart); k < n; k++) room(mix(last.middle, middle, k / n), r, { between: true })
    if (apart - (last?.width + width) / 2 < 0.8) spaces += trace([last.middle, middle])
    last = { middle, width }
  })
  return { clear, spaces: spaces && `<path d="${spaces}" fill="none" stroke="#000" stroke-width="${f(size * CELL * r * 1.7)}"/>` }
}

// A name. where is a place [x, y], the middle of its foot unless anchor says
// 'start' or 'end', or a list of points for it to follow: a range's spine, a
// river's course. kind is one of HANDS, any of whose settings can be given
// instead. On a line, `at` is how far along its middle is, from 0 to 1, and
// spread stretches it over that part of the line. At a place, turn tilts it, in
// degrees, and '\n' starts a new row.
export function label(words, where, { kind = 'town', ...given } = {}) {
  if (!HANDS[kind]) throw new Error(`there is no such lettering as ${kind}: choose from ${Object.keys(HANDS).join(', ')}`)
  const { size, font = 'hand', italic = false, spacing = 0, ink = INK, caps, opacity, leading = 1.12, ...set } = { ...HANDS[kind], ...given }
  if (set.lift >= 0 && !caps && TAILS.test(words)) set.lift += 0.24
  let names = '', gaps = ''
  const clear = [], of = { name: `"${words.replaceAll('\n', ' ')}"` }
  words.split('\n').forEach((row, k) => {
    const list = letters(caps ? capitals(row) : row, { font, italic }), widths = list.map((one) => one.width)
    const places = setOut(widths, typeof where[0] === 'number' ? [where[0], where[1] + k * size * leading] : where, { size, spacing, ...set })
    // A penman's letters are none of them quite level.
    const xs = [], ys = [], turns = []
    places.forEach(([x, y, turn], i) => {
      const [px, py] = pt(x, y), luck = font === 'hand' ? hash(Math.round(x * 90), Math.round(y * 90), i) - 0.5 : 0
      xs.push(f(px)); ys.push(f(py + luck * size * CELL * 0.03)); turns.push(f(turn + luck * 2.4))
    })
    const text = (paint) => `<text x="${xs.join(' ')}" y="${ys.join(' ')}" rotate="${turns.join(' ')}" font-family="'${FACES[font][0][0]}', serif" font-size="${f(size * CELL)}"${italic ? ' font-style="italic"' : ''} ${paint}>${list.map((one) => one.letter).join('')}</text>`
    names += text(`fill="${ink}"${opacity ? ` opacity="${opacity}"` : ''}`)
    gaps += text(`stroke="#000" stroke-width="${f(size * CELL * 0.26)}" stroke-linejoin="round"`)
    const room = roomFor(places, list, size, of)
    clear.push(...room.clear); gaps += room.spaces
  })
  return part({ names, gaps, clear })
}

// ---- Runes ----------------------------------------------------------------
// The Old English futhorc, cut in straight strokes. Each rune is its width and
// its strokes, as points across and down, for a height of 1.
const STAVE = [[0, 0], [0, 1]]
const RUNES = {
  a: [0.42, STAVE, [[0, 0], [0.3, 0.2], [0.42, 0.06]], [[0, 0.3], [0.36, 0.54]]],
  æ: [0.36, STAVE, [[0, 0], [0.36, 0.24]], [[0, 0.28], [0.36, 0.52]]],
  b: [0.36, STAVE, [[0, 0], [0.36, 0.24], [0, 0.5], [0.36, 0.76], [0, 1]]],
  c: [0.36, STAVE, [[0, 0.42], [0.36, 1]]],
  d: [0.5, [[0, 0], [0, 1], [0.5, 0], [0.5, 1], [0, 0]]],
  e: [0.5, [[0, 1], [0, 0], [0.25, 0.3], [0.5, 0], [0.5, 1]]],
  f: [0.42, STAVE, [[0, 0.34], [0.42, 0.04]], [[0, 0.62], [0.36, 0.36]]],
  g: [0.5, [[0, 0], [0.5, 1]], [[0.5, 0], [0, 1]]],
  h: [0.5, STAVE, [[0.5, 0], [0.5, 1]], [[0, 0.28], [0.5, 0.5]], [[0, 0.5], [0.5, 0.72]]],
  i: [0.08, [[0.04, 0], [0.04, 1]]],
  j: [0.44, [[0.22, 0], [0.22, 0.3], [0.44, 0.5], [0.22, 0.7], [0, 0.5], [0.22, 0.3]], [[0.22, 0.7], [0.22, 1]]],
  l: [0.32, STAVE, [[0, 0], [0.32, 0.28]]],
  m: [0.5, [[0, 1], [0, 0], [0.5, 0.46]], [[0.5, 1], [0.5, 0], [0, 0.46]]],
  n: [0.44, [[0.22, 0], [0.22, 1]], [[0, 0.36], [0.44, 0.6]]],
  o: [0.42, STAVE, [[0, 0], [0.3, 0.2], [0.42, 0.06]], [[0, 0.3], [0.3, 0.5], [0.42, 0.36]]],
  œ: [0.46, [[0.02, 1], [0.44, 0.42], [0.23, 0.04], [0.02, 0.42], [0.44, 1]]],
  p: [0.46, STAVE, [[0, 0], [0.26, 0.24], [0.46, 0.02]], [[0, 1], [0.26, 0.76], [0.46, 0.98]]],
  r: [0.4, STAVE, [[0, 0], [0.36, 0.22], [0, 0.46], [0.4, 1]]],
  s: [0.34, [[0, 0], [0, 0.62], [0.34, 0.38], [0.34, 1]]],
  t: [0.5, [[0.25, 0], [0.25, 1]], [[0, 0.28], [0.25, 0], [0.5, 0.28]]],
  þ: [0.34, STAVE, [[0, 0.24], [0.34, 0.5], [0, 0.76]]],
  u: [0.42, [[0, 1], [0, 0], [0.42, 0.28], [0.42, 1]]],
  w: [0.34, STAVE, [[0, 0], [0.34, 0.2], [0, 0.42]]],
  x: [0.5, [[0.25, 0], [0.25, 1]], [[0, 0.04], [0.25, 0.46], [0.5, 0.04]]],
  y: [0.44, [[0, 1], [0, 0], [0.44, 0.28], [0.44, 1]], [[0.22, 0.5], [0.22, 1]]],
  ŋ: [0.46, [[0.02, 0], [0.44, 0.5], [0.02, 1]], [[0.44, 0], [0.02, 0.5], [0.44, 1]]],
  ' ': [0.16, [[0.08, 0.46], [0.08, 0.54]]],
  '.': [0.16, [[0.08, 0.26], [0.08, 0.34]], [[0.08, 0.66], [0.08, 0.74]]],
}
// Letters the futhorc has no rune for, and pairs it has one for.
const SPELT = [['th', 'þ'], ['ng', 'ŋ'], ['ae', 'æ'], ['oe', 'œ'], ['qu', 'cw'], ['q', 'c'], ['k', 'c'], ['v', 'u'], ['z', 's'], ['ð', 'þ']]
// Words in runes, placed as a label is, with a point between one word and the
// next. size is the height of a rune.
export function runes(words, where, { size = 0.5, spacing = size * 0.24, ink = INK, weight = 1, lift = -0.5, ...set } = {}) {
  let spelt = words.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  for (const [from, to] of SPELT) spelt = spelt.replaceAll(from, to)
  const list = [...spelt].map((letter) => { if (!RUNES[letter]) throw new Error(`there is no rune for ${letter} in "${words}"`); return RUNES[letter] }), widths = list.map(([wide]) => wide)
  const places = setOut(widths, where, { size, spacing, lift, ...set })
  let d = ''
  list.forEach(([, ...strokes], i) => {
    const [x, y, turn] = places[i], c = Math.cos(deg(turn)) * size, s = Math.sin(deg(turn)) * size, thick = size * CELL * 0.1 * weight
    for (const stroke of strokes) for (let k = 0; k < stroke.length - 1; k++) {
      d += quill([stroke[k], stroke[k + 1]].map(([u, v]) => [x + u * c - (v - 1) * s, y + u * s + (v - 1) * c]), [thick * 1.15, thick * 0.9])
    }
  })
  const { clear, spaces } = roomFor(places, widths.map((width) => ({ letter: 'x', width })), size, { name: `"${words}" in runes` }, { up: 0.5, r: 0.58 })
  return part({ names: `<path d="${d}" fill="${ink}"/>`, gaps: `<path d="${d}" stroke="#000" stroke-width="${f(size * CELL * 0.24)}"/>${spaces}`, clear })
}

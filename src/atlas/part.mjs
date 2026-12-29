// What a map of lands is put together from.
//
// Everything drawn in this directory is a part: a mountain, a wood, a river, a
// name. A part is its own picture, and turns into its SVG wherever a string is
// wanted, so it can stand on a sheet beside any other drawing. It also knows
// more than its picture, for a chart (chart.mjs) to settle it among others:
//
//   its layers   SVG by where it goes in the drawing, listed in LAYERS below
//   marks        what stands up off the ground, each { x, y, w, h, svg } with
//                its foot at x, y. The nearer hide the farther. A mark that is
//                loose, 'land' or 'sea', keeps to it and gives way to clearings.
//                Its shade, if it has one, lies on the ground under all of them
//   clear        the room it wants, which loose marks leave it. A box
//                { x, y, w, h } or a circle { x, y, r } is kept clear of all of
//                a mark. An { area } or a { line, r } only of its foot, so that
//                a peak can stand in front of a road. With only: 'sea' it is
//                for what is strewn on the sea, and 'land' likewise. With
//                soft: true, as letters are, it is left clear of what it
//                would cover much of: trees, but not of a mountain's flank.
//                With between: true, as the space from one letter to the next
//                is, only of what is low: a peak may be seen there. of says
//                whose it is, for `clashes` to tell of
//   lands        the areas of dry land, if it has any
//   gaps         what the ink of the map breaks off for, as SVG in black
//
// Parts carry no ids, so any of them can be put together, in any order, as
// often as they are wanted.
import { INK, poly, line, quill, flick } from '../ink/pen.mjs'
import { nearest, inside, bounds, trace, smooth, mix } from './geometry.mjs'
import { centre, groundOf, overlap } from '../core/polygon.mjs'

export const LAND = '#f2e8cf', SEA = '#e6d8b8', RED = '#9c2f1b'
// Pigments for a wash of colour, as thin as they were laid on.
export const TINTS = { woad: '#6d93ad', verdigris: '#7fa883', ochre: '#d0a04c', madder: '#c0674e', umber: '#94765a', plum: '#8d6f93' }

// In the order they are drawn. The marks stand on the ways. Banks, water, ground
// and wash end at the shore, and the ink of all but the last four breaks off
// round lettering.
//   shoals   colour on open water         ways    roads, tracks and borders
//   sea      lines on it                  wash    colour, laid over land and ink
//   land     the ground                   panels  what covers the map, for a title
//   shore    the line round it            names   lettering
//   banks    the sides of rivers, lakes   over    scales, a compass, the frame
//   water    what is between them
//   ground   what lies flat on the land: furrows, contours, a lake's ripples
//   shade    what the marks throw on it, in black, for the ground to show through
export const LAYERS = ['shoals', 'sea', 'land', 'shore', 'banks', 'water', 'ground', 'ways', 'shade', 'marks', 'wash', 'panels', 'names', 'over']
const LISTS = ['marks', 'clear', 'lands']

class Part {
  constructor(layers) { Object.assign(this, layers) }
  toString() { return LAYERS.map((layer) => (layer === 'marks' ? standing(this.marks) : layer === 'shade' ? shadow(this.shade, this.marks) : this[layer] ?? '')).join('') }
}
export const part = (layers) => new Part(layers)

// Shade as it falls, with that of some marks, and no darker where two lots of it
// meet.
export function shadow(shade = '', marks = []) {
  const all = shade + marks.map((mark) => mark.shade ?? '').join('')
  return all && `<g fill="${INK}" opacity=".3">${all}</g>`
}

// Several parts as one, in the order given. Lists of parts are opened up, and
// anything false is left out. Plain SVG is drawn over the rest.
export function together(...parts) {
  const all = {}
  for (const one of parts.flat(Infinity)) {
    if (!one) continue
    const from = typeof one === 'string' ? { over: one } : one
    for (const key of [...LAYERS, 'gaps', 'clear', 'lands']) {
      if (from[key]) all[key] = LISTS.includes(key) ? [...(all[key] ?? []), ...from[key]] : (all[key] ?? '') + from[key]
    }
  }
  return part(all)
}

// A drawing that stands with its foot at x, y, w across and h tall. What is set
// down by hand stays where it is put, and is given room.
export const stand = (x, y, w, h, svg) => part({ marks: [{ x, y, w, h, svg }], clear: [{ x: x - w / 2, y: y - h, w, h, of: { name: 'a drawing' } }] })
// A part as one thing with one name, a drawing with its words, which `clashes`
// will not find in its own way.
export const named = (one, name) => { const of = { name }; return part({ ...one, clear: (one.clear ?? []).map((c) => ({ ...c, of })) }) }
// A part laid over all the rest, frame and all, for the margins of a map.
export const atop = (one) => part({ over: String(one), clear: one.clear, gaps: one.gaps })
// Pens for a small drawing of your own, set out in units of its size about its
// foot, with y up the sheet. Hand their strokes to `stand`:
//
//   const cairn = (x, y, size = 0.5) => { const p = sketch(x, y, size); return stand(x, y, size, size, p.face([[-0.4, 0], [0, 0.9], [0.4, 0]]) + p.line([[-0.2, 0.4], [0.2, 0.4]])) }
//
//   at       a point of it, in cells           curve   a stroke through points, smoothed
//   face     a surface, which hides what is    body    a surface with a smooth edge
//            behind it                         shade   strokes from one line, a to b,
//   dark     one that is all ink                       to another, c to d
//   line     a line from point to point
export function sketch(x, y, size, { ink = INK, seed = 1, fill = LAND } = {}) {
  const at = ([u, v]) => [x + u * size, y - v * size], thin = Math.min(1.5, 0.9 + size * 0.5), set = { waver: 0.25, step: 0.4, seed, ink }
  return {
    at,
    face: (points, o = {}) => poly(points.map(at), { fill, w: thin, ...set, ...o }),
    dark: (points) => poly(points.map(at), { fill: ink, w: 0.6, ...set }),
    line: (points, w = 1) => line(points.map(at), { w: thin * w, ...set }),
    curve: (points, width = [0.6, 1.6, 0.6]) => `<path d="${quill(points.length > 2 ? smooth(points.map(at), { step: Math.min(size * 0.06, 0.08) }) : points.map(at), width)}" fill="${ink}"/>`,
    body: (points, o = {}) => `<path d="${trace(smooth(points.map(at), { closed: true, step: Math.min(size * 0.05, 0.08) }), true)}" fill="${o.fill ?? fill}" stroke="${ink}" stroke-width="${o.w ?? thin}" stroke-linejoin="round"/>`,
    shade: (a, b, c, d, n, w = 1.1) => `<path d="${Array.from({ length: n }, (_, i) => flick(at(mix(a, b, (i + 0.5) / n)), at(mix(c, d, (i + 0.5) / n)), w)).join('')}" fill="${ink}"/>`,
  }
}
// Many drawings strewn about, as a wood is of trees. They keep to the land, or
// to the sea, and give way to whatever else is on the map.
export const strewn = (parts, loose = 'land') => part({ marks: parts.flatMap(({ marks }) => marks.map((mark) => ({ ...mark, loose }))) })

// Marks as SVG, from the farthest to the nearest.
export const standing = (marks = []) => [...marks].sort((a, b) => a.y - b.y || a.x - b.x).map(({ svg }) => svg).join('')

// ---- Giving way -----------------------------------------------------------
const boxOf = (c) => {
  if (c.line || c.area) { const [x0, y0, x1, y1] = bounds(c.line ?? c.area), r = c.r ?? 0; return [x0 - r, y0 - r, x1 + r, y1 + r] }
  return c.r ? [c.x - c.r, c.y - c.r, c.x + c.r, c.y + c.r] : [c.x, c.y, c.x + c.w, c.y + c.h]
}
const within = (c, x, y) => (c.r ? Math.hypot(x - c.x, y - c.y) < c.r : x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h)
// Points all over the face of a mark, which narrows to its top, and down one of
// its sides, -1 or 1.
function face({ x, y, w, h }) {
  const points = [], rows = Math.ceil(h / 0.2)
  for (let j = 0; j <= rows; j++) {
    const half = (w / 2) * (1 - (0.85 * j) / rows), across = Math.ceil(half / 0.1)
    for (let i = -across; i <= across; i++) points.push([x + (half * i) / (across || 1), y - (h * j) / rows])
  }
  return points
}
const flank = ({ x, y, w, h }, side) => Array.from({ length: 17 }, (_, i) => [x + side * (w / 2) * (1 - (0.9 * i) / 16), y - (h * i) / 16])
function crowds({ x, y, w, h }, c) {
  const wide = Math.min(w / 2, 0.45)
  // A low thing hides what is just behind its foot, so it keeps its middle off.
  if (c.line) return nearest(c.line, [x, y - Math.min(h / 2, 0.25)])[2] < c.r + wide * 0.8
  return inside(c.area, x - wide, y) || inside(c.area, x + wide, y) || inside(c.area, x, y - Math.min(h, 0.4))
}
// How much of a mark letters may cover before it gives way to them, if it stands
// well over them and if it does not, and how much of either side of it. Its top
// they may not: a mountain is known by its summit, and a hill by its crest.
const HIDDEN = 0.16, SCRATCHED = 0.05, CUT = 0.34
// Nor may they leave no more than the foot of it to be seen on their far side.
const whole = (under) => { const first = under.indexOf(true); return first <= 0 || first >= under.length * 0.3 }
const top = ({ x, y, w, h }) => [[x - w * 0.14, y - h * 0.92], [x, y - h], [x + w * 0.14, y - h * 0.92]]
// The marks of a part that are left once the loose ones have given way.
export function settled({ marks = [], clear = [], lands = [] }) {
  const boxes = clear.map(boxOf)
  const dry = (x, y) => !lands.length || lands.some((land) => inside(land, x, y))
  return marks.filter((mark) => {
    if (!mark.loose) return true
    const { x, y, w, h } = mark, feet = [x - w * 0.35, x, x + w * 0.35]
    // On the land, it keeps the crown of a tree off the shore behind it too.
    if (mark.loose === 'sea' ? lands.length && feet.some((foot) => dry(foot, y)) : !feet.every((foot) => dry(foot, y)) || !dry(x, y - Math.min(h * 0.8, 0.5))) return false
    const near = clear.filter((c, i) => { const [x0, y0, x1, y1] = boxes[i]; return (!c.only || c.only === mark.loose) && x + w > x0 && x - w < x1 && y + 0.5 > y0 && y - h - 0.5 < y1 })
    if (near.some((c) => (c.line || c.area) && crowds(mark, c))) return false
    const rooms = near.filter((c) => !c.line && !c.area)
    if (!rooms.length) return true
    const tall = (c) => h > c.r * 4, points = face(mark), hard = rooms.filter((c) => !c.soft), soft = rooms.filter((c) => c.soft && !(c.between && tall(c)))
    const covers = (some) => (p) => some.some((c) => within(c, ...p)), hidden = (under) => under.filter(Boolean).length / under.length
    if (points.some(covers(hard)) || top(mark).some(covers(soft)) || hidden(points.map(covers(soft))) > (soft.every(tall) ? HIDDEN : SCRATCHED)) return false
    return [-1, 1].map((side) => flank(mark, side).map(covers(soft))).every((under) => hidden(under) <= CUT && whole(under))
  })
}

// ---- Looking it over ------------------------------------------------------
// What on a map is in the way of what: names that run into one another, or
// into a place that is not theirs, those that run over a shore, and those that
// run out of the field [left, top, right, bottom] if one is given, and by how
// many cells. Only what was set down by hand is looked at, for the rest gives
// way of itself. It is a list of sentences, to print while a map is being made:
// what cannot be seen from its numbers.
export function clashes(parts, field) {
  const { clear = [], lands = [] } = together(parts), things = new Map(), found = []
  for (const c of clear) if (c.of) things.set(c.of, [...(things.get(c.of) ?? []), c])
  const middle = (c) => (c.area ? centre(c.area) : c.r ? [c.x, c.y] : [c.x + c.w / 2, c.y + c.h / 2]), at = (c) => middle(c).map((n) => Math.round(n * 10) / 10).join(', ')
  // Letters want a little less than the room they take, and may brush. They may
  // lie on a roof, but two buildings cannot stand in one place.
  const meet = (a, b) => {
    if (a.area || b.area) return !a.soft && !b.soft && !a.line && !b.line && overlap(...[a, b].map((c) => groundOf(c)[0])) > 0.02
    if (a.r && b.r) return Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.95
    if (a.r) { const dx = Math.max(b.x - a.x, 0, a.x - b.x - b.w), dy = Math.max(b.y - a.y, 0, a.y - b.y - b.h); return Math.hypot(dx, dy) < a.r * 0.7 }
    return b.r ? meet(b, a) : Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.1
  }
  const list = [...things]
  list.forEach(([one, rooms], i) => {
    if (field) {
      const [x0, y0, x1, y1] = [0, 1, 2, 3].map((k) => Math[k < 2 ? 'min' : 'max'](...rooms.map((c) => boxOf(c)[k])))
      const over = [[field[0] - x0, 'too far left'], [field[1] - y0, 'too high'], [x1 - field[2], 'too far right'], [y1 - field[3], 'too low']].filter(([by]) => by > 0.05)
      if (over.length) found.push(`${one.name} runs off the map: ${over.map(([by, way]) => `${Math.ceil(by * 10) / 10} ${way}`).join(' and ')}`)
    }
    const dry = (c) => lands.some((land) => inside(land, ...middle(c))), letters = rooms.filter((c) => c.soft && !c.between), over = letters.find((c) => dry(c) !== dry(letters[0]))
    if (over) found.push(`${one.name} runs over the shore at ${at(over)}`)
    for (const [other, theirs] of list.slice(i + 1)) {
      const hit = rooms.find((a) => theirs.some((b) => meet(a, b)))
      if (hit) found.push(`${one.name} and ${other.name} are in each other's way at ${at(hit)}`)
    }
  })
  return found
}

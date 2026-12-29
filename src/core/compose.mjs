// Where things stand on a piece of ground, worked out as data for any style to draw.
//
// What is left to chance comes from the place itself. A thing gives way only to what
// was put down before it and to its near neighbours, so that a change in one corner
// leaves the rest of the ground as it was.
import { inside, bounds, scatter, meetings } from './geometry.mjs'
import { groundOf, offEdge, meets, between, centre, laid } from './polygon.mjs'
import { rng, seedAt } from './random.mjs'

// A piece of ground to put things on. keep is what stands there already, paths are
// ways { line, width } that stay open, and clear is ground to leave bare: each may be
// anything that `groundOf` takes. They are all treated alike, and nothing is put on them.
//
//   free(place, room)    whether a place [x, y], or an outline, is on the ground and at
//                        least `room` from whatever has been put down
//   take(...things)      puts things down, so that nothing else is put on them
//   strew(gap, make)     finds places about `gap` apart. make(luck, x, y) says what is to
//                        stand at each, as { r, ... } with r the room it wants, or gives
//                        null for nothing. share is how many of the places are used, from 0
//                        to 1, or a function of x and y. As it grows, more things come and
//                        none goes. lap is how far two of them may overlap, as a part of
//                        their size, and salt sets one strewing apart from the next
export function site(area, { keep = [], paths = [], clear = [], seed = 1 } = {}) {
  const taken = [], near = ([l, t, r, b], [m, n, s, u], room) => l < s + room && r > m - room && t < u + room && b > n - room
  const take = (...things) => { const all = opened(things); for (const thing of all) for (const one of groundOf(thing)) taken.push([one, bounds(one)]); return all }
  const free = (place, room = 0) => {
    if (typeof place[0] === 'number') return inside(area, ...place) && !taken.some(([one, box]) => near([...place, ...place], box, room) && (inside(one, ...place) || offEdge(one, place) < room))
    const mine = bounds(place)
    return place.every((p) => inside(area, ...p)) && !taken.some(([one, box]) => near(mine, box, room) && (meets(one, place) || (room > 0 && between(one, place) < room)))
  }
  const strew = (gap, make, { share = 1, lap = 0, salt = 0, stray = 0.75 } = {}) => {
    const found = []
    for (const [x, y] of scatter(area, gap, { seed: seed * 31 + salt, stray })) {
      // A place that is used at a low share comes before those that are not, and so it is
      // never put out by them.
      const luck = rng(seedAt(x, y, seed * 31 + salt)), rank = luck()
      if (rank >= (typeof share === 'function' ? share(x, y) : share)) continue
      const thing = make(luck, x, y)
      if (thing && free([x, y], thing.r * (1 - lap))) found.push([rank, { x, y, ...thing, seed: seedAt(x, y, seed + salt) }])
    }
    return found.filter(([rank, a]) => !found.some(([before, b]) => before < rank && Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * (1 - lap))).map(([, thing]) => thing)
  }
  take(...keep, ...paths, ...clear)
  return { area, seed, free, take, strew }
}

// Lists of things opened up. An area is a list too, of points, and stays as it is.
const opened = (things) => things.flatMap((one) => (Array.isArray(one) && typeof one[0]?.[0] !== 'number' ? opened(one) : [one]))

// Where ways, each { line, width }, come in over an outline: a list of places as
// [x, y, heading inwards in degrees].
export const entriesOf = (area, paths) => paths.flatMap(({ line }) => meetings([...area, area[0]], line).map(([x, y]) => { const [mx, my] = centre(area); return [x, y, (Math.atan2(my - y, mx - x) * 180) / Math.PI] }))

// What in a thing or a layout is a place, or is made of them, and what is a heading.
const PLACES = ['outline', 'front', 'floor', 'area', 'areas', 'line', 'lines', 'ladders', 'rails', 'at', 'hearth', 'middle', 'glade', 'altar', 'way', 'road', 'gorge', 'bridges', 'cave', 'hulls', 'things', 'rooms', 'door', 'doors', 'windows', 'decks', 'links', 'broken'], FACES = ['entrance', 'entrances'], TURNS = ['turn', 'fall']
// A thing, a list of them, a layout or an outline, set down somewhere else: turned about
// 0, 0 clockwise in degrees, and then moved by x and y. What each thing looks like stays as
// it was. What only holds for where it lay is left out: the `land` of a pass, and the
// `rects`, `cols`, `rows` and `up` of a house.
export function moved(one, x = 0, y = 0, turn = 0) {
  if (Array.isArray(one)) return typeof one[0] === 'number' ? [...laid([one], x, y, turn)[0], ...one.slice(2)] : one.map((each) => moved(each, x, y, turn))
  if (one === null || typeof one !== 'object') return one
  const { land, rects, cols, rows, up, ...there } = one, faced = (entry) => (typeof entry[0] === 'number' ? [...laid([entry], x, y, turn)[0], entry[2] + turn] : entry.map(faced))
  for (const key of PLACES) if (there[key]) there[key] = moved(there[key], x, y, turn)
  for (const key of FACES) if (there[key]) there[key] = faced(there[key])
  for (const key of TURNS) if (there[key] !== undefined) there[key] += turn
  if (there.x !== undefined) [there.x, there.y] = laid([[there.x, there.y]], x, y, turn)[0]
  return there
}

// One of the names in a table of weights, { oak: 3, birch: 1 }, by a number from 0 to 1.
export function chosen(weights, luck) {
  const all = Object.entries(weights)
  let left = luck * all.reduce((sum, [, weight]) => sum + weight, 0)
  for (const [name, weight] of all) if ((left -= weight) < 0) return name
  return all.at(-1)?.[0]
}

// ---- Drawing -----------------------------------------------------------------
// From the bottom of a picture up: what lies on the ground, what stands on it, and what
// is over everything.
const LAYERS = ['ground', 'low', 'high']
class Scene {
  constructor(things) { this.things = things; for (const layer of LAYERS) this[layer] = '' }
  toString() { return LAYERS.map((layer) => this[layer]).join('') }
}

// Layouts, or lists of things, as a picture in some style. drawn is how that style draws
// each kind of thing: { kind: [layer, (thing, r) => svg] }, and the layer may depend on the
// thing, as (thing) => layer. The ground, low and high of what it gives are there to be put
// among other drawings, and as a string it is all of them in that order. A thing of your own
// is { svg, layer }. Shadows fall to the right and down, so what lies that way is drawn
// after, and over them.
export function picture(layouts, drawn) {
  const things = layouts.flat().flatMap((one) => one.things ?? [one]), all = new Scene(things), at = (t) => (t.x === undefined ? -1e9 : t.x + t.y)
  for (const thing of [...things].sort((a, b) => at(a) - at(b))) {
    if (thing.svg !== undefined) { all[thing.layer ?? 'low'] += thing.svg; continue }
    const how = drawn[thing.kind]
    if (!how) throw new Error(`there is no such thing here as ${thing.kind}: choose from ${Object.keys(drawn).join(', ')}`)
    all[typeof how[0] === 'function' ? how[0](thing) : how[0]] += how[1](thing, rng(thing.seed ?? 1))
  }
  return all
}

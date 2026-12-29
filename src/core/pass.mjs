// A road through high ground, laid out as data like the camps and woods it may lead to.
// What rises on both sides of it is one field of heights, so that its ledges, its shade,
// what grows on it and where the snow lies all agree.
import { smooth, bounds, course, nearest, reading, meetings } from './geometry.mjs'
import { box, centre, groundOf } from './polygon.mjs'
import { hash, noise, seedAt } from './random.mjs'
import { site, entriesOf } from './compose.mjs'
import { blob, woodsOf, BIOMES } from './wilds.mjs'
import { terrain, reliefOf, slopeAt, above } from './terrain.mjs'

const DEG = 180 / Math.PI, polar = ([x, y], far, a) => [x + Math.cos(a) * far, y + Math.sin(a) * far]
const wayOf = (way, width) => (way.line ? { width, ...way } : { line: way, width })

// A pass over an area. road is a line, or { line, width }, that stays open and level all
// the way, and one is found if none is given. Ground beside it rises by about `height`
// cells, in ledges where it is steep.
//
//   gorge    true for a cleft across the road, or a line or { line, width } of your own.
//            Where the road meets it there is a bridge
//   cave     true for the mouth of a cave in a ledge that can be seen from the road
//   snow     how far down the snow has come, from 0 for none to 1 for all but the road
//   density  how much grows there, biome being one of BIOMES. Trees thin out higher up
//   every    how much higher each ledge is than the last. Fewer of them leave wider shelves
//   light    where light comes from, as `reliefOf` has it, and low, how low it stands
//
// keep is what stands there already, and clear is ground to leave bare. Each has level
// ground under it, however high up it is, down to the bank of the road. Gives { area, biome, ground, land, road, gorge,
// bridges, cave, entrances, things }, with land for `reading` heights from, and cave as
// [x, y, heading outwards in degrees].
export function passOf(area, { road, width = 1.4, height = 3.5, gorge = false, cave = false, snow = 0.35, density = 0.75, biome = 'pinewood', every = height * 0.42, light, low, keep = [], clear = [], seed = 1 } = {}) {
  const set = BIOMES[biome]
  if (!set) throw new Error(`there is no such country as ${biome}: choose from ${Object.keys(BIOMES).join(', ')}`)
  const box4 = bounds(area), [left, top, right, bottom] = box4, [cx, cy] = centre(area), level = right - left >= bottom - top, luck = (i, s) => hash(i, s, seed * 13), things = []
  const winding = (at, from, to, amid, stray, s) => smooth(Array.from({ length: 6 }, (_, i) => { const along = from + ((to - from) * i) / 5, off = amid + (luck(i, s) - 0.5) * stray; return at ? [along, off] : [off, along] }))
  const way = { kind: 'road', ...wayOf(road ?? winding(level, level ? left : top, level ? right : bottom, level ? cy : cx, (level ? bottom - top : right - left) * 0.36, 1), width) }, run = course(way.line)
  const cleft = gorge && { kind: 'ravine', floor: 'water', seed: seed * 3 + 1, ...wayOf(gorge === true ? winding(!level, level ? top : left, level ? bottom : right, level ? left + (right - left) * 0.63 : top + (bottom - top) * 0.63, 4.4, 2) : gorge, 2.2) }
  // High ground all over, with hills on it to either side, and the road cut down into it,
  // and into what has been levelled if that comes too near.
  const hills = [-1, 1].flatMap((side) => [0.12, 0.38, 0.64, 0.9].map((t, i) => { const [x, y, a] = run.at(run.length * (t + (luck(i, side + 4) - 0.5) * 0.14)); return { hill: polar([x, y], 5.2 + luck(i, side + 7) * 2.6, a + (side * Math.PI) / 2), r: 3.6 + luck(i, side + 10) * 2.4, height: height * (0.2 + luck(i, side + 13) * 0.5) } }))
  const placed = [...keep, ...clear].flatMap((one) => groundOf(one)).map((ground) => ({ level: ground, edge: 1.1 }))
  const land = terrain(box4, [{ plateau: box(cx, cy, (right - left) * 3, (bottom - top) * 3), height: height * 0.72 }, ...hills, { valley: way.line, width: way.width + 1.5, edge: height * 0.75 + 0.6 }, ...(cleft ? [{ valley: cleft.line, width: cleft.width + 0.9, edge: height * 0.5 + 0.6 }] : []), ...placed, ...(placed.length ? [{ valley: way.line, width: way.width + 0.3, edge: 1.2 }] : [])], { rough: 0.55, seed })
  const relief = reliefOf(land, { every, light, low, seed }), ledges = relief.things.filter((one) => one.kind === 'ledge'), high = (x, y) => reading(land, x, y) / height
  // A bridge reaches as far as it has to for the angle at which it crosses.
  const bridges = !cleft ? [] : meetings(way.line, cleft.line).map(([x, y, turn]) => {
    const [, , a] = course(cleft.line).every(0.25).reduce((best, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? p : best)), h = turn / DEG, half = Math.min(cleft.width * 1.6, cleft.width / 2 / Math.max(0.3, Math.abs(Math.sin(a - h)))) + 0.45, line = [polar([x, y], -half, h), polar([x, y], half, h)]
    return { kind: 'bridge', line, width: Math.max(1, way.width * 0.85), seed: seedAt(x, y, seed) }
  })
  const on = site(area, { keep: [...keep, ...bridges, ...ledges], paths: [way, ...(cleft ? [{ ...cleft, width: cleft.width + 0.4 }] : [])], clear, seed }), down = ([x, y]) => slopeAt(land, x, y).heading / DEG
  // The cave opens in whichever ledge the road comes nearest to, but not on to the road.
  let mouth = null
  if (cave) {
    const spots = ledges.flatMap((one) => { const line = course(one.line); return line.length < 4 ? [] : line.every(0.5).slice(3, -3).map(([x, y]) => [x, y, one.drop]) }).map(([x, y, drop]) => { const a = down([x, y]), front = polar([x, y], drop + 0.9, a); return [nearest(way.line, [x, y])[2], [x, y, drop, a], front] }).filter(([off, , front]) => off > way.width / 2 + 1.7 && off < 8 && on.free(front, 0.7)).sort(([a], [b]) => a - b)
    if (spots.length) { const [, [x, y, drop, a], front] = spots[0]; mouth = [...polar([x, y], drop * 0.6, a), a * DEG]; things.push({ kind: 'cave', x: mouth[0], y: mouth[1], r: 0.7, turn: mouth[2] - 90, seed: seedAt(x, y, seed) }); on.take({ x: front[0], y: front[1], r: 1 }, { x, y, r: 1.5 }) }
  }
  // What has come down off the ledges lies at the foot of them, but not on what is there.
  const open = site(area, { keep: [...keep, ...clear], paths: [way, ...(cleft ? [cleft] : [])] })
  for (const one of ledges) for (const [i, [x, y]] of course(one.line).every(1.1).entries()) {
    const a = down([x, y]), fate = hash(Math.round(x * 10), Math.round(y * 10), seed), out = polar([x, y], one.drop + 0.3 + fate * 0.5, a)
    if (i % 5 === 2 && fate < 0.45) { const area = blob(...polar([x, y], one.drop + 0.75, a), 1.1, 0.8, { seed: seedAt(x, y, seed) }); if (on.free(area)) { things.push({ kind: 'scree', area, fall: a * DEG, ...set.stone, seed: seedAt(x, y, seed) }); on.take(area) } } else if (fate < 0.3 && on.free(out, 0.2) && open.free(out, 0.2 + fate)) things.push(...on.take({ kind: 'boulder', x: out[0], y: out[1], r: 0.2 + fate, ...set.stone, seed: seedAt(x, y, seed + 1) }))
  }
  // Snow lies above a line that wanders, but not where the ground is to be bare. Most of
  // what grows is under it.
  const line = (1.15 * (1 - snow) + 0.05) * height, cold = (x, y) => reading(land, x, y) + (noise(x * 0.55, y * 0.55, seed * 7 + 3) - 0.5) * height * 0.3
  const drifts = snow > 0 ? above(land, line, (x, y) => { const h = cold(x, y); return h > line && !open.free([x, y], 0.1 + noise(x * 1.3, y * 1.3, seed * 7 + 5) * 0.7) ? 0 : h }) : [], white = (one) => snow > 0 && cold(one.x, one.y) > line
  // Growth keeps its foot off the rock, though its leaves may hang over the edge. The
  // higher it is, the fewer trees there are.
  const wood = woodsOf(area, { biome, density, age: 0.5, keep, paths: [way, ...(cleft ? [{ ...cleft, width: cleft.width + 0.4 }] : [])], clear, seed: seed + 5 })
  const grows = (one) => {
    if (one.kind === 'tree') return on.free([one.x, one.y], one.r * 0.3) && hash(one.seed, 3, 9) > high(one.x, one.y) * 0.6 - 0.2
    if (one.area) return on.free(one.area) && !white({ x: centre(one.area)[0], y: centre(one.area)[1] })
    return on.free([one.x, one.y], one.kind === 'fallen' ? one.r : one.r * 0.8) && (one.kind === 'boulder' || !white(one))
  }
  things.unshift(...(drifts.length ? [{ kind: 'snowfield', areas: drifts, seed: seed * 5 + 1 }] : []), ...relief.things, way, ...(cleft ? [cleft] : []))
  return { area, biome, ground: set.ground, land, road: way, gorge: cleft || null, bridges, cave: mouth, entrances: entriesOf(area, [way]), things: [...things, ...bridges, ...wood.things.filter(grows)] }
}

// Wild country in Paint: five kinds of it, and a gorge with everything that water and
// rock can do. Each is a set of options for `fieldMap`.
//
//   node examples/wilds.mjs gorge > gorge.svg
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { blob, rng, smooth, woodsOf } from '@battlecorp/battlemat-atlas/core'

const { boulder, caveMouth, fallenTree, footbridge, lava, leaves, ledge, moss, mud, rapids, ravine, road, rubble, scene, scree, shallows, snow, steppingStones, stream, tracks, verge, water, waterfall } = paint
// The whole of a map and a little beyond, so that crowns are cut by its edge.
const sheet = (cols, rows) => [[-1, -1], [cols + 1, -1], [cols + 1, rows + 1], [-1, rows + 1]]
// A wild place: things of one's own on the ground and over it, with the country grown
// up round them. Whatever is in `keep`, `paths` and `clear` stays clear of growth. Each map
// takes a `keep` of more, and a `change` to what grew there before it is drawn.
const asGrown = (things) => things
function wild({ cols = 14, rows = 9, ground = '', low = '', high = '', change = asGrown, ...options }) {
  const wood = woodsOf(sheet(cols, rows), options), art = scene(change(wood.things))
  return { cols, rows, ground: wood.ground, things: wood.things, body: art.ground + ground + art.low + low + art.high + high }
}

// A river comes down through a wood: over a fall into a pool, on through rapids, and
// away under a bridge. A cave opens on the pool, and stones lead across to it.
export function gorge({ seed = 9, keep = [], change } = {}) {
  const r = rng(5), river = [[5.2, -1], [5, 1.2], [5.2, 2.8]], pool = smooth([[3.4, 4.4], [5.2, 3.9], [7.4, 4.3], [8.2, 5.6], [7, 7], [4.6, 7], [3.1, 5.8]], { closed: true, step: 0.6 })
  const outflow = [[7.4, 6], [9.6, 7.2], [12, 6.8], [14.4, 8], [19, 7.6]], west = [[-1, 3.6], [1.6, 3.2], [3, 3.5], [4.2, 2.8]], east = [[6.2, 2.8], [8, 3.4], [9.6, 2.6], [12.6, 3.4], [15.6, 2.4], [19, 3]]
  const trail = { line: smooth([[13.2, 13], [13.6, 10.4], [13.2, 8], [13.4, 5.2], [16, 4.6], [19, 5]]), width: 0.9 }, crack = [[9.4, 13, 0.7], [8.4, 11], [6.2, 10.4], [3.6, 11, 0.6], [2.2, 10.6, 0]]
  const wood = woodsOf(sheet(18, 12), { biome: 'pinewood', density: 0.75, age: 0.75, seed, keep, paths: [trail, { line: river, width: 2.2 }, { line: outflow, width: 2.2 }, { line: west, width: 1.6 }, { line: east, width: 1.6 }, { line: crack, width: 1.9 }], clear: [pool, [[0.4, 3], [9, 3], [9, 8.4], [0.8, 8]]] }), art = scene((change ?? asGrown)(wood.things))
  return {
    cols: 18, rows: 12, title: 'The Drowned Stair', seed: 8, things: wood.things,
    body: art.ground + stream(river, 1.5) + stream(outflow, 1.4) + ledge(west, r, { drop: 1 }) + ledge(east, r, { drop: 1 }) + scree([[9.4, 3.7], [12.6, 4.5], [12.2, 5.5], [9.6, 5]], r) +
      water(pool, r, { bank: '#8f8a7c', rocks: 5 }) + shallows([[5.6, 5.9], [7.4, 5.4], [7.8, 6.3], [6.4, 7], [5, 6.9]], r) + rapids(outflow.slice(1, 4), 1.4, r) + waterfall(5.2, 2.7, 0, 1.7, r, { height: 1.4 }) + caveMouth(2.5, 4.9, -80, 1.2, r) +
      steppingStones([[3.3, 6.9], [4.6, 5.9], [3.4, 5]], r, { gap: 0.6, size: 0.24 }) + ravine(crack, 1.3, r) + road(trail.line, 0.8, r, { ruts: false }) + footbridge([13.3, 8.9], [13.2, 6.3], r, { width: 1 }) + moss(blob(8.8, 8.9, 0.9), r) + art.low + fallenTree(5.4, 10.6, 70, 3.4, r, { moss: 0.9 }) + art.high,
  }
}

// Heath and old snow, where a wolf has gone by.
export function tundra({ seed = 12, keep = [], change } = {}) {
  const r = rng(3), beck = [[-1, 3], [3, 3.6], [6.4, 2.6], [10, 3.4], [15, 1.8]], trail = smooth([[2, 10], [4.4, 7], [8, 6], [11, 7], [15, 5.4]])
  return wild({ biome: 'tundra', density: 0.7, seed, change, paths: [{ line: beck, width: 1.4 }, { line: trail, width: 0.7 }], keep: [{ x: 9.2, y: 5, r: 1 }, ...keep],
    ground: stream(beck, 0.6, { bank: '#cfd6dc' }) + verge(beck.map(([x, y]) => [x, y + 0.5]), r, { stones: 0.8 }) + snow(3.2, 1.4, 2.2, 1, r) + snow(12, 8.2, 1.9, 0.9, r) + tracks(trail, r, { kind: 'paws', opacity: 0.6 }),
    low: steppingStones([[7.2, 2], [7.6, 3.6]], r, { size: 0.2, gap: 0.5 }) + [[9.1, 5, 0.6], [9.6, 5.3, 0.36], [8.7, 5.4, 0.34], [9.2, 4.7, 0.3]].map(([x, y, s]) => boulder(x, y, s, r, { light: 58 })).join('') })
}

// A pool under a fall, with the track to it nearly lost.
export function jungle({ seed = 6, keep = [], change } = {}) {
  const r = rng(8), pool = smooth([[8.4, 2.6], [10.6, 2.2], [12.2, 3.4], [11.4, 5.2], [9, 5.2], [7.8, 4]], { closed: true, step: 0.6 }), path = { line: smooth([[-1, 7.6], [2.6, 6.4], [5, 6.6], [8, 5.6]]), width: 1 }
  return wild({ biome: 'jungle', density: 0.95, age: 0.9, seed, keep, change, paths: [path], clear: [pool, [[7.6, -1], [12.4, -1], [12.4, 3], [7.6, 3]]],
    ground: road(path.line, 0.7, r, { fill: '#6b5534', edge: '#4a3b22', ruts: false }) + ledge([[6.4, 0.4], [8.4, 1], [12, 0.8], [15, 1.6]], r, { drop: 0.8, light: 34 }) + stream([[10.2, -1], [10.2, 0.8]], 1.1) + water(pool, r, { bank: '#6d6a45', pads: 6, rocks: 3 }) + waterfall(10.2, 0.8, 0, 1.3, r, { height: 1.1 }) + tracks([[8, 5.8], [6, 7.4], [6.6, 10]], r, { kind: 'claws', scale: 1.2 }),
    low: fallenTree(4.4, 4.2, 24, 4.6, r, { moss: 1, hue: 96 }) })
}

// Planks over standing water, to somewhere dry.
export function swamp({ seed = 15, keep = [], change } = {}) {
  const r = rng(4), way = [[[-0.4, 6.4], [3.2, 5.6]], [[3.6, 5.6], [7.2, 4]], [[7.6, 4], [11, 4.8]]], isle = blob(12.4, 5, 1.7, 1.4, { seed: 4 })
  return wild({ biome: 'swamp', density: 0.85, age: 0.8, seed, keep, change, paths: way.map((line) => ({ line, width: 1.6 })), clear: [isle],
    ground: mud(blob(5.4, 5.6, 3, 1.2, { seed: 2 }), r, { wet: 0.9 }) + moss(isle, r), low: way.map(([a, b]) => footbridge(a, b, r, { width: 0.8, missing: 0.07 })).join('') + leaves(isle, r, { density: 0.5, hues: [30, 60] }) })
}

// A waterhole in the dry season, trodden from every side.
export function savanna({ seed = 21, keep = [], change } = {}) {
  const r = rng(6), hole = blob(7.4, 4.8, 2.5, 1.7, { seed: 8 }), rim = blob(7.4, 4.8, 3.7, 2.6, { seed: 8 })
  const trails = [[[-1, 2.4], [2.4, 3], [4.6, 4.2]], [[15, 6.6], [12, 6.2], [9.8, 5.4]], [[5, 10], [5.8, 8], [6.8, 6.6]]].map((line) => smooth(line))
  return wild({ biome: 'savanna', density: 0.75, age: 0.8, seed, keep, change, clear: [rim], paths: trails.map((line) => ({ line, width: 1 })),
    ground: mud(rim, r, { wet: 0, color: '#7d5f38' }) + mud(blob(7.4, 4.8, 2.9, 2, { seed: 8 }), r, { wet: 0.7, color: '#5b4429' }) + water(hole, r, { bank: '#5b4429', murk: 0.45 }) + trails.map((line, i) => tracks(line, r, { kind: ['hooves', 'hooves', 'paws'][i], scale: 1.1, opacity: 0.6 })).join(''), low: boulder(11.6, 2.2, 0.9, r, { hue: 28, sat: 22 }) + boulder(12.6, 2.6, 0.5, r, { hue: 28, sat: 22 }) + rubble(11.8, 3, r, 8, 0.7) })
}

// Fire running between cooling crusts, and one way over it.
export function volcano({ seed = 17, keep = [], change } = {}) {
  const r = rng(2), flow = [[-1, 1.6], [3, 2.6], [6.4, 5.2], [10, 5.6], [15, 8]], arm = [[8.6, -1], [8.4, 2], [7.6, 5]]
  return wild({ biome: 'volcanic', density: 0.6, seed, change, paths: [{ line: flow, width: 2.4 }, { line: arm, width: 1.6 }], keep: [{ x: 3.4, y: 6.6, r: 1.4 }, ...keep],
    ground: lava(arm, 0.7, r) + lava(flow, 1.4, r) + lava(blob(3.4, 6.6, 1.1, 0.8, { seed: 3 }), 1, r, { pool: true }), low: steppingStones([[10.4, 4], [10.9, 7.6]], r, { size: 0.34, gap: 0.66, light: 26, wet: false }) + ledge([[10.4, 1], [12.4, 2.2], [15, 2]], r, { drop: 0.7, hue: 14, light: 27 }) })
}

if (import.meta.filename && import.meta.filename === process.argv[1]) {
  const maps = { gorge, tundra, jungle, swamp, savanna, volcano }, map = maps[process.argv[2] ?? 'gorge']
  if (!map) throw new Error(`there is no such map as ${process.argv[2]}: choose from ${Object.keys(maps).join(', ')}`)
  process.stdout.write(paint.fieldMap(map()))
}

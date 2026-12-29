// Layouts of wild country: which trees stand where, what grows under them and what lies
// about, as lists of things for a style to draw. Everything is in cells.
//
// A thing is { kind, x, y, r, seed, ... } with r its size, or has an `area` or a `line`
// in place of x, y and r. All of it is plain data. It can be kept, changed or thinned out
// before it is drawn, and what is not in a list is not drawn.
import { smooth, bounds } from './geometry.mjs'
import { centre, round, offEdge } from './polygon.mjs'
import { hash, noise } from './random.mjs'
import { site, chosen } from './compose.mjs'

// Kinds of country. ground is what a map of it is painted on, gap how far apart its trees
// stand and size how large they grow. trees and low are how common each kind is, by
// weight, and under how thick the low growth is. lying is what covers its ground, as the
// share of places that have it, and stones how many of them have stones. char is the hue
// of wood that has been through fire.
export const BIOMES = {
  woodland: { ground: 'grass', gap: 1.8, size: [0.75, 1.5], trees: { oak: 4, broadleaf: 4, birch: 2 }, low: { fern: 5, bush: 3, flowers: 2 }, under: 0.5, lying: { leaves: 0.55, moss: 0.2 }, stones: 0.14 },
  pinewood: { ground: 'grass', gap: 1.6, size: [0.7, 1.25], trees: { fir: 7, birch: 1 }, low: { fern: 4, bush: 1 }, under: 0.35, lying: { moss: 0.45, needles: 0.5 }, stones: 0.25 },
  tundra: { ground: 'tundra', gap: 3, size: [0.4, 0.8], trees: { fir: 5, dead: 2 }, low: { heath: 5, tussock: 3 }, under: 0.6, lying: { snow: 0.35, moss: 0.3 }, stones: 0.6 },
  jungle: { ground: 'jungle', gap: 1.6, size: [0.8, 1.6], trees: { palm: 5, broadleaf: 4, oak: 1 }, low: { fern: 8, bush: 2, flowers: 1 }, under: 0.9, lying: { roots: 0.3, moss: 0.25, leaves: 0.15 }, stones: 0.05 },
  swamp: { ground: 'swamp', gap: 2.2, size: [0.7, 1.35], trees: { mangrove: 5, willow: 2, dead: 3 }, low: { reeds: 8, fern: 1 }, under: 0.7, lying: { pool: 0.6, mud: 0.5, moss: 0.3 }, stones: 0.02 },
  savanna: { ground: 'savanna', gap: 3.6, size: [0.9, 1.7], trees: { acacia: 7, dead: 1 }, low: { tussock: 7, bush: 2 }, under: 0.7, lying: { bare: 0.4 }, stones: 0.25 },
  volcanic: { ground: 'volcanic', gap: 3.2, size: [0.6, 1.05], trees: { dead: 1 }, low: { heath: 1 }, under: 0.05, lying: { fissure: 0.6, scree: 0.35 }, stones: 0.8, stone: { hue: 14, sat: 6, light: 27 }, char: 16 },
}
// Low growth: how large it is, and how far apart it stands.
const LOW = { fern: [0.26, 0.46], bush: [0.3, 0.55], heath: [0.18, 0.34], tussock: [0.2, 0.32], reeds: [0.25, 0.4], flowers: [0.2, 0.4] }
const amid = ([low, high], t) => low + (high - low) * t
// A piece of ground about a place, with a wandering edge. Seeded by its place.
export const blob = (x, y, rx, ry = rx, { seed = 1, rough = 0.3, sides = 12 } = {}) => round(x, y, rx, ry, sides).map(([u, v]) => { const k = 1 + (noise(u * 1.3 + 9, v * 1.3 + 9, seed) - 0.5) * 2 * rough; return [x + (u - x) * k, y + (v - y) * k] })

// Wild growth over an area. density is how much of it there is, and age how old: old
// trees are large, and some have died and come down. keep, paths and clear are left
// alone, as `site` has them. Gives { biome, ground, things }.
export function woodsOf(area, { biome = 'woodland', density = 0.7, age = 0.6, keep, paths = [], clear, seed = 1 } = {}) {
  const set = BIOMES[biome]
  if (!set) throw new Error(`there is no such country as ${biome}: choose from ${Object.keys(BIOMES).join(', ')}`)
  const on = site(area, { keep, paths, clear, seed }), things = [], put = (list, taken = list) => { on.take(taken); things.push(...list) }, share = (k) => Math.min(1, k * (0.3 + density))
  // What lies wide on the ground comes first, and trees stand round it.
  for (const [i, [kind, reach]] of [['pool', [0.7, 1.5]], ['mud', [0.6, 1.4]], ['fissure', [0.8, 1.6]], ['scree', [0.7, 1.4]], ['snow', [0.5, 1.3]], ['bare', [0.7, 1.6]]].entries()) {
    if (!set.lying[kind]) continue
    const found = on.strew(3.4, (luck) => ({ kind, r: amid(reach, luck()), turn: luck() * 360, long: 0.6 + luck() * 0.4 }), { share: share(set.lying[kind]), salt: 40 + i })
    const spread = found.map(({ x, y, r, turn, long, ...one }) => (kind === 'fissure' ? { ...one, line: crooked(x, y, r, turn, one.seed), width: 0.12 + r * 0.1 } : { ...one, area: blob(x, y, r * 1.1, r * long, { seed: one.seed }) }))
    put(spread.filter((one) => (one.line ? one.line.every((p) => on.free(p, one.width)) : on.free(one.area))), kind === 'pool' ? undefined : [])
  }
  const [least, most] = set.size, trees = on.strew(set.gap, (luck) => {
    const grown = luck(), old = age * (0.55 + grown * 0.6), dead = luck() < Math.max(0, age - 0.45) * 0.16
    return { kind: 'tree', tree: dead ? 'dead' : chosen(set.trees, luck()), r: least + (most - least) * Math.min(1, old + grown * 0.25), tint: luck(), hue: set.char }
  }, { share: density, lap: 0.32 })
  put(trees, trees.map(({ x, y, r }) => ({ x, y, r: r * 0.42 })))
  // Under some of the trees lie their leaves, or their roots show.
  for (const tree of trees) for (const [i, kind] of ['leaves', 'needles', 'roots'].entries()) if (set.lying[kind] && tree.tree !== 'dead' && hash(tree.seed, i, 5) < set.lying[kind]) things.push(kind === 'roots' ? { kind, x: tree.x, y: tree.y, r: tree.r * 1.15, seed: tree.seed } : { kind, area: blob(tree.x + 0.1, tree.y + 0.1, tree.r * 1.35, tree.r * 1.2, { seed: tree.seed }), density: 0.45, seed: tree.seed })
  const trunks = on.strew(5.2, (luck) => ({ kind: 'fallen', r: 1.25 + luck() * 0.5, turn: luck() * 360, moss: set.lying.moss ? luck() * age : 0 }), { share: Math.max(0, age - 0.3) * Math.min(1, density) * (set.trees.palm || set.trees.acacia ? 0.35 : 0.9), salt: 3, lap: 0.35 })
  put(trunks)
  put(on.strew(1.6, (luck) => ({ kind: 'boulder', r: 0.12 + luck() ** 2.4 * 0.5, ...set.stone }), { share: share(set.stones), salt: 4 }))
  if (set.lying.moss) things.push(...on.strew(2.2, (luck) => ({ kind: 'moss', r: 0.4 + luck() * 0.5 }), { share: share(set.lying.moss), salt: 5 }).map(({ x, y, r, ...one }) => ({ ...one, area: blob(x, y, r * 1.1, r * 0.9, { seed: one.seed }) })).filter((one) => on.free(one.area)))
  put(on.strew(0.95, (luck) => { const kind = chosen(set.low, luck()); return { kind, r: amid(LOW[kind], luck()), tint: luck() } }, { share: share(set.under), salt: 6, lap: 0.2 }))
  return { biome, ground: set.ground, things }
}
// A line about a place that never runs straight.
const crooked = (x, y, r, turn, seed) => { const a = (turn * Math.PI) / 180; return [-1, -0.35, 0.3, 1].map((t, i) => [x + Math.cos(a) * r * t - Math.sin(a) * (hash(i, seed, 1) - 0.5) * r * 0.7, y + Math.sin(a) * r * t + Math.cos(a) * (hash(i, seed, 2) - 0.5) * r * 0.7]) }

// A clearing in a wood. glade is its outline, or it lies in the middle of the area. cover
// is what lies in it, any of leaves, moss, roots, brambles, mud and tracks, so that one
// clearing can be shown in many states. Ways run into it as `paths` have them. The rest
// is as `woodsOf` has it. Gives { biome, ground, glade, things }.
export function clearingOf(area, { glade, cover = [], biome = 'woodland', density = 0.8, age = 0.6, keep = [], paths = [], clear = [], seed = 1 } = {}) {
  const [left, top, right, bottom] = bounds(area), [mx, my] = centre(area)
  glade ??= blob(mx, my, (right - left) * 0.29, (bottom - top) * 0.29, { seed, rough: 0.22, sides: 16 })
  const wood = woodsOf(area, { biome, density, age, keep, paths, clear: [...clear, glade], seed }), on = site(glade, { keep, paths, clear, seed: seed + 1 }), [gx, gy] = centre(glade), [l, t, r, b] = bounds(glade), wide = Math.min(r - l, b - t) / 2, things = []
  // Its edge is grown over, and thins out towards the middle.
  const edge = (x, y) => Math.max(0, 1 - offEdge(glade, [x, y]) / (wide * 0.5)) * 0.8
  things.push(...on.take(on.strew(0.8, (luck) => ({ kind: chosen(BIOMES[biome].low, luck()), r: 0.18 + luck() * 0.22, tint: luck() }), { share: edge, salt: 8 })))
  things.push(...on.strew(1.7, (luck) => ({ kind: luck() < 0.6 ? 'boulder' : 'stump', r: 0.16 + luck() * 0.26, ...BIOMES[biome].stone }), { share: (x, y) => edge(x, y) * 0.4, salt: 9 }))
  const COVER = {
    leaves: () => [{ kind: 'leaves', area: glade, density: 0.8 }],
    moss: () => [0, 1, 2, 3].map((i) => { const [x, y] = about(i, 0.62); return { kind: 'moss', area: blob(x, y, wide * 0.42, wide * 0.32, { seed: seed + i }) } }),
    roots: () => wood.things.filter((one) => one.kind === 'tree' && one.tree !== 'dead' && offEdge(glade, [one.x, one.y]) < one.r + 0.9).map((one) => ({ kind: 'roots', x: one.x, y: one.y, r: one.r * 1.7 + 0.5 })),
    brambles: () => [0, 1, 2].map((i) => { const [x, y] = about(i * 1.4 + 0.5, 0.72); return { kind: 'brambles', area: blob(x, y, wide * 0.5, wide * 0.34, { seed: seed + i }) } }).filter((one) => on.free(centre(one.area), 0.2)),
    mud: () => [{ kind: 'mud', area: blob(gx, gy, (r - l) * 0.32, (b - t) * 0.3, { seed, rough: 0.35 }) }],
    tracks: () => [['boots', 0.2, 1], ['paws', 2.4, 0.9]].map(([print, from, k], i) => ({ kind: 'tracks', print, line: smooth([about(from, k * 1.15), about(from + 1.7, 0.3 * k), about(from + 3.3, k * 1.15)]) })),
  }, about = (i, k) => { const a = i * 1.7 + hash(seed, 3, 7) * 6.283; return [gx + (Math.cos(a) * k * (r - l)) / 2, gy + (Math.sin(a) * k * (b - t)) / 2] }
  for (const kind of cover) {
    if (!COVER[kind]) throw new Error(`there is no such cover as ${kind}: choose from ${Object.keys(COVER).join(', ')}`)
    things.unshift(...COVER[kind]().map((one, i) => ({ ...one, seed: Math.floor(hash(seed, i, kind.length) * 1e9) })))
  }
  return { ...wood, glade, things: [...wood.things, ...things] }
}

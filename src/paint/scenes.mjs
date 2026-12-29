// Layouts from core (wilds.mjs, scenes.mjs) in paint: lists of things drawn with the
// props and terrain of this style, each where it lies in the picture.
import { rng } from '../core/random.mjs'
import { tree, pine, boulder, rubble, stump, logSeat, reeds, flowers, snow, water, road, stream } from './terrain.mjs'
import { fallenTree, roots, fern } from './woods.mjs'
import { fissure, scree, ledge, ravine, caveMouth } from './rocks.mjs'
import { leaves, moss, brambles, mud, tracks } from './cover.mjs'
import { px, f } from './drawing.mjs'
import { centre } from '../core/polygon.mjs'
import { bounds } from '../core/geometry.mjs'

// From the bottom of the picture up: what lies on the ground, what stands on it, and
// what is over everything.
const LAYERS = ['ground', 'low', 'high']
class Scene {
  constructor(things) { this.things = things; for (const layer of LAYERS) this[layer] = '' }
  toString() { return LAYERS.map((layer) => this[layer]).join('') }
}

const tussock = (t, r) => { let d = ''; for (let k = 0; k < 11; k++) { const a = -Math.PI / 2 + (k / 10 - 0.5) * 2.7, l = px(t.r) * (0.75 + r() * 0.5); d += `M${px(t.x)} ${px(t.y)}q${f(Math.cos(a) * l * 0.4)} ${f(Math.sin(a) * l * 0.8)} ${f(Math.cos(a) * l)} ${f(Math.sin(a) * l * 0.75)}` } return `<ellipse cx="${px(t.x + 0.05)}" cy="${px(t.y + 0.05)}" rx="${px(t.r * 0.8)}" ry="${px(t.r * 0.45)}" opacity=".25" filter="url(#blur2)"/><path d="${d}" fill="none" stroke="hsl(${f(42 + t.tint * 14)} 42% ${f(34 + t.tint * 16)}%)" stroke-width="2.4" stroke-linecap="round"/>` }
// How each kind of thing is drawn, and where in the picture: [layer, (thing, r)].
const DRAWN = {
  pool: ['ground', (t, r) => water(t.area, r, { bank: '#6d6a45', rushes: 2, pads: 3, murk: 0.55 })], mud: ['ground', (t, r) => mud(t.area, r, { wet: t.wet ?? 0.6 })], snow: ['ground', (t, r) => { const [x, y] = centre(t.area), [l, u, k, b] = bounds(t.area); return snow(x, y, (k - l) / 2, (b - u) / 2, r) }],
  bare: ['ground', (t, r) => mud(t.area, r, { wet: 0, color: '#8f6f42' })], fissure: ['ground', (t, r) => fissure(t.line, t.width, r, { glow: t.seed % 5 < 2 ? '#ff7a1a' : undefined })], scree: ['ground', (t, r) => scree(t.area, r, { hue: 14, light: 30, size: 0.1 })],
  leaves: ['ground', (t, r) => leaves(t.area, r, { density: t.density })], needles: ['ground', (t, r) => leaves(t.area, r, { density: t.density * 1.6, size: 0.042, hues: [22, 34] })], moss: ['ground', (t, r) => moss(t.area, r)], roots: ['ground', (t, r) => roots(t.x, t.y, t.r, r)], tracks: ['ground', (t, r) => tracks(t.line, r, { kind: t.print })],
  road: ['ground', (t, r) => road(t.line, t.width, r, t)], stream: ['ground', (t) => stream(t.line, t.width)], ravine: ['ground', (t, r) => ravine(t.line, t.width, r, t)], ledge: ['ground', (t, r) => ledge(t.line, r, t)],
  brambles: ['low', (t, r) => brambles(t.area, r)], fallen: ['low', (t, r) => fallenTree(t.x, t.y, t.turn, t.r * 2, r, { moss: t.moss })], boulder: ['low', (t, r) => boulder(t.x, t.y, t.r, r, { hue: t.hue, sat: t.sat, light: t.light })], rubble: ['low', (t, r) => rubble(t.x, t.y, r, t.n, t.r)],
  stump: ['low', (t) => stump(t.x, t.y, t.r)], log: ['low', (t) => logSeat(t.x, t.y, t.turn, t.r * 2)], cave: ['low', (t, r) => caveMouth(t.x, t.y, t.turn, t.r * 2, r)],
  fern: ['low', (t, r) => fern(t.x, t.y, t.r, r)], reeds: ['low', (t, r) => reeds(t.x, t.y, r, 5 + Math.round(t.r * 14))], flowers: ['low', (t, r) => flowers(t.x, t.y, t.r, r)], tussock: ['low', tussock], heath: ['low', (t, r) => tree(t.x, t.y, t.r, r, { hue: t.tint < 0.4 ? 338 : t.tint < 0.7 ? 20 : 74 })], bush: ['low', (t, r) => tree(t.x, t.y, t.r, r, { hue: 80 + t.tint * 30 })],
  tree: ['high', (t, r) => (t.tree === 'fir' ? pine(t.x, t.y, t.r, r) : tree(t.x, t.y, t.r, r, { kind: t.tree, hue: t.hue }))],
}
// The kinds of thing that a layout may have here.
export const THINGS = Object.keys(DRAWN)

// Layouts, or lists of things, as a picture. Its ground, low and high are there to be put
// among other drawings, and as a string it is all of them in that order. A thing of your
// own is { svg, layer }. Shadows fall to the right and down, so what lies that way is
// drawn after, and over them.
export function scene(...layouts) {
  const things = layouts.flat().flatMap((one) => one.things ?? [one]), all = new Scene(things), at = (t) => (t.x === undefined ? -1e9 : t.x + t.y)
  for (const thing of [...things].sort((a, b) => at(a) - at(b))) {
    if (thing.svg) { all[thing.layer ?? 'low'] += thing.svg; continue }
    const how = DRAWN[thing.kind]
    if (!how) throw new Error(`there is no such thing here as ${thing.kind}: choose from ${THINGS.join(', ')}`)
    all[how[0]] += how[1](thing, rng(thing.seed ?? 1))
  }
  return all
}

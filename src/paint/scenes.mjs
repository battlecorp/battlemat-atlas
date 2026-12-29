// Layouts from core (wilds.mjs, scenes.mjs) in paint: lists of things drawn with the
// props and terrain of this style, each where it lies in the picture.
import { picture } from '../core/compose.mjs'
import { tree, pine, boulder, rubble, stump, logSeat, reeds, flowers, snow, water, road, stream } from './terrain.mjs'
import { fallenTree, roots, fern } from './woods.mjs'
import { footbridge } from './rapids.mjs'
import { fissure, scree, ledge, ravine, caveMouth } from './rocks.mjs'
import { shading, contour, snowfield } from './relief.mjs'
import { leaves, moss, brambles, mud, tracks } from './cover.mjs'
import { tent, bedroll, palisade, lookout, torch, stall, blanket, fountain } from './camps.mjs'
import { column, paved, podium, stoneWall } from './ruins.mjs'
import { hull, raisedDeck, hole, hatch, ladder, steps, mast, spar, yard, rigging, cannon, helm, capstan, anchor, coil, skiff, gangplank, grapnel, lantern, bulkhead, bars, panes, bunk, hammock, stove, laidTable } from './ships.mjs'
import { boards, timberWall } from './rooms.mjs'
import { waves, shoal, seaRock, coral, whirlpool, wake, flotsam } from './sea.mjs'
import { door, stool, crate, barrel, sack, chest, cart, weaponRack, campfire, glow, well, statue, altar, brazier } from './props.mjs'
import { px, f, at } from './drawing.mjs'
import { centre, laid } from '../core/polygon.mjs'
import { bounds } from '../core/geometry.mjs'

const tussock = (t, r) => { let d = ''; for (let k = 0; k < 11; k++) { const a = -Math.PI / 2 + (k / 10 - 0.5) * 2.7, l = px(t.r) * (0.75 + r() * 0.5); d += `M${px(t.x)} ${px(t.y)}q${f(Math.cos(a) * l * 0.4)} ${f(Math.sin(a) * l * 0.8)} ${f(Math.cos(a) * l)} ${f(Math.sin(a) * l * 0.75)}` } return `<ellipse cx="${px(t.x + 0.05)}" cy="${px(t.y + 0.05)}" rx="${px(t.r * 0.8)}" ry="${px(t.r * 0.45)}" opacity=".25" filter="url(#blur2)"/><path d="${d}" fill="none" stroke="hsl(${f(42 + t.tint * 14)} 42% ${f(34 + t.tint * 16)}%)" stroke-width="2.4" stroke-linecap="round"/>` }
// How each kind of thing is drawn, and where in the picture: [layer, (thing, r)].
const DRAWN = {
  pool: ['ground', (t, r) => water(t.area, r, { bank: '#6d6a45', rushes: 2, pads: 3, murk: 0.55 })], mud: ['ground', (t, r) => mud(t.area, r, { wet: t.wet ?? 0.6 })], snow: ['ground', (t, r) => { const [x, y] = centre(t.area), [l, u, k, b] = bounds(t.area); return snow(x, y, (k - l) / 2, (b - u) / 2, r) }],
  bare: ['ground', (t, r) => mud(t.area, r, { wet: 0, color: '#8f6f42' })], fissure: ['ground', (t, r) => fissure(t.line, t.width, r, { glow: t.seed % 5 < 2 ? '#ff7a1a' : undefined })], scree: ['ground', (t, r) => scree(t.area, r, { hue: 14, light: 30, size: 0.1 })],
  leaves: ['ground', (t, r) => leaves(t.area, r, { density: t.density })], needles: ['ground', (t, r) => leaves(t.area, r, { density: t.density * 1.6, size: 0.042, hues: [22, 34] })], moss: ['ground', (t, r) => moss(t.area, r)], roots: ['ground', (t, r) => roots(t.x, t.y, t.r, r)], tracks: ['ground', (t, r) => tracks(t.line, r, { kind: t.print })],
  road: ['ground', (t, r) => road(t.line, t.width, r, t)], stream: ['ground', (t) => stream(t.line, t.width)], ravine: ['ground', (t, r) => ravine(t.line, t.width, r, t)], ledge: ['ground', (t, r) => ledge(t.line, r, { stones: t.level === undefined ? 1 : 0.5, ...t })],
  shading: ['ground', (t) => shading(t.areas, t)], contour: ['ground', (t) => contour(t.line, t)], snowfield: ['ground', (t, r) => snowfield(t.areas, r)],
  bridge: ['low', (t, r) => footbridge(...t.line, r, t)],
  brambles: ['low', (t, r) => brambles(t.area, r)], fallen: ['low', (t, r) => fallenTree(t.x, t.y, t.turn, t.r * 2, r, { moss: t.moss })], boulder: ['low', (t, r) => boulder(t.x, t.y, t.r, r, { hue: t.hue, sat: t.sat, light: t.light })], rubble: ['low', (t, r) => rubble(t.x, t.y, r, t.n, t.r)],
  stump: ['low', (t) => stump(t.x, t.y, t.r)], log: ['low', (t) => logSeat(t.x, t.y, t.turn, t.r * 2)], cave: ['low', (t, r) => caveMouth(t.x, t.y, t.turn, t.r * 2, r)],
  fern: ['low', (t, r) => fern(t.x, t.y, t.r, r)], reeds: ['low', (t, r) => reeds(t.x, t.y, r, 5 + Math.round(t.r * 14))], flowers: ['low', (t, r) => flowers(t.x, t.y, t.r, r)], tussock: ['low', tussock], heath: ['low', (t, r) => tree(t.x, t.y, t.r, r, { hue: t.tint < 0.4 ? 338 : t.tint < 0.7 ? 20 : 74 })], bush: ['low', (t, r) => tree(t.x, t.y, t.r, r, { hue: 80 + t.tint * 30 })],
  trodden: ['ground', (t, r) => mud(t.area, r, { wet: 0.1, color: '#6b583b' })], paving: ['ground', (t, r) => paved(t.area, r, { kind: t.laid, gone: t.gone, bed: t.gone ? '#6b5c40' : undefined })], podium: ['ground', (t) => podium(t.area, t)], dais: ['ground', (t, r) => podium(t.area, t) + paved(t.area, r)],
  fire: ['low', (t, r) => (t.lit ? glow(t.x, t.y, 3) : '') + campfire(t.x, t.y, r, { lit: t.lit })], tent: ['low', (t, r) => tent(t.x, t.y, t.turn, r, { ...t, kind: t.tent })], bedroll: ['low', (t, r) => bedroll(t.x, t.y, t.turn, r)], palisade: ['low', (t, r) => palisade(t.line, r, t)], lookout: ['low', (t, r) => lookout(t.x, t.y, t.turn, r, t)], torch: ['low', (t) => torch(t.x, t.y, t)],
  // A few of the older things are placed by a corner, or by the cell they stand in.
  crate: ['low', (t) => crate(t.x - 0.5, t.y - 0.5, t.r * 2, t.turn)], barrel: ['low', (t) => barrel(t.x - 0.5, t.y - 0.5, t.r * 0.95)], sack: ['low', (t) => sack(t.x, t.y, t.turn)], chest: ['low', (t) => chest(t.x - 0.5, t.y - 0.5, t.turn, t)], cart: ['low', (t, r) => cart(...laid([[0.33, 0]], t.x, t.y, t.turn)[0], t.turn, r)], rack: ['low', (t, r) => at(t.x, t.y, t.turn, weaponRack(-t.w / 2, -0.24, t.w, r))],
  well: ['low', (t, r) => well(t.x, t.y, r)], fountain: ['low', (t, r) => fountain(t.x, t.y, t.r, r)], stall: ['low', (t, r) => stall(t.x, t.y, t.turn, r, t)], blanket: ['low', (t, r) => blanket(t.x, t.y, t.turn, r, t)],
  boards: ['ground', (t, r) => boards(t.area, r, t)], wall: ['low', (t, r) => (t.of === 'timber' ? timberWall(t.lines ?? t.line, t) : (t.lines ?? [t.line]).map((line) => stoneWall(line, t.width, r, t)).join(''))], column: ['low', (t, r) => column(t.x, t.y, t.r, r, { state: t.state, turn: t.fall, length: t.length })], statue: ['low', (t) => statue(t.x, t.y, t.turn)], altar: ['low', (t) => at(t.x, t.y, t.turn, altar(-t.w / 2, -t.d / 2, t.w, t.d))], brazier: ['low', (t) => (t.lit ? glow(t.x, t.y, 2) : '') + brazier(t.x, t.y)],
  // The sea, and the ships on it.
  waves: ['ground', (t, r) => waves(t.area, r, t)], shoal: ['ground', (t, r) => shoal(t.area, r, t)], whirlpool: ['ground', (t, r) => whirlpool(t.x, t.y, t.r, r, t)], wake: ['ground', (t, r) => wake(t.line, t.width, r, { ...t, bow: t.at })], flotsam: ['ground', (t, r) => flotsam(t.x, t.y, t.turn, r, { what: t.what, size: t.r })], coral: ['ground', (t, r) => coral(t.x, t.y, t.r, r, t)], rock: ['low', (t, r) => seaRock(t.x, t.y, t.r, r, t)],
  hull: ['ground', (t, r) => hull(t.outline, t.floor, r, t)], castle: ['ground', (t, r) => raisedDeck(t.area, r, t)], hole: ['ground', (t, r) => hole(t.area, r, t)], hatch: ['ground', (t) => hatch(t.x, t.y, t.turn, t)], ladder: ['ground', (t) => ladder(t.x, t.y, t.turn, t)], steps: ['ground', (t) => steps(t.x, t.y, t.turn, t)],
  mast: ['low', (t, r) => mast(t.x, t.y, t.r, r, t)], post: ['low', (t, r) => mast(t.x, t.y, t.r, r, { state: 'below' })], spar: [(t) => (t.broken ? 'high' : 'low'), (t, r) => spar(t.line, t.width, r, t)], cannon: ['low', (t) => cannon(t.x, t.y, t.turn, { size: t.size })], helm: ['low', (t) => helm(t.x, t.y, t.turn)], capstan: ['low', (t) => capstan(t.x, t.y, t.r)], anchor: ['low', (t) => anchor(t.x, t.y, t.turn, t.r)], coil: ['low', (t, r) => coil(t.x, t.y, t.r, r)], skiff: ['low', (t) => skiff(t.x, t.y, t.turn, { length: t.d, beam: t.w, oars: t.oars })], gangplank: ['low', (t, r) => gangplank(t.line[0], t.line.at(-1), r, t)], grapnel: ['high', (t) => grapnel(t.line[0], t.line.at(-1))], lantern: ['low', (t) => lantern(t.x, t.y, { size: t.r, lit: t.lit })],
  bulkhead: ['low', (t) => bulkhead(t.line, t)], bars: ['low', (t) => bars(t.line)], panes: ['low', (t) => panes(t.line, t)], door: ['low', (t) => at(t.x, t.y, t.turn, door(-t.w / 2, 0, false, t.w))], bunk: ['low', (t, r) => bunk(t.x, t.y, t.turn, r, t)], hammock: ['low', (t, r) => hammock(t.x, t.y, t.turn, r, t)], stove: ['low', (t, r) => stove(t.x, t.y, t.turn, r, t)], table: ['low', (t, r) => laidTable(t.x, t.y, t.turn, r, t)], stool: ['low', (t) => stool(t.x, t.y)],
  yard: ['high', (t, r) => yard(t.line, r, t)], rigging: ['high', (t) => rigging(t.lines, t.ladders)],
  tree: ['high', (t, r) => (t.tree === 'fir' ? pine(t.x, t.y, t.r, r) : tree(t.x, t.y, t.r, r, { kind: t.tree, hue: t.hue }))],
}
// The kinds of thing that a layout may have here.
export const THINGS = Object.keys(DRAWN)

// Layouts, or lists of things, as a picture (see `picture` in core/compose.mjs).
export const scene = (...layouts) => picture(layouts, DRAWN)

// Layouts from core (wilds.mjs, scenes.mjs) in pen and ink, and a sheet of paper for them
// that is not a dungeon.
import { CELL, FLOOR, pt, f, line, circle, path as pen, rect, withSheet, fontFaces } from './pen.mjs'
import { paper, paperDefs, GLOOM } from './sheet.mjs'
import { crown, sprig, boulder, log, footbridge, shelter, bedroll, palisade, lookout, torch, cart, rack, stall, blanket, fountain, well, column, paved, podium, stoneWall } from './outdoors.mjs'
import { ledge, ravine, fissure, scree, stream, caveMouth } from './rocks.mjs'
import { shading, contour, snowfield } from './relief.mjs'
import { hull, raisedDeck, hole, hatch, ladder, steps, mast, spar, yard, rigging, cannon, helm, capstan, anchor, coil, skiff, gangplank, grapnel, lantern, bulkhead, cabinDoor, bars, panes, bunk, hammock, stove, laidTable } from './ships.mjs'
import { boards, timberWall } from './rooms.mjs'
import { waves, shoal, seaRock, coral, whirlpool, wake, flotsam } from './sea.mjs'
import { fire, barrel, crate, sack, chest, statue, altar, rubble, water } from './props.mjs'
import { picture } from '../core/compose.mjs'
import { beside } from '../core/geometry.mjs'
import { idOf } from '../core/random.mjs'
import { lightOver } from '../core/light.mjs'

// A piece that has no turn of its own, turned about a place in degrees.
const turned = (t, svg) => (t.turn ? `<g transform="rotate(${f(t.turn)} ${pt(t.x, t.y).map(f).join(' ')})">${svg}</g>` : svg)
const small = (seed = 5) => seed % 97, nothing = ['ground', () => '']
const way = (t, off, o) => line(beside(t.line, off).map(([x, y]) => [x, y]), { w: 1.6, waver: 1.2, step: 0.5, ...o })
// How each kind of thing is drawn, and where in the picture. What only colours the ground
// in paint is left out here.
const DRAWN = {
  leaves: nothing, needles: nothing, moss: nothing, mud: nothing, bare: nothing, snow: nothing, trodden: nothing, roots: nothing, brambles: nothing, tracks: nothing,
  pool: ['ground', (t) => water(t.area, small(t.seed), { id: idOf('mere', t.area.join()) })], road: ['ground', (t) => way(t, t.width / 2) + way(t, -t.width / 2)], paving: ['ground', (t) => paved(t.area, { gone: t.gone, size: t.laid === 'cobbles' ? 0.5 : 0.8 })], podium: ['ground', (t) => podium(t.area, t)], dais: ['ground', (t) => podium(t.area, t)],
  stream: ['ground', (t) => stream(t.line, t.width, { seed: small(t.seed) })], ravine: ['ground', (t) => ravine(t.line, t.width, { floor: t.floor, seed: small(t.seed) })], ledge: ['ground', (t) => ledge(t.line, { side: t.side, drop: t.drop, seed: small(t.seed) })], fissure: ['ground', (t) => fissure(t.line, t.width, { seed: small(t.seed) })], scree: ['ground', (t) => scree(t.area, { fall: t.fall, seed: small(t.seed) })], cave: ['low', (t) => caveMouth(t.x, t.y, t.turn, t.r * 2)],
  shading: ['ground', (t) => shading(t.areas, { ...t, seed: 3 })], contour: ['ground', (t) => contour(t.line, t)], snowfield: ['ground', (t) => snowfield(t.areas, { seed: small(t.seed) })],
  bridge: ['low', (t) => footbridge(...t.line, t)],
  tree: ['high', (t) => crown(t.x, t.y, t.r, { kind: t.tree, seed: t.seed })], ...Object.fromEntries(['fern', 'bush', 'heath', 'tussock', 'reeds', 'flowers'].map((kind) => [kind, ['low', (t) => sprig(t.x, t.y, t.r, { kind, seed: t.seed })]])),
  boulder: ['low', (t) => boulder(t.x, t.y, t.r, t)], rubble: ['low', (t) => rubble(t.x, t.y, t.r, t.n ?? 6, small(t.seed))], stump: ['low', (t) => log(t.x, t.y, 0, 0, t.r * 2)], log: ['low', (t) => log(t.x, t.y, t.turn, t.r * 2)], fallen: ['low', (t) => log(t.x, t.y, t.turn, t.r * 2, 0.4)],
  fire: ['low', (t) => fire(t.x, t.y, 0.36)], tent: ['low', (t) => shelter(t.x, t.y, t.turn, { ...t, kind: t.tent })], bedroll: ['low', (t) => bedroll(t.x, t.y, t.turn)], palisade: ['low', (t) => palisade(t.line, t)], lookout: ['low', (t) => lookout(t.x, t.y, t.turn, t.r * 2)], torch: ['low', (t) => torch(t.x, t.y, t)], cart: ['low', (t) => cart(t.x, t.y, t.turn)], rack: ['low', (t) => rack(t.x, t.y, t.w, t.turn)],
  crate: ['low', (t) => crate(t.x - t.r, t.y - t.r, t.r * 2, t.turn)], barrel: ['low', (t) => barrel(t.x, t.y, t.r * 0.9)], sack: ['low', (t) => sack(t.x, t.y, t.r * 0.75, small(t.seed))], chest: ['low', (t) => turned(t, chest(t.x - 0.4, t.y - 0.275))],
  well: ['low', (t) => well(t.x, t.y, 0.55)], fountain: ['low', (t) => fountain(t.x, t.y, t.r)], stall: ['low', (t) => stall(t.x, t.y, t.turn, t)], blanket: ['low', (t) => blanket(t.x, t.y, t.turn, t)],
  boards: ['ground', (t) => boards(t.area, t)], wall: ['low', (t) => (t.of === 'timber' ? timberWall(t.lines ?? t.line, t) : (t.lines ?? [t.line]).map((line) => stoneWall(line, t.width, t)).join(''))], column: ['low', (t) => column(t.x, t.y, t.r, { state: t.state, turn: t.fall, length: t.length, seed: t.seed })], statue: ['low', (t) => turned(t, statue(t.x, t.y, t.r))], altar: ['low', (t) => turned(t, altar(t.x - t.w / 2, t.y - t.d / 2, t.w, t.d))], brazier: ['low', (t) => fire(t.x, t.y, t.r * 0.7)],
  // The sea, and the ships on it.
  waves: ['ground', (t) => waves(t.area, { ...t, seed: small(t.seed) })], shoal: ['ground', (t) => shoal(t.area, { seed: small(t.seed) })], whirlpool: ['ground', (t) => whirlpool(t.x, t.y, t.r, t)], wake: ['ground', (t) => wake(t.line, t.width, t)], flotsam: ['ground', (t) => flotsam(t.x, t.y, t.turn, { what: t.what, size: t.r, seed: t.seed })], coral: ['ground', (t) => coral(t.x, t.y, t.r, t)], rock: ['low', (t) => seaRock(t.x, t.y, t.r, t)],
  hull: ['ground', (t) => hull(t.outline, t.floor, t)], castle: ['ground', (t) => raisedDeck(t.area, t)], hole: ['ground', (t) => hole(t.area, t)], hatch: ['ground', (t) => hatch(t.x, t.y, t.turn, t)], ladder: ['ground', (t) => ladder(t.x, t.y, t.turn, t)], steps: ['ground', (t) => steps(t.x, t.y, t.turn, t)],
  mast: ['low', (t) => mast(t.x, t.y, t.r, { state: t.state, seed: t.seed })], post: ['low', (t) => mast(t.x, t.y, t.r, { state: 'below' })], spar: [(t) => (t.broken ? 'high' : 'low'), (t) => spar(t.line, t.width, t)], cannon: ['low', (t) => cannon(t.x, t.y, t.turn, { size: t.size })], helm: ['low', (t) => helm(t.x, t.y, t.turn)], capstan: ['low', (t) => capstan(t.x, t.y, t.r)], anchor: ['low', (t) => anchor(t.x, t.y, t.turn, t.r)], coil: ['low', (t) => coil(t.x, t.y, t.r, { seed: t.seed })], skiff: ['low', (t) => skiff(t.x, t.y, t.turn, { length: t.d, beam: t.w, oars: t.oars })], gangplank: ['low', (t) => gangplank(t.line[0], t.line.at(-1), t)], grapnel: ['high', (t) => grapnel(t.line[0], t.line.at(-1))], lantern: ['low', (t) => lantern(t.x, t.y, { size: t.r, lit: t.lit })],
  bulkhead: ['low', (t) => bulkhead(t.line, t)], bars: ['low', (t) => bars(t.line)], panes: ['low', (t) => panes(t.line, t)], door: ['low', (t) => cabinDoor(t.x, t.y, t.turn, t)], bunk: ['low', (t) => bunk(t.x, t.y, t.turn, t)], hammock: ['low', (t) => hammock(t.x, t.y, t.turn, t)], stove: ['low', (t) => stove(t.x, t.y, t.turn, t)], table: ['low', (t) => laidTable(t.x, t.y, t.turn, t)], stool: ['low', (t) => circle(t.x, t.y, t.r, { fill: FLOOR, w: 1.8, n: 10 })],
  yard: ['high', (t) => yard(t.line, t)], rigging: ['high', (t) => rigging(t.lines, t.ladders)],
}
// The kinds of thing that a layout may have here.
export const THINGS = Object.keys(DRAWN)
// Layouts, or lists of things, as a picture (see `picture` in core/compose.mjs).
export const scene = (...layouts) => picture(layouts, DRAWN)

// A sheet of aged paper with a border, for what is not cut out of rock. body and margins
// are SVG, or give it when they are called. grid is its squares. They are drawn over
// `ground`, and over the ground of a body that is a scene, so that they show on a floor.
// lighting is as light.mjs in core has it, and is a wash of ink here that leaves the paper
// bare where light falls.
export function openSheet({ cols, rows, ground = '', body = '', margins = '', grid = true, lighting, seed = 5, fonts }) {
  return withSheet(() => {
    const width = cols * CELL, height = rows * CELL, sheet = paper(width, height, seed), said = (part) => (typeof part === 'function' ? part() : part), drawn = said(body), [under, over] = drawn.ground === undefined ? ['', drawn] : [drawn.ground, drawn.low + drawn.high], m = 0.6, id = 'open-sheet'
    let squares = ''
    if (grid) { for (let x = 1; x < cols; x++) squares += pen([[x, m], [x, rows - m]], { waver: 0.5, step: 1.5, seed: 900 + x }); for (let y = 1; y < rows; y++) squares += pen([[m, y], [cols - m, y]], { waver: 0.5, step: 1.5, seed: 1200 + y }) }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs>${fontFaces(fonts)}${paperDefs(seed)}<clipPath id="${id}"><rect x="${m * CELL}" y="${m * CELL}" width="${width - 2 * m * CELL}" height="${height - 2 * m * CELL}"/></clipPath></defs>
${sheet.under}
<g clip-path="url(#${id})">${said(ground)}${under}${squares ? `<path d="${squares}" fill="none" stroke="#4d3d2a" stroke-width="1.1" opacity=".3"/>` : ''}
${over}</g>${lighting ? `<g clip-path="url(#${id})" style="mix-blend-mode:multiply">${lightOver(lighting, { width, height, cell: CELL, wash: GLOOM, glow: 0 })}</g>` : ''}
${said(margins)}
${rect(m, m, cols - 2 * m, rows - 2 * m, { w: 4.5, step: 1 })}${rect(m + 0.18, m + 0.18, cols - 2 * m - 0.36, rows - 2 * m - 0.36, { w: 1.5, step: 1 })}
${sheet.over}
</svg>`
  })
}

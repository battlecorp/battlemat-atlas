// A journey in four maps: a country, a port on its coast, a tavern by the harbour there and
// the cellar under the tavern. Each is drawn from the one before it. The port has the name
// it has on the map of the country, the tavern has the walls it has in the port, and the
// way out of the cellar comes to the water where the quay is. The names are made up.
//
//   node examples/journey.mjs tavern > tavern.svg
//   node examples/journey.mjs cellar > cellar.svg
import { pathToFileURL } from 'node:url'
import { chart, panel } from '@battlecorp/battlemat-atlas/atlas'
import { beside, box, houseOf, lightsOf, meets, rng, severed, smooth } from '@battlecorp/battlemat-atlas/core'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { townMap } from '@battlecorp/battlemat-atlas/town'
import { region } from './charts.mjs'
import { port } from './towns.mjs'

const { scene, fireplace, shelf, table, roundTable, stool, chair, bench, keg, mug, dish, bottle, candle, cat, rug, stairs, bucket } = paint

// The port, and what of it there is about the tavern.
const { parts } = port(), buildings = parts.flatMap((part) => part.buildings ?? []), quay = parts.find(({ kind }) => kind === 'quay')
export const lamp = buildings.find(({ name }) => name === 'The Drowned Lamp')
// Where the trapdoor to the cellar is, from the corner of the house.
const TRAP = [10.5, 8.4]

// A piece of furniture with its corner at x, y, w across and d down.
const piece = (x, y, w, d, draw, more) => ({ x: x + w / 2, y: y + d / 2, w, d, outline: box(x + w / 2, y + d / 2, w, d), svg: draw(x, y, w, d), ...more })
const lit = (radius, color = '#ffb254') => ({ light: { radius, color, height: 1.2 } })

// The tavern as a layout. Its walls, doors and windows are those of the building in the
// town, and so are the quay before it and the roofs on either side.
export function upstairs() {
  const r = rng(11), inn = houseOf(lamp, { x: 2, y: 4, doors: [[6, 12.5]], floor: ['boards', 'flags', 'boards'] }), cols = 16, rows = 18, mat = box(cols / 2, rows / 2, cols, rows)
  const front = inn.up(quay.course), wide = (quay.width * 6) / 2, tiles = { terracotta: '#8a4b36', slate: '#4d5661', shingle: '#5d4936', thatch: '#8c774a' }
  const outside = [
    { kind: 'paving', laid: 'cobbles', area: [[0, 0], [cols, 0], [cols, 4], [0, 4]] }, { kind: 'paving', laid: 'flags', area: [...beside(front, -wide), ...beside(front, wide).reverse()] },
    ...buildings.filter((one) => one !== lamp).flatMap(({ wings, cover }) => inn.up(wings).filter((area) => meets(area, mat)).map((area) => ({ kind: 'castle', area, wood: '#241810', deck: tiles[cover] }))),
    { kind: 'barrel', x: 7.4, y: 11.1, r: 0.36 }, { kind: 'barrel', x: 8.2, y: 11.2, r: 0.36 }, { kind: 'barrel', x: 7.8, y: 11.9, r: 0.36 }, { kind: 'cart', x: 8.1, y: 14.4, r: 0.8, turn: 24 },
    { kind: 'lantern', x: 8.4, y: 3.6, r: 0.16, lit: true, light: { radius: 5.5 } }, piece(9.3, 3.2, 2, 0.45, bench), { kind: 'barrel', x: 3, y: 3.4, r: 0.36 }, { kind: 'crate', x: 3.9, y: 3.35, r: 0.32, turn: 12 },
  ]
  const seats = (x, y, ...ways) => ways.map((way) => { const a = (way * Math.PI) / 180, u = x + Math.cos(a) * 1.08, v = y + Math.sin(a) * 1.08; return { x: u, y: v, r: 0.24, svg: stool(u, v) } })
  const party = (x, y, ...ways) => [{ x, y, r: 0.75, svg: roundTable(x, y, 0.75, dish(-0.28, -0.2) + mug(0.3, -0.3, 40) + mug(-0.1, 0.4, 200) + candle(0.12, 0.05)), ...lit(3.2) }, ...seats(x, y, ...ways)]
  const inside = [
    // Behind the bar, and before it.
    piece(2.22, 4.6, 0.52, 4.6, (...at) => shelf(...at, r)), { x: 3.7, y: 4.75, r: 0.42, svg: keg(3.2, 4.25) }, { x: 4.7, y: 4.75, r: 0.42, svg: keg(4.2, 4.25) }, { kind: 'lantern', x: 3.2, y: 9.3, r: 0.15, lit: true, light: { radius: 3.8 } },
    piece(5.6, 5.4, 0.78, 3.5, (...at) => table(...at) + mug(6, 6.1) + mug(5.9, 7.5, 120) + bottle(6.1, 6.7) + bottle(5.9, 8.4, '#7a4a2a') + candle(6, 5.7), lit(3.4)), ...[6, 7, 8].map((y) => ({ x: 6.8, y, r: 0.24, svg: stool(6.8, y) })),
    ...party(9.1, 5.75, 25, 115, 205, 300), ...party(9.1, 8.45, 60, 160, 335),
    // By the fire.
    { layer: 'ground', svg: rug(10.75, 5.7, 1.45, 2.5) }, piece(12.8, 5.5, 1.05, 2.9, (...at) => fireplace(...at, r), { light: { radius: 7, color: '#ff9a3c', height: 0.8, x: 12.6, y: 6.95 } }), { x: 11.1, y: 6.2, r: 0.34, svg: chair(11.1, 6.2, -80) }, { x: 11.1, y: 7.7, r: 0.34, svg: chair(11.1, 7.7, -100) }, { x: 11.9, y: 7, r: 0.2, svg: cat(11.9, 7, 30) },
    // The kitchen.
    { kind: 'stove', x: 3.1, y: 15.2, w: 1.5, d: 1.1, r: 0.6, turn: 180, lit: true }, { kind: 'table', x: 4, y: 12.9, w: 1.1, d: 1.9, r: 0.6, laid: 'supper', outline: box(4, 12.9, 1.1, 1.9), ...lit(2.6) }, piece(2.22, 10.5, 0.5, 3, (...at) => shelf(...at, r)), { kind: 'sack', x: 5.4, y: 15.4, r: 0.28 }, { kind: 'sack', x: 5.45, y: 14.75, r: 0.28, turn: 40 }, { x: 4.5, y: 15.4, r: 0.26, svg: bucket(4.5, 15.4) },
    // The back room, with the way up to the beds and the trapdoor to the cellar.
    piece(10.2, 10.3, 1.1, 2.6, (...at) => stairs(...at, 'n')), { kind: 'hatch', x: inn.x + TRAP[0], y: inn.y + TRAP[1], w: 1.1, d: 1.1, r: 0.55, state: 'open', outline: box(inn.x + TRAP[0], inn.y + TRAP[1], 1.1, 1.1) }, { kind: 'barrel', x: 13.5, y: 10.6, r: 0.34 }, { kind: 'crate', x: 13.45, y: 11.4, r: 0.32, turn: 8 }, { kind: 'crate', x: 13.4, y: 13.45, r: 0.34, turn: -6 }, { kind: 'lantern', x: 12, y: 13.6, r: 0.15, lit: true, light: { radius: 3.6 } },
  ]
  return { cols, rows, inn, outside, inside }
}
// In paint, by night.
export function tavern() {
  const { cols, rows, inn, outside, inside } = upstairs()
  return { cols, rows, ground: 'earth', title: 'The Drowned Lamp', body: scene(outside, inn, inside), lighting: { ambient: { color: '#141d40', dark: 0.72 }, ...lightsOf(inn, outside, inside) } }
}

// What is under it. The cellars are as wide as the rooms above them, and the ladder comes
// down from the trapdoor. A passage from the wine store ends under the quay, at the water,
// which is as far from the house as it is in the town.
export function downstairs() {
  const cols = 27, rows = 28, over = houseOf(lamp, { x: 5, y: 14 }), [[x, y, w, h], kitchen, store] = over.rooms.map(({ rects }) => rects[0]), [u, v] = [over.x + TRAP[0], over.y + TRAP[1]]
  const edge = beside(over.up(quay.course), -quay.width * 3), sea = Math.round(edge.reduce((best, p) => (Math.abs(p[0] - over.door.x) < Math.abs(best[0] - over.door.x) ? p : best))[1])
  const draft = ink.floorPlan(cols, rows), key = ['Under the trapdoor', 'Ale cellar', 'Wine store', 'Larder', 'The landing']
  draft.room('foot', 1, key[0], 'A', [store])
  draft.room('ale', 2, key[1], 'A', [[x + 4, y, w - 4, h]])
  draft.room('wine', 3, key[2], 'A', [[x, y, 4, h]])
  draft.room('larder', 4, key[3], 'A', [kitchen])
  draft.corridor('passage', [[x + 1, y - 2, 1, 2]])
  draft.cave('landing', 5, key[4], 'B', [{ e: [12, sea + 2.9, 4.4, 2.5] }, [x + 1, y - 4, 4, 2], [12, sea, 3, 1]])
  draft.corridor('harbour', [[1, 1, cols - 2, sea - 1]])
  draft.door('h', 15, y + h); draft.door('v', x + 4, y + 3); draft.door('h', x + 1, y + h); draft.secret('h', x + 1, y)
  const plan = draft.finish(), shapes = ink.outlines(plan), shore = smooth([[7.4, 9.2], [9.6, 10], [12, 9.8], [14.4, 10.2], [16.6, 9.4]]), [, water] = severed(shapes.floor[0].points, shore), gangplank = [[10.5, 9.3], [10.6, 10.6]]
  const lit = (radius) => ({ lit: true, light: { radius } }), row = (n, x, y) => Array.from({ length: n }, (_, i) => ({ kind: 'barrel', x: x + i * 1.12, y, r: 0.44 })), pile = (kind, ...at) => at.map(([x, y, r = 0.3, turn = 0]) => ({ kind, x, y, r, turn }))
  const things = [
    { kind: 'ladder', x: u, y: v, w: 0.8, d: 1, r: 0.5 }, { kind: 'lantern', x: 13.6, y: 23.4, r: 0.15, ...lit(4.5) }, pile('crate', [16.4, 20.6, 0.32, 8], [16.45, 21.35, 0.3, -5]), pile('sack', [16.5, 23.5, 0.27]),
    row(5, 11.6, 14.7), row(3, 12.4, 17), { kind: 'table', x: 10.2, y: 17.9, w: 0.9, d: 1.7, r: 0.6, laid: 'charts' }, { kind: 'stool', x: 11, y: 17.6, r: 0.24 }, { kind: 'lantern', x: 10.2, y: 16.6, r: 0.15, ...lit(5) }, pile('crate', [16.4, 19.4, 0.34, 4], [15.6, 19.45, 0.3, -9]),
    { kind: 'table', x: 7.3, y: 23, w: 1, d: 2.2, r: 0.7, laid: 'bare' }, pile('sack', [8.5, 25.4], [7.9, 25.5, 0.27], [8.55, 24.7, 0.26]), pile('barrel', [5.6, 25.4, 0.34]),
    { kind: 'skiff', x: 10.1, y: 8.9, turn: 262, length: 3, r: 1 }, { kind: 'coil', x: 9.3, y: 10.9, r: 0.26 }, pile('crate', [11.5, 11.4, 0.34, 14], [12.3, 11.35, 0.3, -8]), { kind: 'chest', x: 14, y: 11.4, r: 0.4, turn: -10 }, pile('barrel', [14.9, 11, 0.34]), { kind: 'lantern', x: 12.9, y: 10.8, r: 0.15, ...lit(6) },
  ].flat()
  return { cols, rows, over, sea, key, plan, shapes, shore, water, gangplank, things }
}
// In ink, with its key.
export function cellar() {
  const { cols, rows, over, sea, key, plan, shapes, shore, water, gangplank, things } = downstairs(), said = (x, y, words, more) => ink.text(x, y, words, { size: 0.62, italic: true, halo: true, ...more })
  return {
    plan, shapes, labels: { landing: [8.2, 11.75], ale: [9.7, 15.1] }, clearings: [{ x: -1, y: -1, w: cols + 2, h: 2 }, { x: -1, y: -1, w: 2, h: rows + 2 }, { x: cols - 1, y: -1, w: 2, h: rows + 2 }, { x: -1, y: rows - 1, w: cols + 2, h: 2 }, { x: 18.3, y: 13.4, w: 8, h: 14 }],
    furniture: () => ({
      under: ink.water(water, 3, { shore: false }) + ink.line(shore, { w: 1.8 }),
      over: [[5.2, 15.4, 4.3], [8.3, 14.3, 2.4], [8.3, 18.3, 1.5], [5.2, 21.4, 3.2]].map(([x, y, long]) => ink.shelf(x, y, 0.5, long)).join('') + ink.scene(things) + ink.gangplank(...gangplank, { width: 0.5 }),
    }),
    margins: () => panel(13.5, 3.2, 8.6, 2.9, { kind: 'scroll' }) + ink.text(13.5, 3.1, 'Below the', { font: 'title', size: 1 }) + ink.text(13.5, 4.2, 'Drowned Lamp', { font: 'title', size: 1 })
      + key.map((name, i) => said(19.4, 16 + i, String(i + 1), { font: 'sc', size: 0.66, italic: false }) + said(20, 16 + i, name, { anchor: 'start' })).join('') + said(over.x + 1.5, over.y - 0.2, 'S', { font: 'sc', size: 0.6, italic: false }) + said(20.6, 5.7, 'Harbour', { size: 0.8 }) + said(20.4, sea + 1.5, 'Fish Quay, above')
      // North is to the right, as it is in the port.
      + ink.line([[20.2, 24], [23, 24]], { w: 2 }) + ink.poly([[22.6, 23.7], [23.7, 24], [22.6, 24.3]], { fill: ink.INK, w: 1.2 }) + said(24.3, 24.26, 'N', { font: 'sc', size: 0.8, italic: false }),
    lighting: { ambient: { color: '#1d1209', dark: 0.42 }, ...lightsOf(things) },
  }
}

const maps = { region: () => chart(region()), port: () => townMap(port()), tavern: () => paint.fieldMap(tavern()), cellar: () => ink.sheet(cellar()) }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const name = process.argv[2] ?? 'tavern'
  if (!maps[name]) throw new Error(`there is no such map as ${name}: choose from ${Object.keys(maps).join(', ')}`)
  process.stdout.write(maps[name]())
}

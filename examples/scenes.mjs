// Places that core lays out and a style draws: a camp in the woods, by day, at dusk and by
// night, a market square, a temple the jungle has taken back and a pass over the
// mountains. Most are drawn twice, in Paint and in Ink, from one layout each.
//
//   node examples/scenes.mjs camp > camp.svg
//   node examples/scenes.mjs camp ink > camp-ink.svg
import { pathToFileURL } from 'node:url'
import { panel } from '@battlecorp/battlemat-atlas/atlas'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { AMBIENT, blob, box, campOf, lightsOf, marketOf, passOf, shadowsOf, smooth, templeOf, woodsOf } from '@battlecorp/battlemat-atlas/core'

// The whole of a map and a little beyond, so that crowns are cut by its edge.
const sheet = (cols, rows) => [[-1, -1], [cols + 1, -1], [cols + 1, rows + 1], [-1, rows + 1]]

// ---- The layouts ------------------------------------------------------------
// Outlaws in a clearing. They have dragged a cart across the lower trail, and it stays
// where it was put: their tents, stores and the wood itself are worked out round it.
function outlaws() {
  const cols = 22, rows = 15, trail = { kind: 'road', line: smooth([[-1, 12.6], [4, 11.4], [8, 10.4], [11, 8.4]]), width: 1.3, ruts: false }, back = { kind: 'road', line: smooth([[23, 3.2], [17.6, 4.4], [13.4, 6.6]]), width: 0.9, ruts: false }
  const barrier = { kind: 'cart', x: 3.6, y: 11.5, turn: 74, outline: box(3.6, 11.5, 2.4, 1.35, 74) }, ground = blob(11.4, 7.6, 8.4, 5.6, { seed: 3, rough: 0.12, sides: 20 }), paths = [trail, back]
  const camp = campOf(ground, { style: 'bandits', density: 0.85, condition: 0.9, hearth: [11.8, 7.4], paths, keep: [barrier], seed: 6 })
  const wood = woodsOf(sheet(cols, rows), { biome: 'woodland', density: 0.8, clear: [ground], keep: [barrier], paths, seed: 4 })
  return { cols, rows, ground: wood.ground, layouts: [paths, wood, camp, [barrier]] }
}
// A shrine with a road still leading to it, and a pool where its forecourt was.
function shrine() {
  const cols = 20, rows = 17, temple = templeOf(9, 7.4, { style: 'columned', w: 8.4, d: 10, turn: -6, condition: 0.42, age: 0.9, biome: 'jungle', seed: 8 }), [x, y] = temple.entrance
  const road = { kind: 'road', line: smooth([[x, y + 0.6], [10.8, 14.6], [13, 18]]), width: 1.5, ruts: false }, pool = { kind: 'pool', area: blob(16.6, 12.4, 1.9, 1.4, { seed: 2 }), seed: 5 }
  const wood = woodsOf(sheet(cols, rows), { biome: 'jungle', density: 0.9, age: 0.85, clear: [temple.outline, pool.area], paths: [road], seed: 3 })
  return { cols, rows, ground: wood.ground, layouts: [road, pool, wood, temple] }
}

// A road over the mountains, with a bridge where a torrent crosses it. Travellers have
// stopped for the night on a shelf above, and the ground is level under them.
function divide() {
  const cols = 24, rows = 16, shelf = blob(5.2, 12.9, 5.8, 3.5, { seed: 2, rough: 0.1, sides: 16 })
  const pass = passOf(sheet(cols, rows), { gorge: true, cave: true, snow: 0.4, clear: [shelf], seed: 3 }), camp = campOf(shelf, { style: 'travellers', density: 0.8, hearth: [3.2, 12.8], paths: [pass.road], keep: pass.things.filter((one) => one.kind === 'ledge'), seed: 2 })
  return { cols, rows, ground: pass.ground, layouts: [pass, camp] }
}

// ---- In paint ---------------------------------------------------------------
const painted = ({ cols, rows, ground, layouts }, more) => ({ cols, rows, ground, body: String(paint.scene(...layouts)), ...more })
export const camp = () => painted(outlaws(), { title: "Gallows' Rest" })
// The same camp later on. The sun is low at dusk and throws long shadows, and after that
// there is only the fire and the torches.
export const dusk = () => { const { layouts, ...rest } = outlaws(); return painted({ ...rest, layouts: [...layouts, shadowsOf(layouts, AMBIENT.dusk)] }, { title: "Gallows' Rest", lighting: { ambient: 'dusk', ...lightsOf(...layouts) } }) }
export const night = () => { const { layouts, ...rest } = outlaws(); return painted({ ...rest, layouts }, { title: "Gallows' Rest", lighting: { ambient: 'night', ...lightsOf(...layouts) } }) }
export const temple = () => painted(shrine(), { title: 'The Green Shrine' })
export const pass = () => painted(divide(), { title: 'The Crow Stair' })
// Market day. The statue and the fires are the author's own, and the stalls keep their
// distance.
export function market() {
  const cols = 22, rows = 15, statue = { kind: 'statue', x: 11, y: 7.5, r: 0.5, seed: 1 }, braziers = [[9.3, 5.8], [12.7, 5.8], [9.3, 9.2], [12.7, 9.2]].map(([x, y]) => ({ kind: 'brazier', x, y, r: 0.35, lit: true })), streets = [{ line: [[11, -1], [11, 16]], width: 2.2 }]
  const fair = marketOf(box(11, 7.5, 20.4, 13.4), { wealth: 'rich', density: 0.9, middle: false, paving: 'flags', paths: streets, keep: [{ x: 11, y: 7.5, r: 1.9 }, ...braziers], seed: 4 })
  const plinth = { kind: 'podium', area: box(11, 7.5, 1.7, 1.7), steps: 2, tread: 0.24 }
  return painted({ cols, rows, ground: 'earth', layouts: [{ kind: 'paving', area: box(11, 7.5, 24, 17), laid: 'cobbles', seed: 2 }, fair, plinth, statue, braziers] }, { title: 'Lantern Square', vignette: true })
}

// ---- In ink -----------------------------------------------------------------
const titled = (words, x, y) => ink.text(x, y, words, { font: 'title', size: 1, halo: true })
// A title over what is drawn has a scroll of its own, which Atlas has.
const scroll = (rows, x, y, w) => panel(x, y, w, rows.length * 1.1 + 0.8, { kind: 'scroll' }) + rows.map((words, i) => titled(words, x, y + (i - (rows.length - 1) / 2) * 1.1 + 0.34)).join('')
export const inked = {
  camp: () => { const { cols, rows, layouts } = outlaws(); return { cols, rows, body: () => String(ink.scene(...layouts)), margins: () => titled("Gallows' Rest", 11, 1.75) } },
  pass: () => { const { cols, rows, layouts } = divide(); return { cols, rows, body: () => String(ink.scene(...layouts)), margins: () => scroll(['The Crow Stair'], 19.9, 14.05, 6.2) } },
  temple: () => { const { cols, rows, layouts } = shrine(); return { cols, rows, body: () => String(ink.scene(...layouts)), margins: () => scroll(['The Green', 'Shrine'], 16.8, 2.4, 4.2) } },
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const maps = { camp, dusk, night, market, temple, pass }, name = process.argv[2] ?? 'camp', drawn = process.argv[3] === 'ink'
  if (!(drawn ? inked : maps)[name]) throw new Error(`there is no such map as ${name}: choose from ${Object.keys(drawn ? inked : maps).join(', ')}`)
  process.stdout.write(drawn ? ink.openSheet(inked[name]()) : paint.fieldMap(maps[name]()))
}

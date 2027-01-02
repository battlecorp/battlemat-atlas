// Places that core lays out and a style draws: a camp in the woods, by day, at dusk and by
// night, a market square, a temple the jungle has taken back and a pass over the
// mountains. Most are drawn twice, in Paint and in Ink, from one layout each.
//
//   node examples/scenes.mjs camp > camp.svg
//   node examples/scenes.mjs camp ink > camp-ink.svg
import { panel } from '@battlecorp/battlemat-atlas/atlas'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { AMBIENT, box, lightsOf, marketOf, shadowsOf } from '@battlecorp/battlemat-atlas/core'
import { outlaws, shrine, divide } from './layouts.mjs'

// ---- In paint ---------------------------------------------------------------
// The layouts go along with the picture, for whoever would change them.
const painted = ({ cols, rows, ground, layouts }, more) => ({ cols, rows, ground, layouts, body: String(paint.scene(...layouts)), ...more })
export const camp = () => painted(outlaws(), { title: "Gallows' Rest" })
// The same camp later on. The sun is low at dusk and throws long shadows, and after that
// there is only the fire and the torches.
export const dusk = () => { const { layouts, ...rest } = outlaws(); return painted({ ...rest, layouts: [...layouts, shadowsOf(layouts, AMBIENT.dusk)] }, { title: "Gallows' Rest", lighting: { ambient: 'dusk', ...lightsOf(...layouts) } }) }
export const night = () => { const { layouts, ...rest } = outlaws(); return painted({ ...rest, layouts }, { title: "Gallows' Rest", lighting: { ambient: 'night', ...lightsOf(...layouts) } }) }
export const temple = () => painted(shrine(), { title: 'The Green Shrine' })
export const pass = () => painted(divide(), { title: 'The Crow Stair' })
// Market day. The statue and the fires are the author's own, and the stalls keep their
// distance.
export function market({ seed = 4, wealth = 'rich', density = 0.9, keep = [] } = {}) {
  const cols = 22, rows = 15, statue = { kind: 'statue', x: 11, y: 7.5, r: 0.5, seed: 1 }, braziers = [[9.3, 5.8], [12.7, 5.8], [9.3, 9.2], [12.7, 9.2]].map(([x, y]) => ({ kind: 'brazier', x, y, r: 0.35, lit: true })), streets = [{ line: [[11, -1], [11, 16]], width: 2.2 }]
  const fair = marketOf(box(11, 7.5, 20.4, 13.4), { wealth, density, middle: false, paving: 'flags', paths: streets, keep: [{ x: 11, y: 7.5, r: 1.9 }, ...braziers, ...keep], seed })
  const plinth = { kind: 'podium', area: box(11, 7.5, 1.7, 1.7), steps: 2, tread: 0.24 }
  return painted({ cols, rows, ground: 'earth', layouts: [{ kind: 'paving', area: box(11, 7.5, 24, 17), laid: 'cobbles', seed: 2 }, fair, plinth, statue, braziers] }, { title: 'Lantern Square', vignette: true })
}

// ---- In ink -----------------------------------------------------------------
const titled = (words, x, y) => ink.text(x, y, words, { font: 'title', size: 1, halo: true })
// A title over what is drawn has a scroll of its own, which Atlas has.
const scroll = (rows, x, y, w) => panel(x, y, w, rows.length * 1.1 + 0.8, { kind: 'scroll' }) + rows.map((words, i) => titled(words, x, y + (i - (rows.length - 1) / 2) * 1.1 + 0.34)).join('')
export const inked = {
  camp: ({ cols, rows, layouts } = outlaws()) => ({ cols, rows, body: () => ink.scene(...layouts), margins: () => titled("Gallows' Rest", 11, 1.75) }),
  pass: ({ cols, rows, layouts } = divide()) => ({ cols, rows, body: () => ink.scene(...layouts), margins: () => scroll(['The Crow Stair'], 19.9, 14.05, 6.2) }),
  temple: ({ cols, rows, layouts } = shrine()) => ({ cols, rows, body: () => ink.scene(...layouts), margins: () => scroll(['The Green', 'Shrine'], 16.8, 2.4, 4.2) }),
}

if (import.meta.filename && import.meta.filename === process.argv[1]) {
  const maps = { camp, dusk, night, market, temple, pass }, name = process.argv[2] ?? 'camp', drawn = process.argv[3] === 'ink'
  if (!(drawn ? inked : maps)[name]) throw new Error(`there is no such map as ${name}: choose from ${Object.keys(drawn ? inked : maps).join(', ')}`)
  process.stdout.write(drawn ? ink.openSheet(inked[name]()) : paint.fieldMap(maps[name]()))
}

// One brig, drawn three times over. In ink she is a plan of her decks, with a letter at each
// ladder that joins one to the next. In paint a raider has grappled her, and later on a storm
// has put her on a reef. It is the same ship each time, down to the crates on her deck.
//
//   node examples/ships.mjs boarding > boarding.svg
//   node examples/ships.mjs wreck > wreck.svg
//   node examples/ships.mjs decks > decks.svg
import { panel } from '@battlecorp/battlemat-atlas/atlas'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { blob, breadthAt, inside, laid, moved, reefOf, SHIPS, shipOf } from '@battlecorp/battlemat-atlas/core'

const marigold = (more) => shipOf({ style: 'brig', cargo: 0.75, crew: 0.8, seed: 12, ...more })
// The whole of a map and a little beyond.
const sheet = (cols, rows) => [[-1, -1], [cols + 1, -1], [cols + 1, rows + 1], [-1, rows + 1]]
// A place so far along a ship, from 0 at her stern to 1 at her bow, and so far out from the
// middle of her, where -1 is her port rail and 1 the other.
const aboard = ({ style, length, beam, x, y, turn }, t, out) => laid([[(t - 0.5) * length, (out * beam * breadthAt(t, SHIPS[style].lines)) / 2]], x, y, turn)[0]

// ---- In paint ---------------------------------------------------------------
export function boarding({ seed = 12 } = {}) {
  const cols = 28, rows = 17, brig = marigold({ seed, x: 13.4, y: 5.7, turn: -4, condition: 0.76 }), raider = shipOf({ style: 'sloop', length: 13, x: 15.2, y: 11.4, turn: 3, cargo: 0.3, seed: 9 })
  const planks = [[0.39, 0.2], [0.67, 0.65]].map(([from, to]) => ({ kind: 'gangplank', line: [aboard(raider, to, -0.84), aboard(brig, from, 0.86)], width: 0.62 }))
  const hooks = [[0.06, 0.1, 0.97], [0.37, 0.545, 1], [0.86, 0.84, 0.96]].map(([from, to, out]) => ({ kind: 'grapnel', line: [aboard(raider, from, -0.6), aboard(brig, to, out)] }))
  const boats = [{ kind: 'skiff', x: 4.6, y: 13.6, w: 1, d: 3, turn: -122, oars: 'out' }]
  // What has gone over the brig's side floats beside the raider, and not on her deck.
  const about = brig.things.filter(({ kind, x, y }) => kind !== 'flotsam' || !inside(raider.outline, x, y))
  return { cols, rows, ground: 'sea', title: 'The Marigold Boarded', body: paint.scene({ kind: 'waves', area: sheet(cols, rows), heading: 24, height: 0.45, seed: 3 }) + paint.scene(about, raider, planks, hooks, boats) }
}
export function wreck({ seed = 12 } = {}) {
  const cols = 28, rows = 18, brig = marigold({ seed, x: 12.4, y: 7.2, turn: 14, condition: 0.24 }), reef = reefOf(blob(12, 10.4, 12.5, 6.4, { seed: 4, rough: 0.3 }), { density: 0.75, keep: brig.hulls, seed: 6 })
  const boats = [{ kind: 'skiff', x: 24.6, y: 15.4, w: 1, d: 3, turn: 128, oars: 'out' }]
  return { cols, rows, ground: 'sea', title: 'What the Storm Left', body: paint.scene({ kind: 'waves', area: sheet(cols, rows), heading: 118, height: 0.75, seed: 8 }, { kind: 'whirlpool', x: 23.6, y: 5.2, r: 3.4, seed: 2 }, reef) + paint.scene(brig, boats) }
}

// ---- In ink -----------------------------------------------------------------
// Her decks one below another, the upper one at the top. A ladder has the same letter at its
// head and at its foot.
export function decks({ seed = 12 } = {}) {
  const cols = 27, rows = 25, brig = marigold({ seed }), at = [[13, 5.4], [13, 12.8], [13, 19.8]], plan = brig.decks.map((deck, i) => moved(deck, ...at[i]))
  const words = (x, y, said, more) => ink.text(x, y, said, { size: 0.62, italic: true, halo: true, ...more })
  const letter = ([x, y], said) => ink.circle(x, y, 0.33, { fill: ink.FLOOR, w: 1.8 }) + ink.text(x, y + 0.19, said, { size: 0.55, font: 'sc' })
  return {
    cols, rows, grid: true,
    body: () => ink.scene(...plan),
    margins: () => brig.decks.map(({ name }, i) => ink.text(26, at[i][1] - 1.9, name, { size: 0.8, font: 'sc', anchor: 'end', halo: true })).join('')
      // The rooms are named outside of her, over or under where they are.
      + plan.slice(1).flatMap(({ rooms }, i) => rooms.map(({ name, at: [x, y] }) => words(x, name === 'Cell' ? at[i + 1][1] + brig.beam / 2 + 0.35 : at[i + 1][1] - brig.beam / 2 - 0.02, name))).join('')
      + brig.links.flatMap(({ from, to, x, y }, i) => [from, to].map((deck) => letter([at[deck][0] + x, at[deck][1] + y], 'ABC'[i]))).join('')
      + panel(22, 22.9, 7.2, 1.9, { kind: 'scroll' }) + ink.text(22, 23.2, 'The Marigold', { size: 1, font: 'title' }),
  }
}

if (import.meta.filename && import.meta.filename === process.argv[1]) {
  const maps = { boarding: () => paint.fieldMap(boarding()), wreck: () => paint.fieldMap(wreck()), decks: () => ink.openSheet(decks()) }, name = process.argv[2] ?? 'boarding'
  if (!maps[name]) throw new Error(`there is no such map as ${name}: choose from ${Object.keys(maps).join(', ')}`)
  process.stdout.write(maps[name]())
}

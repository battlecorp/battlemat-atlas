import { blob, campOf, lightsOf, woodsOf } from '@battlecorp/battlemat-atlas/core'
import { CELL, fieldMap, scene } from '@battlecorp/battlemat-atlas/paint'

const cols = 18, rows = 12
const paths = [
  { kind: 'road', line: [[-1, 10], [4, 8], [7.5, 6.4]], width: 1.5, ruts: false },
  { kind: 'road', line: [[10.5, 5.5], [14, 4], [19, 1]], width: 1.5, ruts: false },
]
const clearing = blob(9, 6, 7, 5, { seed: 3, rough: 0.12, sides: 20 })
const camp = campOf(clearing, { paths, style: 'bandits', seed: 6 })
const wood = woodsOf([[0, 0], [cols, 0], [cols, rows], [0, rows]], { clear: [clearing], paths, seed: 4 })

// Resolve and paint the layout only once. A change of light reuses both.
const body = String(scene(paths, wood, camp))
const tents = camp.things.filter(thing => thing.kind === 'tent').map(({ x, y }) => [x, y])
export function draw(dusk) {
  const lighting = dusk ? { ambient: 'dusk', ...lightsOf(wood, camp) } : undefined
  const svg = fieldMap({ cols, rows, body, lighting })
  return { svg, width: cols * CELL, height: rows * CELL, hearth: camp.hearth, tents }
}

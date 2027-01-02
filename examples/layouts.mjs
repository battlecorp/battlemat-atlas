// Shared by the Node examples and the browser playground. Each takes a `keep` of what
// stands there already, and is worked out round it.
import { blob, box, campOf, passOf, smooth, templeOf, woodsOf } from '@battlecorp/battlemat-atlas/core'

// The whole of a map and a little beyond, so that crowns are cut by its edge.
const sheet = (cols, rows) => [[-1, -1], [cols + 1, -1], [cols + 1, rows + 1], [-1, rows + 1]]

// ---- The layouts ------------------------------------------------------------
// Outlaws in a clearing. They have dragged a cart across the lower trail, and it stays
// where it was put: their tents, stores and the wood itself are worked out round it.
export function outlaws({ seed = 6, style = 'bandits', density = 0.85, keep = [] } = {}) {
  const cols = 22, rows = 15, trail = { kind: 'road', line: smooth([[-1, 12.6], [4, 11.4], [8, 10.4], [11, 8.4]]), width: 1.3, ruts: false }, back = { kind: 'road', line: smooth([[23, 3.2], [17.6, 4.4], [13.4, 6.6]]), width: 0.9, ruts: false }
  const barrier = { kind: 'cart', x: 3.6, y: 11.5, turn: 74, outline: box(3.6, 11.5, 2.4, 1.35, 74) }, ground = blob(11.4, 7.6, 8.4, 5.6, { seed: 3, rough: 0.12, sides: 20 }), paths = [trail, back]
  const camp = campOf(ground, { style, density, condition: 0.9, hearth: [11.8, 7.4], paths, keep: [barrier, ...keep], seed })
  const wood = woodsOf(sheet(cols, rows), { biome: 'woodland', density: 0.8, clear: [ground], keep: [barrier, ...keep], paths, seed: seed - 2 })
  return { cols, rows, ground: wood.ground, layouts: [paths, wood, camp, [barrier]] }
}
// A shrine with a road still leading to it, and a pool where its forecourt was.
export function shrine({ seed = 8, keep = [] } = {}) {
  const cols = 20, rows = 17, temple = templeOf(9, 7.4, { style: 'columned', w: 8.4, d: 10, turn: -6, condition: 0.42, age: 0.9, biome: 'jungle', keep, seed }), [x, y] = temple.entrance
  const road = { kind: 'road', line: smooth([[x, y + 0.6], [10.8, 14.6], [13, 18]]), width: 1.5, ruts: false }, pool = { kind: 'pool', area: blob(16.6, 12.4, 1.9, 1.4, { seed: 2 }), seed: 5 }
  const wood = woodsOf(sheet(cols, rows), { biome: 'jungle', density: 0.9, age: 0.85, clear: [temple.outline, pool.area], paths: [road], keep, seed: seed - 5 })
  return { cols, rows, ground: wood.ground, layouts: [road, pool, wood, temple] }
}

// A road over the mountains, with a bridge where a torrent crosses it. Travellers have
// stopped for the night on a shelf above, and the ground is level under them.
export function divide({ seed = 3, keep = [] } = {}) {
  const cols = 24, rows = 16, shelf = blob(5.2, 12.9, 5.8, 3.5, { seed: 2, rough: 0.1, sides: 16 })
  const pass = passOf(sheet(cols, rows), { gorge: true, cave: true, snow: 0.4, clear: [shelf], keep, seed }), camp = campOf(shelf, { style: 'travellers', density: 0.8, hearth: [3.2, 12.8], paths: [pass.road], keep: [...pass.things.filter((one) => one.kind === 'ledge'), ...keep], seed: 2 })
  return { cols, rows, ground: pass.ground, layouts: [pass, camp] }
}

// A town after dark: who has a lamp at the door, and what its light cannot pass.
//
//   const oldTown = district(boundary, { seed: 42 })
//   townMap({ cols, rows, parts: [oldTown], lighting: { ambient: 'night', ...lampsOf(oldTown) } })
import { hash, seedAt } from '../core/random.mjs'
import { centre } from '../core/polygon.mjs'

// How far the light at a door goes, and how many of each kind have one lit.
const LAMPS = { tavern: [2, 1], guildhall: [1.5, 0.8], townHall: [1.7, 1], temple: [1.6, 0.8], shop: [1.1, 0.4], house: [0.9, 0.3], warehouse: [1, 0.2] }

// The lamps at the doors of some buildings, and the buildings, which are in the way of
// their light: { lights, stands }, for a map's `lighting`. It takes buildings, and
// whatever has some: districts, villages and castles, in lists as deep as is handy. share
// is how many of them are lit, 1 being as usual and 0 none.
export function lampsOf(...parts) {
  const last = parts.at(-1), { share = 1, seed = 1 } = last && !last.toString().includes('<') && !Array.isArray(last) ? parts.pop() : {}, found = new Set()
  const look = (one) => { if (Array.isArray(one)) one.forEach(look); else if (one?.outline && one.door) found.add(one); if (one?.buildings) look(one.buildings); if (one?.church) look(one.church); if (one?.keep?.outline) found.add(one.keep) }
  look(parts)
  const lights = []
  for (const { kind, outline, door } of found) {
    const [radius, lit] = LAMPS[kind] ?? [0, 0]
    if (!door || hash(seedAt(...door, seed), 5) >= lit * share) continue
    // It hangs just outside.
    const [cx, cy] = centre(outline), long = Math.hypot(door[0] - cx, door[1] - cy) || 1
    lights.push({ x: door[0] + ((door[0] - cx) / long) * 0.12, y: door[1] + ((door[1] - cy) / long) * 0.12, radius, bright: radius * 0.3 })
  }
  return { lights, stands: [...found].map(({ outline }) => ({ outline })) }
}

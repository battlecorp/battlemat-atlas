// What lies in the sea, as plain data for any style to draw: reefs, what floats after a
// wreck, and the wake of a ship. All is in cells. Put them in a picture before the ships,
// as scene(reef) + scene(ship), for a ship floats over all of it.
import { course } from './geometry.mjs'
import { laid } from './polygon.mjs'
import { noise, seedAt } from './random.mjs'
import { site, chosen } from './compose.mjs'
import { blob } from './wilds.mjs'

// What a reef is made of, by weight.
export const REEFS = { rocks: { rock: 1 }, coral: { coral: 5, rock: 1 }, mixed: { rock: 2, coral: 3 } }
// The forms that a head of coral grows in.
export const CORALS = ['brain', 'fan', 'fingers']

// A reef over an area: shoals, where the bottom shows through the water, with rocks or coral
// on them that come near the top or break it. style is one of REEFS and density how much of
// it there is, and more only adds. paths are channels { line, width } to stay open, and
// keep and clear are as `site` has them. Gives { area, things }.
export function reefOf(area, { style = 'mixed', density = 0.6, paths = [], keep = [], clear = [], seed = 1 } = {}) {
  if (!REEFS[style]) throw new Error(`there is no such reef as ${style}: choose from ${Object.keys(REEFS).join(', ')}`)
  const on = site(area, { keep, paths, clear, seed })
  // It lies in ridges, so where there is one rock there are more.
  const ridge = (x, y) => Math.max(0, Math.min(1, (noise(x * 0.34, y * 0.34, seed) - 0.3) * 2.2)), shoals = on.strew(2.5, (luck) => ({ kind: 'shoal', r: 1 + luck() * 0.9 }), { share: (x, y) => density * (0.25 + ridge(x, y)), lap: 0.55, salt: 1 }).map((one) => ({ ...one, area: blob(one.x, one.y, one.r * 1.35, one.r, { seed: one.seed, rough: 0.35 }) }))
  const heads = on.strew(0.95, (luck) => { const kind = chosen(REEFS[style], luck()), big = luck(); return { kind, r: kind === 'rock' ? 0.2 + big * big * 0.55 : 0.24 + big * 0.24, tint: luck(), awash: luck() < 0.4, turn: luck() * 360, ...(kind === 'coral' ? { form: CORALS[Math.floor(luck() * CORALS.length)] } : {}) } }, { share: (x, y) => density * ridge(x, y) * 0.95, salt: 2 })
  return { area, things: [...shoals, ...heads] }
}

// What floats about after a wreck, over an area. density is how much of it there is, from 0
// to 1, or a function of x and y, and more only adds. cargo is what else there is besides
// planks, by weight. Gives { area, things }.
export function flotsamOf(area, { density = 0.4, cargo = { barrel: 2, crate: 1.5, spar: 1.5, cloth: 0.8 }, paths = [], keep = [], clear = [], seed = 1 } = {}) {
  const on = site(area, { keep, paths, clear, seed })
  return { area, things: on.strew(1.15, (luck) => { const what = chosen({ plank: 5, ...cargo }, luck()); return { kind: 'flotsam', what, r: (what === 'spar' ? 0.75 : what === 'cloth' ? 0.55 : what === 'plank' ? 0.42 : 0.33) * (0.8 + luck() * 0.4), turn: luck() * 360 } }, { share: density, salt: 3 }) }
}

// The wake of a ship under way: the foam along her sides, and what she leaves behind her.
// speed is how fast she goes, from 0 to 1, and way the course she has come by, up to her
// stern, if it was not straight. Gives { things }.
export function wakeOf({ outline, length, beam, turn = 0, x = 0, y = 0 }, { speed = 0.6, way } = {}) {
  const long = length * (0.5 + speed * 0.9), [stern] = laid([[-length / 2, 0]], x, y, turn), line = way ?? [laid([[-length / 2 - long, 0]], x, y, turn)[0], stern], run = course(line)
  return { things: [{ kind: 'wake', line: run.every(0.5).map(([u, v]) => [u, v]), width: beam, speed, at: laid([[length / 2, 0]], x, y, turn)[0], outline, seed: seedAt(...stern, 3) }] }
}

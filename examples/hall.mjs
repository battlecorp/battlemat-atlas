// Run node examples/hall.mjs > hall.svg
import { pathToFileURL } from 'node:url'
import { floorPlan, outlines, wallPieces, sheet, table } from '@battlecorp/battlemat-atlas/ink'

const draft = floorPlan(24, 18)
draft.room('hall', 1, 'The Hall', 'A', [[3, 3, 8, 6]])
draft.corridor('passage', [[11, 5, 3, 2]])
draft.round('well', 2, 'The Well', 'A', 17, 6, 3)
draft.arch('v', 11, 5, 2)
draft.door('v', 14, 5, 2)

export const plan = draft.finish()
const shapes = outlines(plan)
export const walls = wallPieces(plan, shapes)
export const draw = () => sheet({
  plan, shapes,
  furniture: () => ({ over: table(5, 5, 3, 1.4) }),
})
export const svg = draw()

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.stdout.write(svg)

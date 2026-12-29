// Run node examples/grove.mjs > grove.svg
import { pathToFileURL } from 'node:url'
import { fieldMap, tree, pine, boulder, road } from '@battlecorp/battlemat-atlas/paint'
import { rng } from '@battlecorp/battlemat-atlas/core'

const r = rng(7)
const trail = road([[-1, 8], [5, 5], [10, 6], [17, 2]], 1.3, r)
const trees = tree(3, 3, 1.6, r) + pine(6, 2, 1.2, r) + tree(11, 8, 1.4, r, { hue: 30 })

export const svg = fieldMap({
  cols: 16, rows: 10, ground: 'grass',
  body: trail + trees + boulder(14, 6, 0.8, r),
})

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.stdout.write(svg)

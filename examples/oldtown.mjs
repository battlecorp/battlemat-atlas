// A quarter of a town, built up from a boundary and a seed round one landmark.
import { district, street, temple, townMap } from '@battlecorp/battlemat-atlas/town'
import { cartouche, label, scaleBar } from '@battlecorp/battlemat-atlas/atlas'

const boundary = [[2, 2.4], [12, 1.8], [22, 2.6], [22.4, 14], [12, 15], [2.4, 14.4]]
const minster = temple(12, 7.4, { name: 'The Minster' })
const oldTown = district(boundary, {
  streets: 'medieval', density: 0.8, wealth: 'modest', roofs: ['terracotta', 'terracotta', 'slate'], seed: 42,
  keep: [minster],
  // The house that would stand here is an inn.
  change: [{ at: [5.2, 13.4], kind: 'tavern', name: 'The Bell' }],
})
const road = street([[-1, 16.6], [12, 16], [26, 16.8]], { kind: 'earth', width: 0.8 })

process.stdout.write(townMap({
  cols: 25, rows: 19,
  parts: [
    road, oldTown, label('The Minster', [12, 9.1], { kind: 'note', size: 0.4 }),
    cartouche(20, 17.2, ['Old Town']), scaleBar(2, 17.4, { every: 2, count: 3, step: 60, words: 'Feet', size: 0.34 }),
  ],
}))

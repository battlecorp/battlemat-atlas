// Run node examples/wendmark.mjs > wendmark.svg
import { pathToFileURL } from 'node:url'
import * as atlas from '@battlecorp/battlemat-atlas/atlas'

const { chart, clashes, fieldOf, coast, sea, range, river, forest, road, bridge, crossing, place, label, cartouche, rose } = atlas

const mainland = coast([[-2, -2], [17, -2], [19, 5], [15, 11], [16, 18], [-2, 18]])
const isle = coast([[20.4, 8], [22.4, 7.6], [22.6, 10], [20.8, 10.4]])
const teeth = [[2, 3], [6, 4.6], [11, 3.4]]
const wend = river([[6.4, 5], [8, 8], [12, 9.4], [17, 10.6]])
const highway = road([[13, -1], [11.6, 5.4], [9.8, 10], [4.6, 11], [-1, 10.4]])

const parts = [
  sea([mainland, isle]),
  range(teeth),
  forest([[2.4, 12.4], [7, 12], [9.4, 13.4], [4, 14.8]]),
  wend, highway, bridge(...crossing(highway.course, wend.course)),
  place(atlas.city, 13.8, 10.2, 'Wendmouth', { side: 's' }),
  label('The Grey Teeth', teeth, { kind: 'range' }),
  label('Wend', wend.course, { kind: 'water', at: 0.3 }),
  cartouche(20.8, 3.2, ['Wendmark', 'from the Teeth to the sea']),
  rose(21.4, 13.6, 1),
]
export const conflicts = clashes(parts, fieldOf(26, 16))

export const svg = chart({ cols: 26, rows: 16, parts })

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.stdout.write(svg)

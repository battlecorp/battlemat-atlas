// Every whole map in the illustrated reference, by the name of its picture.
import { chart } from '@battlecorp/battlemat-atlas/atlas'
import { townMap } from '@battlecorp/battlemat-atlas/town'
import * as charts from './charts.mjs'
import * as towns from './towns.mjs'

const each = (start, maps, draw) => Object.fromEntries(Object.entries(maps).map(([name, map]) => [`${start}-${name}`, () => draw(map())]))

export const wholes = {
  ...each('chart', charts, chart),
  ...each('town', towns, townMap),
}

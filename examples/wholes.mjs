// Every whole map in the illustrated reference, by the name of its picture.
import { chart } from '@battlecorp/battlemat-atlas/atlas'
import { openSheet, sheet } from '@battlecorp/battlemat-atlas/ink'
import { fieldMap } from '@battlecorp/battlemat-atlas/paint'
import { townMap } from '@battlecorp/battlemat-atlas/town'
import * as charts from './charts.mjs'
import { cellar, tavern } from './journey.mjs'
import * as scenes from './scenes.mjs'
import { boarding, decks, wreck } from './ships.mjs'
import * as towns from './towns.mjs'
import * as wilds from './wilds.mjs'

const each = (start, maps, draw) => Object.fromEntries(Object.entries(maps).map(([name, map]) => [`${start}-${name}`, () => draw(map())]))

const { inked, ...painted } = scenes
export const wholes = {
  ...each('chart', charts, chart),
  ...each('town', towns, townMap),
  ...each('wild', wilds, fieldMap),
  ...each('scene', { ...painted, boarding, wreck, tavern }, fieldMap),
  ...each('plan', { ...inked, decks }, openSheet),
  ...each('plan', { cellar }, sheet),
}

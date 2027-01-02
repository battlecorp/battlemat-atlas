import * as paint from '@battlecorp/battlemat-atlas/paint'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import { AMBIENT, BIOMES, clearingOf, lightsOf, shadowsOf, woodsOf } from '@battlecorp/battlemat-atlas/core'
import { outlaws, shrine, divide } from '../examples/layouts.mjs'
import { edited, flatten, real, untouched } from './edit.mjs'
import { mediumOf } from './kits.mjs'
import { gapFor, planOf } from './dungeon.mjs'
import { plain } from './lettering.mjs'
import { add, gridLines, specimen, wallLines } from './marks.mjs'

// Ground of one's own, bare or with the growth of its kind of country.
function open({ cols, rows, biome, growth, density, seed, keep }) {
  const sheet = [[-1, -1], [cols + 1, -1], [cols + 1, rows + 1], [-1, rows + 1]]
  if (!BIOMES[biome] || growth === 'none') return { cols, rows, ground: BIOMES[biome]?.ground ?? biome, layouts: [[]] }
  const wood = (growth === 'clearing' ? clearingOf : woodsOf)(sheet, { biome, density, keep, seed })
  return { cols, rows, ground: wood.ground, layouts: [wood] }
}

// Layouts are considerably more expensive than switching the light or grid.
// Retain just the active one, even when browsing an entire collection.
let previous
async function layout({ kind, recipe }, options) {
  const { seed, camp, density, wealth, cols, rows, biome, growth, edits } = options
  const { keep, lots } = edits
  // Wild places are drawn along with what grows there, and town lots are built with the rest.
  const inner = kind === 'wild' ? { removed: edits.removed, placed: edits.placed } : kind === 'town' ? lots : undefined
  const key = JSON.stringify([kind, recipe, seed, camp, density, wealth, cols, rows, biome, growth, keep, inner])
  if (previous?.key === key) return previous.value
  const set = { seed, style: camp, density: density / 100, wealth, keep }
  const shared = { camp: outlaws, temple: shrine, pass: divide }
  let value
  if (recipe === 'own') value = kind === 'field' ? open({ ...set, cols, rows, biome, growth }) : { cols, rows, parts: [] }
  else if (kind === 'town') {
    const { changing, lotsOf } = await import('./town.mjs')
    value = (await import('../examples/towns.mjs'))[recipe]({ seed, keep, built: changing(lots).relet })
    value.things = lotsOf(value.parts)
  } else if (kind === 'chart') value = (await import('../examples/charts.mjs'))[recipe]({ seed })
  else if (kind === 'wild') value = (await import('../examples/wilds.mjs'))[recipe]({ ...set, change: things => edited(things, { ...edits, placed: edits.placed.filter(one => one.kind !== 'label') }, 'field') })
  else if (['boarding', 'wreck', 'decks'].includes(recipe)) value = (await import('../examples/ships.mjs'))[recipe](set)
  else if (['cellar', 'tavern'].includes(recipe)) value = (await import('../examples/journey.mjs'))[recipe]()
  else if (recipe === 'market') value = (await import('../examples/scenes.mjs')).market(set)
  else if (recipe === 'vault') value = { cols: 18, rows: 12 }
  else value = shared[recipe](set)
  previous = { key, value }
  return value
}

// Labels are lettered by each style in its own way.
const spoken = (things, style) => things.map(one => one.kind !== 'label' ? one : {
  svg: style === 'paint' ? paint.label(one.x, one.y, plain(one.text), { size: one.size, rotate: one.turn ?? 0 }) : ink.text(one.x, one.y, plain(one.text), { size: one.size, turn: one.turn ?? 0, halo: true }),
  layer: 'high', x: one.x, y: one.y,
})

// What a map is headed with, where it says nothing itself.
export const headings = { camp: "Gallows' Rest", pass: 'The Crow Stair', temple: 'The Green Shrine' }

export async function drawMap(item, options) {
  const { style, light, grid, title, aged, frame, vignette, ground } = options, medium = mediumOf(item)
  options = { ...options, edits: { ...untouched(), ...options.edits } }
  let base = await layout(item, options)
  const { cols, rows } = base.plan ?? base, { edits } = options
  // What can be picked up, as it was generated, and the map with the edits to it.
  const things = base.layouts ? flatten(base.layouts) : base.things ?? []
  if (base.layouts) base = { ...base, layouts: [spoken(edited(things, edits, medium), style)] }
  const added = base.layouts ? [] : spoken(edited([], item.kind === 'wild' ? { ...edits, placed: edits.placed.filter(one => one.kind === 'label') } : edits, medium), style)
  const { layouts } = base
  const cell = style === 'paint' ? paint.CELL : ink.CELL
  let lighting, svg, walls, failed = 0, picked = things
  const burning = medium === 'field' || medium === 'plan' ? lightsOf(...(layouts ?? [edits.placed.map(one => real(one))])) : undefined
  const sources = layouts ? burning : { ...base.lighting, lights: [...base.lighting?.lights ?? [], ...burning?.lights ?? []], stands: [...base.lighting?.stands ?? [], ...burning?.stands ?? []] }
  if (light === 'original') lighting = base.lighting && added.length ? sources : base.lighting
  else if (light !== 'day') lighting = { ...sources, ambient: light }
  if (style === 'atlas' || style === 'town') {
    const sheet = { ...base, aged, frame: frame === 'original' ? base.frame : frame === 'none' ? false : frame }
    if (style === 'atlas') {
      const { chart } = await import('@battlecorp/battlemat-atlas/atlas'), { regionOf } = await import('./region.mjs')
      const own = regionOf(edits.placed, { seed: options.seed, cols, rows })
      failed = own.failed
      svg = chart({ ...sheet, parts: [base.parts, own.parts] })
    } else {
      const { townMap, lampsOf } = await import('@battlecorp/battlemat-atlas/town'), { townOf } = await import('./town.mjs')
      const own = townOf(edits.placed, { seed: options.seed, lots: edits.lots }), parts = [base.parts, own.parts]
      failed = own.failed
      picked = [...things, ...own.lots]
      if (lighting) lighting = { ambient: light, ...lampsOf(parts) }
      svg = townMap({ ...sheet, parts, ground: ground === 'original' ? base.ground : ground, lighting })
    }
  } else if (medium === 'plan' && item.recipe === 'own') {
    const { plan, labels, names } = planOf(ink.floorPlan, edits.placed, cols, rows), shapes = ink.outlines(plan)
    const inside = ink.scene(spoken(edited([], { ...edits, placed: edits.placed.filter(one => !one.plan) }, medium), 'ink'))
    walls = ink.wallPieces(plan, shapes)
    if (options.open) walls = walls.filter(wall => !wall.door)
    const heading = title && item.name
    svg = ink.sheet({
      plan: options.open ? { ...plan, doors: [] } : plan, shapes, labels, grid, border: options.border, numbers: options.numbers, lighting,
      furniture: () => ({ under: inside.ground, over: inside.low + inside.high }), fonts: ['fell', 'sc', 'title'],
      clearings: heading ? gapFor(heading, cols) : [],
      margins: () => names.map(({ words, x, y, size }) => ink.text(x, y, plain(words), { size, italic: true, halo: true })).join('')
        + (heading ? ink.text(cols / 2, 1.95, plain(heading), { font: 'title', size: 1, halo: true }) : ''),
    })
  } else if (item.recipe === 'vault') {
    const { draw } = await import('../examples/browser/dungeon.mjs')
    const vault = draw(options.open, { ...options, lighting })
    svg = vault.svg
    walls = vault.walls
  } else if (base.plan) {
    walls = ink.wallPieces(base.plan, base.shapes)
    const plan = options.open ? { ...base.plan, doors: [] } : base.plan
    if (options.open) walls = walls.filter(wall => !wall.door)
    svg = ink.sheet({ ...base, plan, grid, border: options.border, numbers: options.numbers,
      margins: title ? base.margins : undefined, fonts: title ? ['fell', 'sc', 'title'] : undefined, lighting })
  } else if (style === 'ink') {
    const sheet = item.recipe === 'own' ? { cols, rows, body: () => ink.scene(...layouts), margins: () => ink.text(cols / 2, 1.75, plain(item.name), { font: 'title', size: 1, halo: true }) }
      : layouts ? (await import('../examples/scenes.mjs')).inked[item.recipe](base) : base
    svg = ink.openSheet({ ...sheet, grid, lighting, margins: layouts && !title ? '' : sheet.margins })
  } else {
    const shaded = light === 'dusk' && layouts ? [...layouts, shadowsOf(layouts, AMBIENT.dusk)] : layouts
    const body = shaded ? String(paint.scene(...shaded)) : base.body + (added.length ? paint.scene(...added) : '')
    svg = paint.fieldMap({ ...base, body, lighting, vignette, title: title ? base.title || (item.recipe === 'own' ? plain(item.name) : headings[item.recipe]) : '' })
  }
  // A few finished sheets have no place to put more on, and it goes over them.
  if (added.length && medium !== 'town' && medium !== 'chart' && style === 'ink' && item.recipe !== 'own') svg = add(svg, String(ink.scene(...added)))
  if (grid && style !== 'ink') svg = add(svg, gridLines(cols, rows, cell))
  if (walls && options.walls) svg = add(svg, wallLines(walls))
  return { svg, cols, rows, wallCount: walls?.length, things: picked, failed }
}

// Draw each sample with the same definitions as the illustrated reference.
let collection
export async function drawElement({ section, index }) {
  collection ??= (await import('../examples/samples.mjs')).samples()
  const { body, svg, crop, style, afloat } = collection[section][index]
  const picture = svg ?? specimen(body)
  const paper = { paint: '#485f57', ink: '#f0e3c4', atlas: '#f2e8cf', town: '#cdd0a0' }
  return { svg: picture, crop, measure: !svg, paper: afloat ? paper.ink : paper[style] }
}

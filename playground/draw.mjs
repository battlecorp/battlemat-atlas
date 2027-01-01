import * as paint from '@battlecorp/battlemat-atlas/paint'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import { AMBIENT, lightsOf, shadowsOf } from '@battlecorp/battlemat-atlas/core'
import { outlaws, shrine, divide } from '../examples/layouts.mjs'

// Layouts are considerably more expensive than switching the light or grid.
// Retain just the active one, even when browsing an entire collection.
let previous
async function layout({ kind, recipe }, { seed, camp, density, wealth }) {
  const key = [kind, recipe, seed, camp, density, wealth].join('/')
  if (previous?.key === key) return previous.value
  const options = { seed, style: camp, density: density / 100, wealth }
  const shared = { camp: outlaws, temple: shrine, pass: divide }
  let value
  if (kind === 'town') value = (await import('../examples/towns.mjs'))[recipe]()
  else if (kind === 'chart') value = (await import('../examples/charts.mjs'))[recipe]()
  else if (kind === 'wild') value = (await import('../examples/wilds.mjs'))[recipe](options)
  else if (['boarding', 'wreck', 'decks'].includes(recipe)) value = (await import('../examples/ships.mjs'))[recipe](options)
  else if (['cellar', 'tavern'].includes(recipe)) value = (await import('../examples/journey.mjs'))[recipe]()
  else if (recipe === 'market') value = (await import('../examples/scenes.mjs')).market(options)
  else if (recipe === 'vault') value = { cols: 18, rows: 12 }
  else value = shared[recipe](options)
  previous = { key, value }
  return value
}

const add = (svg, layer) => svg.replace('</svg>', () => layer + '</svg>')
function gridLines(cols, rows, cell) {
  let lines = ''
  for (let i = 1; i < cols; i++) lines += `M${i * cell} 0v${rows * cell}`
  for (let i = 1; i < rows; i++) lines += `M0 ${i * cell}h${cols * cell}`
  return `<path d="${lines}" stroke="black" stroke-width="2.6" opacity=".32"/><path d="${lines}" stroke="white" opacity=".52"/>`
}

function wallLines(walls) {
  return walls.map(({ start, end, kind }) => {
    const color = ['wall', 'jamb'].includes(kind) ? '#d14532' : '#138f83'
    return `<path d="M${start.x * ink.CELL} ${start.y * ink.CELL} L${end.x * ink.CELL} ${end.y * ink.CELL}" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`
  }).join('')
}

export async function drawMap(item, options) {
  const { style, light, grid, title, aged, frame, vignette, ground } = options
  const base = await layout(item, options)
  const { cols, rows } = base.plan ?? base
  const { layouts } = base
  const cell = style === 'paint' ? paint.CELL : ink.CELL
  let lighting, svg, walls
  if (light === 'original') lighting = base.lighting
  else if (light !== 'day') {
    const sources = layouts ? lightsOf(...layouts) : base.lighting
    lighting = { ...sources, ambient: light }
  }
  if (style === 'atlas' || style === 'town') {
    const sheet = { ...base, aged, frame: frame === 'original' ? base.frame : frame === 'none' ? false : frame }
    if (style === 'atlas') {
      const { chart } = await import('@battlecorp/battlemat-atlas/atlas')
      svg = chart(sheet)
    } else {
      const { townMap, lampsOf } = await import('@battlecorp/battlemat-atlas/town')
      if (lighting) Object.assign(lighting, lampsOf(base.parts))
      svg = townMap({ ...sheet, ground: ground === 'original' ? base.ground : ground, lighting })
    }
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
    const sheet = layouts ? (await import('../examples/scenes.mjs')).inked[item.recipe](base) : base
    svg = ink.openSheet({ ...sheet, grid, lighting, margins: layouts && !title ? '' : sheet.margins })
  } else {
    const things = light === 'dusk' && layouts ? [...layouts, shadowsOf(layouts, AMBIENT.dusk)] : layouts
    const body = things ? String(paint.scene(...things)) : base.body
    const heading = { camp: "Gallows' Rest", pass: 'The Crow Stair', temple: 'The Green Shrine' }
    svg = paint.fieldMap({ ...base, body, lighting, vignette, title: title ? base.title || heading[item.recipe] : '' })
  }
  if (grid && style !== 'ink') svg = add(svg, gridLines(cols, rows, cell))
  if (walls && options.walls) svg = add(svg, wallLines(walls))
  return { svg, cols, rows, wallCount: walls?.length }
}

// Draw each sample with the same definitions as the illustrated reference.
// Fragments have no fixed origin, so the window measures their painted group.
let collection
export async function drawElement({ section, index }) {
  collection ??= (await import('../examples/samples.mjs')).samples()
  const { body, svg, crop, style, afloat } = collection[section][index]
  const fonts = body?.includes('<text') && style !== 'paint' ? ink.fontFaces(Object.keys(ink.FACES)) : ''
  const picture = svg ?? paint.svg(4, 3, fonts + '<g id="specimen">' + body + '</g>')
  const paper = { paint: '#485f57', ink: '#f0e3c4', atlas: '#f2e8cf', town: '#cdd0a0' }
  return { svg: picture, crop, measure: !svg, paper: afloat ? paper.ink : paper[style] }
}

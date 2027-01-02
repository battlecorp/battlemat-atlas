import { untouched } from './edit.mjs'

// Each scene has a stable URL, a gallery thumbnail and a small set of editable
// options. Paint and Ink share the same layouts for camp, shrine and pass. `whole` maps
// keep what was generated as objects that can be picked up, and every map takes more.
export const maps = [
  ['scene-camp', 'Woodland camp', 'Battle maps', 6, 'Gallows’ Rest · bandits · fire · tents · forest'],
  ['scene-market', 'Market square', 'Battle maps', 4, 'Lantern Square · stalls'],
  ['scene-temple', 'Jungle temple', 'Battle maps', 8, 'The Green Shrine · ruins'],
  ['scene-pass', 'Mountain pass', 'Battle maps', 3, 'The Crow Stair · bridge · snow'],
  ['scene-tavern', 'Harbor tavern', 'Battle maps', null, 'The Drowned Lamp · inn'],
  ['plan-vault', 'Hidden vault', 'Dungeons', null, 'door · wall · floor plan · ink'],
  ['plan-cellar', 'Smuggler’s cellar', 'Dungeons', null, 'The Drowned Lamp · ink · cave'],
  ['scene-boarding', 'Boarding party', 'Ships', 12, 'The Marigold · sloop · sea'],
  ['scene-wreck', 'Shipwreck', 'Ships', 12, 'Reef · sea'],
  ['plan-decks', 'Below decks', 'Ships', 12, 'The Marigold · brig · ink'],
  ['wild-gorge', 'River gorge', 'Wilderness', 9, 'The Drowned Stair · waterfall'],
  ['wild-jungle', 'Jungle pool', 'Wilderness', 6],
  ['wild-savanna', 'Savanna', 'Wilderness', 21],
  ['wild-swamp', 'Swamp crossing', 'Wilderness', 15],
  ['wild-tundra', 'Frozen tundra', 'Wilderness', 12],
  ['wild-volcano', 'Lava flow', 'Wilderness', 17, 'Volcano'],
  ['town-village', 'Withy End', 'Towns', 1, 'village · farms'],
  ['town-port', 'Saltmouth', 'Towns', 8, 'harbor · port'],
  ['town-market', 'Harrowgate', 'Towns', 11, 'market town'],
  ['town-castle', 'Tarnhold', 'Towns', 6, 'castle'],
  ['chart-region', 'Harrowmark', 'Atlas', 1, 'regional map · Hallow'],
  ['chart-parish', 'Parish of Tolling', 'Atlas', 1, 'woods'],
  ['chart-world', 'The known world', 'Atlas', 1, 'round'],
  ['chart-handout', 'Expedition map', 'Atlas', 1, 'handout · runes'],
  ['chart-campaign', 'War of the Wend', 'Atlas', 1, 'campaign'],
].map(([id, name, group, seed, keywords = '']) => {
  const [kind, recipe] = id.split('-')
  const dual = ['camp', 'pass', 'temple'].includes(recipe)
  const style = { plan: 'ink', chart: 'atlas', town: 'town' }[kind] ?? 'paint'
  return { id, name, group, seed, keywords, kind, recipe, dual, style, whole: dual || kind === 'wild' || recipe === 'market' }
})

// What a map of one's own starts from. A saved map names the one it was made of, which can
// also be any of the examples.
export const blanks = [
  { id: 'blank-field', name: 'Battle map', kind: 'field', dual: true, style: 'paint', seed: 1 },
  { id: 'blank-plan', name: 'Dungeon', kind: 'plan', style: 'ink', seed: null },
  { id: 'blank-town', name: 'Town', kind: 'town', style: 'town', seed: 1 },
  { id: 'blank-chart', name: 'Region', kind: 'chart', style: 'atlas', seed: 1 },
].map(one => ({ dual: false, group: '', keywords: '', recipe: 'own', whole: true, ...one }))
export const bases = [...maps, ...blanks]
export const sizes = { field: [22, 15], plan: [28, 20], town: [32, 22], chart: [32, 22] }
// The fewest and the most cells across or down a map of one's own.
export const span = [10, 48]
export const own = (base, id, name) => ({ ...base, id, name, base: base.id, group: 'Your maps', keywords: base.name + ' ' + base.group })

export function defaults(item) {
  if (item.kind === 'element') return { background: 'original' }
  return {
    style: item.style, seed: item.seed, camp: 'bandits', wealth: 'rich',
    density: item.recipe === 'camp' ? 85 : 90,
    light: ['tavern', 'cellar'].includes(item.recipe) ? 'original' : 'day',
    grid: item.id === 'blank-plan' || item.base === 'blank-plan', title: false, vignette: true, open: false, walls: false,
    numbers: item.recipe === 'cellar' || (item.recipe === 'own' && item.kind === 'plan'), border: item.recipe === 'cellar' || (item.recipe === 'own' && item.kind === 'plan'),
    frame: 'original', aged: true, ground: 'original', edits: untouched(),
    ...(item.recipe === 'own' && { cols: sizes[item.kind][0], rows: sizes[item.kind][1], biome: 'woodland', growth: 'none' }),
  }
}

const groups = {
  maps: 'Ground and floors', terrain: 'Terrain', walls: 'Walls and roads', plans: 'Floor plans',
  furniture: 'Furniture', supplies: 'Supplies', training: 'Weapons', hearth: 'Fire and taverns',
  dungeon: 'Dungeon props', marks: 'Lettering and shapes', 'wild-trees': 'Trees', 'wild-waters': 'Moving water',
  'wild-rocks': 'Rock and cliffs', 'wild-cover': 'Ground cover', 'wild-clearing': 'Clearings',
  'kit-camps': 'Camp equipment', 'kit-market': 'Market stalls', 'kit-ruins': 'Ruins', 'kit-woods': 'Woodland',
  'kit-relief': 'Heights and slopes', 'kit-lights': 'Lighting', 'kit-ships': 'Ships', 'kit-deck': 'On deck',
  'kit-below': 'Below deck', 'kit-sea': 'Reefs and waves', 'kit-rooms': 'Houses and rooms',
  'atlas-relief': 'Atlas · Relief', 'atlas-growth': 'Atlas · Vegetation', 'atlas-waters': 'Atlas · Water',
  'atlas-ways': 'Atlas · Roads', 'atlas-places': 'Atlas · Places', 'atlas-lettering': 'Atlas · Lettering',
  'atlas-margins': 'Atlas · Frames', 'atlas-beasts': 'Atlas · Beasts', 'town-blocks': 'Town · Districts',
  'town-compounds': 'Town · Settlements', 'town-buildings': 'Town · Buildings', 'town-roofs': 'Town · Roofs',
  'town-streets': 'Town · Streets', 'town-greens': 'Town · Gardens', 'town-walls': 'Town · Walls',
  'town-waterside': 'Town · Waterside', 'town-outskirts': 'Town · Farms',
}

export function element(entry) {
  const { section, index, name, style, detail } = entry
  return {
    ...entry, kind: 'element', id: section + '-' + index, group: groups[section] ?? section,
    name: name.replace(/([a-z])([A-Z])/g, (_, a, b) => a + ' ' + b.toLowerCase()).replace(/^./, s => s.toUpperCase()),
    keywords: [name, style, detail].join(' '), method: name,
  }
}

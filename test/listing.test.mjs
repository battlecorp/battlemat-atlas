import assert from 'node:assert/strict'
import test from 'node:test'
import * as library from '@battlecorp/battlemat-atlas'
import { samples } from '../examples/samples.mjs'
import { bases, maps, defaults, sizes } from '../playground/catalog.mjs'
import { drawMap } from '../playground/draw.mjs'
import { add, carried, create, drawn, move, objectsOf, relet, remove, strew, untouched } from '../playground/edit.mjs'
import { kits, mediumOf, toolOf } from '../playground/kits.mjs'
import { listing } from '../playground/listing.mjs'
import { sources } from '../playground/sources.mjs'
import { started, starts } from '../playground/starters.mjs'

// The code pane says that what it shows is what drew the map, so all of it is run here and
// has to come out the same to the letter.
const given = await sources(), names = Object.keys(library), Program = (async () => {}).constructor
const run = async text => String(await new Program(...names, `return (async () => {\n${text}\n})()`)(...names.map(name => library[name])))
async function same(item, options, what) {
  const made = await drawMap(item, options), text = await listing(item, options, made, given), svg = await run(text)
  // The drawings are long, so only where they part is told.
  const at = svg === made.svg ? -1 : [...svg].findIndex((letter, i) => letter !== made.svg[i])
  assert.ok(svg === made.svg, `${item.id} ${what} differs at ${at}: ${made.svg.slice(at - 30, at + 60)} | ${svg.slice(at - 30, at + 60)}`)
  return text
}
const blank = medium => bases.find(({ id }) => id === 'blank-' + medium)
const all = things => things.reduce((edits, thing) => add(edits, thing), untouched())

// Something made with each tool, and what it needs to stand on.
function made(medium, name) {
  const tool = toolOf(medium, name), { shape } = tool, room = (...cells) => ({ tool: 'room', plan: 'room', cells })
  if (shape === 'brush') return strew(medium, name, [8, 8], 3, 0.7, [])
  if (shape === 'cells') return [
    ...['stairs', 'span', 'chasm'].includes(name) ? [room(3, 3, 12, 12)] : [], ...name === 'span' ? [{ tool: 'chasm', plan: 'chasm', cells: [5, 2, 6, 14] }] : [],
    { tool: name, ...tool.thing, cells: [5, 5, 6, 6] },
  ]
  if (shape === 'link') return [room(3, 3, 5, 5), room(8, 3, 5, 5), { tool: name, ...tool.thing, link: { o: 'v', x: 8, y: 5, len: 1 } }]
  const one = shape ? drawn(medium, name, shape === 'area' ? [[5, 5], [14, 4.5], [15, 12], [6, 13]] : tool.ends ? [[5, 5], [9, 6]] : [[4, 5], [9, 7], [15, 6], [18, 12]], 3) : create(medium, name, 8, 8, 3)
  return [{ ...one, ...(tool.fields.some(({ key }) => key === 'name') && { name: 'Salt\'s & <b>' }), ...(one.kind === 'label' && { text: 'It\'s "here" \\ <b> ${1}' }) }]
}

test('the code for every finished map draws that map', async () => {
  for (const item of maps) {
    const d = defaults(item)
    await same(item, d, 'as it is')
    await same(item, { ...d, seed: d.seed + 1, light: 'night', grid: !d.grid, title: true, walls: true, open: true, ...(item.dual && { style: 'ink' }) }, 'with other settings')
  }
})

test('the code for a new map draws it, however it was begun', async () => {
  const d = defaults(blank('field'))
  for (const set of [{ growth: 'woods', title: true }, { growth: 'clearing', biome: 'swamp', light: 'night' }, { biome: 'sand', vignette: false }]) await same(blank('field'), { ...d, ...set }, JSON.stringify(set))
  for (const [kind, begun] of Object.entries(starts)) for (const start of Object.keys(begun)) await same(blank(kind), { ...defaults(blank(kind)), edits: started(kind, start, ...sizes[kind]), title: true }, start)
  const text = await same({ ...blank('field'), name: 'Mine\nthrow Error()' }, d, 'with a name of two lines')
  assert.match(text, /^\/\/ Mine throw Error\(\)\. /)
})

test('the code has what was made with every tool', async () => {
  for (const [medium, { groups }] of Object.entries(kits)) {
    const item = blank(medium), d = defaults(item), everything = []
    for (const name of Object.values(groups).flatMap(Object.keys)) {
      const things = made(medium, name)
      everything.push(...things)
      await same(item, { ...d, edits: all(things) }, name)
    }
    for (const style of item.dual ? ['paint', 'ink'] : [d.style]) await same(item, { ...d, style, ...(medium !== 'chart' && { light: 'dusk' }), grid: true, edits: all(everything) }, 'with everything in ' + style)
  }
})

test('the code of a finished map has what was moved, taken away and added', async () => {
  for (const item of maps) {
    const medium = mediumOf(item), d = defaults(item), { things } = await drawMap(item, d)
    let { edits } = d
    for (const one of objectsOf(things, edits, medium).slice(3, 7)) edits = one.lot ? relet(edits, one.lot, { kind: 'tavern', name: 'Bell\'s' }) : move(edits, one, 1, 0.5)
    const first = objectsOf(things, edits, medium).find(one => !one.own)
    if (first) edits = remove(edits, first)
    for (const name of medium === 'field' ? ['label', 'torch', 'crate'] : Object.values(kits[medium].groups).flatMap(Object.keys).slice(0, 3)) if (item.whole || medium !== 'plan') edits = add(edits, ...made(medium, name))
    await same(item, { ...d, edits, ...(item.kind !== 'chart' && d.light !== 'original' && { light: 'dusk' }) }, 'edited')
    if (item.seed !== null) await same(item, { ...d, seed: d.seed + 5, edits: carried(edits, medium) }, 'edited, with another seed')
  }
})

test('the code for every element in the reference draws that element', async () => {
  // Clips are numbered as they come.
  const calm = text => text.replace(/clip-?\d+/g, 'clip').replace(/#c\d+|"c\d+"/g, 'c')
  for (const [section, list] of Object.entries(samples())) for (const [index, { name, svg, body }] of list.entries()) {
    assert.ok(calm(await run(await listing({ kind: 'element', name, section, index }))) === calm(svg ?? body), `${section} ${index} ${name}`)
  }
})

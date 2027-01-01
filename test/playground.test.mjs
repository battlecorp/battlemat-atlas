import assert from 'node:assert/strict'
import test from 'node:test'
import { maps, defaults } from '../playground/catalog.mjs'
import { drawMap } from '../playground/draw.mjs'
import { wholes } from '../examples/wholes.mjs'

test('the playground covers every whole map through a preset, style or lighting setting', () => {
  const ids = new Set(maps.map(m => m.id))
  assert.equal(ids.size, maps.length)
  for (const map of maps) {
    if (map.dual) ids.add('plan-' + map.recipe)
    if (map.recipe === 'camp') {
      ids.add('scene-dusk')
      ids.add('scene-night')
    }
  }
  for (const name of Object.keys(wholes)) assert.ok(ids.has(name), name)
})

test('a mountain pass with tiny closed contours also renders in Ink', async () => {
  const item = maps.find(map => map.id === 'scene-pass')
  const { svg } = await drawMap(item, { ...defaults(item), seed: 117, style: 'ink', grid: true })
  assert.match(svg, /viewBox="0 0 1200 800"/)
  assert.ok(!/NaN|Infinity/.test(svg.replace(/<style>[\s\S]*?<\/style>/g, '')))
})

test('a new seed changes the camp and returning to its seed restores it', async () => {
  const item = maps.find(map => map.id === 'scene-camp')
  const options = defaults(item)
  const { svg } = await drawMap(item, options)
  assert.ok((await drawMap(item, { ...options, seed: 24 })).svg !== svg)
  assert.ok((await drawMap(item, options)).svg === svg)
})

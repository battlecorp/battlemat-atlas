import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { reference, refreshLinks } from '../bin/links.mjs'
import { samples } from '../examples/samples.mjs'
import { wholes } from '../examples/wholes.mjs'
import { chart, coast, river, sea } from '@battlecorp/battlemat-atlas/atlas'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import { rng } from '@battlecorp/battlemat-atlas/core'

const markdown = readFileSync(reference, 'utf8')
const gallery = samples()
const maps = Object.entries(wholes).map(([name, map]) => [name, map()])

// These return data, SVG definitions or a wrapper rather than individual marks.
const helpers = {
  paint: ['along', 'cast', 'f', 'floorPlan', 'inPx', 'pick', 'px', 'svg'],
  ink: ['deg', 'ellipseCells', 'f', 'finish', 'floorPlan', 'fontFaces', 'fontFile', 'hash', 'letters',
    'link', 'measure', 'nextClip', 'noise', 'outlines', 'paperDefs', 'polar', 'pt', 'rectCells', 'rectPoints',
    'openSheet', 'ringPoints', 'soften', 'standing', 'withSheet'],
  atlas: ['atop', 'beside', 'bounds', 'chart', 'clashes', 'coast', 'course', 'craggy', 'crossing', 'field', 'fieldOf', 'flowing', 'inside',
    'isolines', 'meeting', 'meetings', 'mix', 'named', 'nearest', 'part', 'ragged', 'reading', 'rounded', 'scatter', 'seedAt',
    'settled', 'shadow', 'smooth', 'soundings', 'spurs', 'stand', 'standing', 'strewn', 'together', 'trace'],
  town: ['kindOf', 'lampsOf', 'lotAt', 'paving', 'shadeOf', 'streetsOf', 'townMap'],
}
// Each style exposes all its drawing modules through a single package entry point.
const lib = new URL('../src/', import.meta.url)
const modules = style => readdirSync(new URL(`${style}/`, lib)).filter(file => file.endsWith('.mjs'))
const styles = readdirSync(lib, { withFileTypes: true }).filter(entry => entry.isDirectory() && entry.name !== 'core').map(entry => entry.name).filter(style => modules(style).length)
// What a style shares with the others is documented once, where it is declared.
const documented = (name, ...where) => new RegExp('\\[`' + name + '\\([^`]*\\)`\\]\\(\\.\\./src/(?:' + where.join('|') + ')/').test(markdown)

test('the reference covers the drawing API and shows each drawable in the gallery', async () => {
  const shown = new Set(Object.values(gallery).flat().map(item => `${item.style}.${item.name}`))
  for (const style of styles) {
    const api = style === 'ink' ? ink.floorPlan(8, 8) : {}
    const exports = await import(`@battlecorp/battlemat-atlas/${style}`)
    for (const file of modules(style)) {
      const source = await import(new URL(`${style}/${file}`, lib))
      for (const [name, value] of Object.entries(source)) {
        assert.equal(exports[name], value, `Missing export ${style}.${name}`)
      }
    }
    Object.assign(api, exports)
    for (const [name, value] of Object.entries(api)) {
      if (typeof value !== 'function') continue
      assert.ok(documented(name, style, 'core'), `Document ${style}.${name} in docs/graphics.md`)
      if (!helpers[style].includes(name)) assert.ok(shown.has(`${style}.${name}`), `Add a gallery example for ${style}.${name}`)
    }
  }
})

test('the reference covers the geometry that every style shares', async () => {
  const exports = await import('@battlecorp/battlemat-atlas/core')
  for (const file of modules('core')) {
    for (const [name, value] of Object.entries(await import(new URL(`core/${file}`, lib)))) {
      assert.equal(exports[name], value, `Missing export core.${name}`)
      if (typeof value === 'function') assert.ok(documented(name, 'core'), `Document core.${name} in docs/graphics.md`)
    }
  }
})

test('gallery examples draw SVG and the reference links to the pictures and source', () => {
  assert.ok(refreshLinks(markdown) === markdown, 'Run npm run gallery to refresh source links')
  for (const [section, items] of [...Object.entries(gallery), ...maps.map(([name, svg]) => [name, [{ name, svg }]])]) {
    const file = `gallery/${section}.jpg`
    assert.ok(markdown.includes(`](${file})`), `Missing reference to ${file}`)
    const bytes = readFileSync(new URL(file, reference))
    assert.equal(bytes.readUInt16BE(0), 0xffd8, file)
    assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9, file)
    for (const { name, svg, body } of items) {
      assert.match(svg ?? body, /<\w/, name)
      assert.doesNotMatch(svg ?? body, /\b(?:NaN|undefined|Infinity)\b/, name)
    }
  }
})

// A browser takes an id to mean the first thing in the picture that has it.
test('two of a kind in one picture are each cut to their own outline', () => {
  const r = rng(5), pond = x => [[x, 1], [x + 2, 1.2], [x + 1, 3]]
  const isle = x => [sea([coast([[x, 2], [x + 3, 2], [x + 3, 5], [x, 5]])]), river([[x + 1, 3], [x + 2, 6]])]
  const pairs = {
    cliff: [2, 6].map(x => paint.cliff([[x, 0], [x + 1, 5]], 9, 5, r)),
    water: [1, 5].map(x => paint.water(pond(x), r)),
    ravine: [2, 6].map(x => paint.ravine([[x, 0], [x + 1, 5]], 2, r)),
    shallows: [1, 5].map(x => paint.shallows(pond(x), r)),
    paving: [1, 5].map(x => paint.paved(pond(x), r)),
    'fallen tent': [1, 5].map(x => paint.tent(x, 2, 0, r, { down: true })),
    'ink paving': [1, 5].map(x => ink.paved(pond(x))),
    'ink pool': [1, 5].map(x => ink.scene([{ kind: 'pool', area: pond(x) }])),
    stands: [4, 5].map(rx => paint.stands({ cols: 14, rows: 10, cx: 7, cy: 5, rx, ry: 3, r })),
    chart: [2, 6].map(x => chart({ cols: 12, rows: 8, parts: isle(x) })),
  }
  for (const [name, pair] of Object.entries(pairs)) {
    const first = new Map()
    for (const [, kind, id, outline] of pair.join('').matchAll(/<(clipPath|mask) id="([^"]+)"[^>]*>(.*?)<\/\1>/gs)) {
      assert.ok((first.get(id) ?? outline) === outline, `the second ${name} is cut to the ${kind} of the first, #${id}`)
      first.set(id, outline)
    }
    assert.ok(first.size > 1, name)
  }
})

// A rectangle as large as the map is there to size a filter. With a stroke on a group round
// it, it showed as a strip along the edges of every map with a rutted road.
test('what sizes a filter is not to be seen', () => {
  const drawings = [...Object.values(gallery).flat().map(({ style, name, detail, svg, body }) => [`${style}.${name}${detail ? ` (${detail})` : ''}`, svg ?? body]), ...maps]
  let sized = 0
  for (const [name, svg] of drawings) {
    const around = ['none']
    for (const [tag, closing, , more, closed] of svg.matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g)) {
      if (closing) { around.pop(); continue }
      const stroke = more.match(/ stroke="([^"]*)"/)?.[1] ?? around.at(-1)
      if (tag === paint.whole) { sized++; assert.equal(stroke, 'none', `${name} draws a line round the whole map`) }
      if (!closed) around.push(stroke)
    }
    assert.deepEqual(around, ['none'], `${name} leaves a tag open`)
  }
  assert.ok(sized > 100)
})

test('Paint and Ink have no id in common, so that a picture can hold both', () => {
  const ids = { paint: new Set(), ink: new Set() }
  // An atlas, a plan of a town and a plan of open ground are drawn on ink's paper.
  const sheets = maps.map(([name, svg]) => ({ style: /^(chart|plan|town)-/.test(name) ? 'atlas' : 'paint', svg }))
  for (const { style, svg, body } of [...Object.values(gallery).flat(), ...sheets, { style: 'paint', svg: paint.svg(1, 1, '') }]) {
    for (const [, id] of (svg ?? body).matchAll(/ id="([^"]+)"/g)) ids[style === 'paint' ? style : 'ink'].add(id)
  }
  assert.ok(ids.paint.size > 9 && ids.ink.size > 9)
  assert.deepEqual([...ids.paint].filter(id => ids.ink.has(id)), [])
})

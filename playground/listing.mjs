// The code that draws what is on the screen, as it is now: for an example the function that
// lays it out, out of its own file, and for a map of one's own the calls that were made to
// draw it, with everything that was changed by hand. Running it gives the same picture.
// Each part of it answers to a branch of `drawMap`, and it is given what that drew.
import * as atlas from '@battlecorp/battlemat-atlas/atlas'
import * as core from '@battlecorp/battlemat-atlas/core'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'
import * as town from '@battlecorp/battlemat-atlas/town'
import { rng } from '@battlecorp/battlemat-atlas'
import { headings } from './draw.mjs'
import { gapFor, planOf } from './dungeon.mjs'
import { left, sizeOf, untouched } from './edit.mjs'
import { mediumOf } from './kits.mjs'
import { plain } from './lettering.mjs'
import { regionOf } from './region.mjs'
import { code, spread, tracer, write } from './trace.mjs'
import { townOf } from './town.mjs'

// Statements out of the examples, with whatever they call on.
function library(sources) {
  const wanted = new Map()
  function need(file, names) {
    if (!wanted.has(file)) wanted.set(file, new Set())
    const list = sources[file], mine = wanted.get(file)
    for (const name of names) for (const one of list) {
      if (mine.has(one) || !(one.names.includes(name) || one.to === name)) continue
      if (one.space) continue
      mine.add(one)
      if (one.file) need(one.file, [name])
      else need(file, one.uses)
    }
  }
  function told(file) {
    const mine = wanted.get(file), used = new Set([...mine].flatMap(one => one.uses ?? [])), lines = []
    for (const space of ['atlas', 'core', 'ink', 'paint', 'town']) {
      const names = [...new Set(sources[file].filter(one => one.space === space).flatMap(one => one.names))].filter(name => used.has(name) && name !== 'rng')
      if (names.length) lines.push(`const { ${names.join(', ')} } = ${space}`)
    }
    for (const one of sources[file]) {
      if (!mine.has(one)) continue
      if (!one.file) { lines.push(one.text); continue }
      // Another file has names of its own.
      const names = one.names.filter(name => used.has(name)), inner = told(one.file)
      lines.push(`const { ${names.join(', ')} } = (() => {\n${(inner + `\nreturn { ${names.join(', ')} }`).replace(/^(?=.)/gm, '  ')}\n})()`)
    }
    return lines.map((text, i) => i && /^(\/\/|function|const \w+ = \(.*\n)/.test(text) ? '\n' + text : text).join('\n')
  }
  return {
    need,
    names: () => [...wanted].flatMap(([file, mine]) => [...mine].flatMap(one => one.names).concat(sources[file].flatMap(one => one.space ? one.names : []))),
    text: () => [...wanted.keys()].filter(file => !file.includes('/')).filter(file => ![...wanted].some(([other, mine]) => other !== file && [...mine].some(one => one.file === file))).map(told),
  }
}

// One thing put down by hand, as the styles are given it.
function thing({ tool, loose, fixed, points, shape, curved, ...one }, style) {
  if (one.kind === 'label') {
    const { x, y, text, size, turn = 0 } = one
    const svg = style === 'paint' ? `paint.label(${write(x)}, ${write(y)}, ${write(plain(text))}, ${write({ size, rotate: turn })})` : `ink.text(${write(x)}, ${write(y)}, ${write(plain(text))}, ${write({ size, turn, halo: true })})`
    return write({ svg: code(svg), layer: 'high', x, y })
  }
  if (points) one[shape === 'area' ? 'area' : 'line'] = curved && points.length > 2 ? code(`core.smooth(${write(points)}, ${write({ closed: shape === 'area' || undefined, step: 0.3 })})`) : points
  const { x, y, turn, outline } = one
  if (outline?.length === 4 && x !== undefined) {
    const [w, d] = sizeOf(one), same = core.box(x, y, w, d, turn).every((p, i) => p.every((n, k) => n === outline[i][k]))
    if (same) one.outline = code(`core.box(${[x, y, w, d, ...turn ? [turn] : []].map(n => write(n)).join(', ')})`)
  }
  return write(one)
}

const list = (name, items) => `const ${name} = [\n${items.map(one => `  ${one},\n`).join('')}]`

const lead = name => `// ${String(name).replace(/\s+/g, ' ').trim()}. Drawn with atlas, core, ink, paint, town and rng.`
// A single element, out of the samples in the reference. They are all made once more, with
// an account of it.
let sampled
function specimen({ name, section, index }, samples) {
  sampled ??= (trace => ({ trace, all: samples(trace.library) }))(tracer({ atlas, core, ink, paint, rng, town }))
  const { svg, body } = sampled.all[section][index], { statements, texts: [text] } = sampled.trace.program([svg ?? body]), whole = /^String\((.*)\)$/.exec(text)
  return [lead(name), '', ...statements, ...statements.length ? [''] : [], `return ${whole && !whole[1].includes(') +') ? whole[1] : text}`].join('\n') + '\n'
}

export async function listing(item, options, drawn, sources) {
  return item.kind === 'element' ? specimen(item, (await import('../examples/samples.mjs')).samples) : program(item, options, drawn, sources)
}

function program(item, options, { things = [], cols, rows }, sources) {
  const edits = { ...untouched(), ...options.edits }, { style, light, grid, title, seed } = options, { recipe, kind } = item, medium = mediumOf(item), own = recipe === 'own'
  const from = library(sources), body = [], over = {}
  const say = (...lines) => body.push(...lines)
  // The function of an example, called with what is set here.
  function example(file, set = {}) {
    from.need(file, [recipe === 'camp' ? 'outlaws' : recipe === 'temple' ? 'shrine' : recipe === 'pass' ? 'divide' : recipe])
    const name = { camp: 'outlaws', temple: 'shrine', pass: 'divide' }[recipe] ?? recipe, given = write({ ...set, keep: edits.keep.length ? code('keep') : undefined })
    if (edits.keep.length && 'seed' in set) say('// The ground that is left free for what was put there by hand.', list('keep', edits.keep.map(ring => write(ring))))
    say(`const map = ${name}(${given === '{}' ? '' : given})`)
  }
  const draw = (name, fields) => spread(`${name}({`, fields, '})')
  const placing = placed => say('// Added or moved by hand.', list('placed', placed.map(one => thing(one, style))))
  // What was taken away or cleared, by its number in the layout.
  function taken() {
    const there = new Set(left(things, edits, medium).map(({ index }) => index)), gone = things.flatMap((_, index) => there.has(index) ? [] : [index])
    if (gone.length) say('// Left out of the layout, since it was moved, deleted or built over.', `const gone = new Set(${write(gone)})`)
    return gone.length > 0
  }
  const lit = (lights, base) => light === 'day' ? undefined : light === 'original' ? undefined : write(Object.fromEntries([...(base ?? []), ['ambient', light]])).replace(/^\{ /, lights ? `{ ...${lights}, ` : '{ ')
  const wallsOver = pieces => { if (options.walls) { from.need('marks', ['wallLines']); over.walls = `wallLines(${pieces})` } }
  const unopened = options.open ? '.filter(wall => !wall.door)' : ''

  let drawing, size = 'map.cols, map.rows'
  if (style === 'atlas' || style === 'town') {
    const fields = []
    if (own) size = `${cols}, ${rows}`
    else {
      const lots = edits.lots.length > 0 && recipe !== 'castle'
      if (lots) {
        from.need('town', ['changing'])
        say('// Buildings that were changed, each by a place on its lot.', list('lots', edits.lots.map(one => write(one))))
      }
      example(style === 'atlas' ? 'charts' : 'towns', style === 'atlas' ? { seed } : { seed, built: lots ? code('changing(lots).relet') : undefined })
    }
    // What one draws oneself is written as the calls that it came to.
    const trace = tracer({ atlas, core, town }), { parts } = style === 'atlas' ? regionOf(edits.placed, { seed, cols, rows, library: trace.library }) : townOf(edits.placed, { seed, lots: edits.lots, library: trace.library })
    const { statements, texts } = trace.program(parts, ['map', 'parts', 'lots', 'keep', 'svg', ...from.names()])
    if (statements.length && !own) say('// Added or moved by hand.')
    say(...statements)
    const pieces = [...own ? [] : ['map.parts'], ...texts], glowing = light !== 'day' && style === 'town', all = spread('[', pieces, ']')
    fields.push(...own ? [`cols: ${cols}`, `rows: ${rows}`] : ['...map'], `aged: ${options.aged}`)
    if (options.frame !== 'original') fields.push('frame: ' + write(options.frame === 'none' ? false : options.frame))
    if (style === 'town' && options.ground !== 'original') fields.push('ground: ' + write(options.ground))
    if (glowing) { say(`const parts = ${all}`); fields.push(`lighting: { ambient: ${write(light)}, ...town.lampsOf(parts) }`, 'parts') }
    else if (texts.length || own) fields.push(`parts: ${all}`)
    drawing = draw(style === 'atlas' ? 'atlas.chart' : 'town.townMap', fields)
  } else if (kind === 'plan' && own) {
    size = `${cols}, ${rows}`
    const trace = tracer({ ink }), { plan, labels, names } = planOf(trace.library.ink.floorPlan, edits.placed, cols, rows), loose = edits.placed.filter(one => !one.plan), heading = title && item.name
    say(...trace.program([plan, plan]).statements, 'const shapes = ink.outlines(plan)')
    if (loose.length) { placing(loose); say('const inside = ink.scene(placed)') }
    const words = names.map(({ words, x, y, size }) => `ink.text(${write(x)}, ${write(y)}, ${write(plain(words))}, ${write({ size, italic: true, halo: true })})`)
    if (heading) words.push(`ink.text(${cols / 2}, 1.95, ${write(plain(heading))}, { font: 'title', size: 1, halo: true })`)
    const fields = [options.open ? 'plan: { ...plan, doors: [] }' : 'plan', 'shapes', `grid: ${grid}`, `border: ${options.border}`, `numbers: ${options.numbers}`]
    if (Object.keys(labels).length) fields.push('labels: ' + write(labels))
    if (lit()) fields.push('lighting: ' + lit(loose.length ? 'core.lightsOf(placed)' : ''))
    if (loose.length) fields.push('furniture: () => ({ under: inside.ground, over: inside.low + inside.high })')
    if (heading) fields.push('clearings: ' + write(gapFor(heading, cols)))
    if (words.length) fields.push(`fonts: ['fell', 'sc', 'title']`, `margins: () => ${spread('[', words, `].join('')`)}`)
    wallsOver(`ink.wallPieces(plan, shapes)${unopened}`)
    drawing = draw('ink.sheet', fields)
  } else if (medium === 'field' && item.whole && kind !== 'wild') {
    const layered = !own || options.growth !== 'none', fields = []
    if (!own) example(recipe === 'market' ? 'scenes' : 'layouts', { seed, ...(recipe === 'camp' && { style: options.camp }), ...(recipe === 'market' && { wealth: options.wealth }), ...(['camp', 'market'].includes(recipe) && { density: options.density / 100 }) })
    else if (layered) {
      const grown = core.BIOMES[options.biome], sheet = `core.box(${cols / 2}, ${rows / 2}, ${cols + 2}, ${rows + 2})`
      if (edits.keep.length) say('// The ground that is left free for what was put there by hand.', list('keep', edits.keep.map(ring => write(ring))))
      say(`const wood = core.${options.growth === 'clearing' ? 'clearingOf' : 'woodsOf'}(${sheet}, ${write({ biome: options.biome, density: options.density / 100, keep: edits.keep.length ? code('keep') : undefined, seed })})`)
      if (grown) say(`const map = { cols: ${cols}, rows: ${rows}, ground: wood.ground, layouts: [wood] }`)
    } else say(`const map = ${write({ cols, rows, ground: core.BIOMES[options.biome]?.ground ?? options.biome, layouts: [] })}`)
    const gone = taken(), { placed } = edits
    if (placed.length) placing(placed)
    if (gone) say('const things = map.layouts.flat(Infinity).flatMap(one => one.things ?? [one])', `const layouts = [things.filter((_, i) => !gone.has(i))${placed.length ? ', placed' : ''}]`)
    else if (placed.length) say('const layouts = [...map.layouts, placed]')
    const layouts = gone || placed.length ? 'layouts' : 'map.layouts', lighting = lit(`core.lightsOf(...${layouts})`)
    if (style === 'ink') {
      fields.push('cols: map.cols', 'rows: map.rows', `body: () => ink.scene(...${layouts})`, `grid: ${grid}`)
      if (lighting) fields.push(`lighting: ${lighting}`)
      if (title) {
        const words = own ? `ink.text(${cols / 2}, 1.75, ${write(plain(item.name))}, { font: 'title', size: 1, halo: true })` : new RegExp(`^  ${recipe}: .*margins: \\(\\) => (.*) \\}\\),$`, 'm').exec(sources.scenes.find(({ names }) => names.includes('inked')).text)[1]
        if (!own) from.need('scenes', ['titled', 'scroll'].filter(name => words.includes(name + '(')))
        fields.push(`margins: () => ${words}`)
      }
      drawing = draw('ink.openSheet', fields)
    } else {
      const shadows = light === 'dusk', scene = `paint.scene(...${layouts}${shadows ? `, core.shadowsOf(${layouts}, core.AMBIENT.dusk)` : ''})`, named = recipe === 'market'
      fields.push('...map')
      if (!named || gone || placed.length || shadows) fields.push(`body: String(${scene})`)
      if (lighting) fields.push(`lighting: ${lighting}`)
      fields.push(`vignette: ${options.vignette}`)
      if (named ? !title : title) fields.push('title: ' + write(title ? own ? plain(item.name) : headings[recipe] : ''))
      drawing = draw('paint.fieldMap', fields)
    }
  } else if (recipe === 'vault') {
    from.need('vault', ['draw'])
    size = '18, 12'
    if (edits.placed.length) placing(edits.placed)
    const lighting = lit(edits.placed.length ? 'core.lightsOf(placed)' : '')
    say(`const vault = draw(${options.open}, { grid: ${grid}, numbers: ${options.numbers}, border: ${options.border}${lighting ? `, lighting: ${lighting}` : ''} })`)
    wallsOver('vault.walls')
    if (edits.placed.length) over.placed = 'ink.scene(placed)'
    drawing = 'vault.svg'
  } else {
    // The maps that are finished as they come: wild country, ships, the tavern and its cellar.
    const wild = kind === 'wild', { placed } = edits, labels = placed.filter(one => one.kind === 'label'), grown = placed.filter(one => one.kind !== 'label'), fields = ['...map'], top = wild ? labels : placed
    if (wild) {
      const gone = taken(), change = gone || grown.length
      if (grown.length) say('// Added or moved by hand.', list('placed', grown.map(one => thing(one, style))))
      example('wilds', { seed, change: change ? code(`things => [...things${gone ? '.filter((_, i) => !gone.has(i))' : ''}${grown.length ? ', ...placed' : ''}]`) : undefined })
      if (labels.length) say(list('labels', labels.map(one => thing(one, style))))
    } else {
      example(['tavern', 'cellar'].includes(recipe) ? 'journey' : 'ships', seed === null ? {} : { seed })
      if (placed.length) placing(placed)
    }
    const name = wild ? 'labels' : 'placed', lights = wild ? placed.length ? `core.lightsOf(${[...grown.length ? ['placed'] : [], ...labels.length ? ['labels'] : []].join(', ')})` : '' : placed.length ? 'core.lightsOf(placed)' : '', shining = ['tavern', 'cellar'].includes(recipe)
    if (light === 'original' ? shining && top.length : light !== 'day') {
      const more = shining && lights ? `lights: [...map.lighting.lights, ...${lights}.lights], stands: [...map.lighting.stands ?? [], ...${lights}.stands]` : ''
      fields.push('lighting: ' + (shining ? `{ ...map.lighting${more ? ', ' + more : ''}${light === 'original' ? '' : `, ambient: ${write(light)}`} }` : lit(lights)))
    } else if (shining && light === 'day') fields.push('lighting: undefined')
    if (recipe === 'cellar') {
      if (options.open) fields.push('plan: { ...map.plan, doors: [] }')
      fields.push(`grid: ${grid}`, `border: ${options.border}`, `numbers: ${options.numbers}`, title ? `fonts: ['fell', 'sc', 'title']` : 'margins: undefined')
      size = 'map.plan.cols, map.plan.rows'
      wallsOver(`ink.wallPieces(map.plan, map.shapes)${unopened}`)
      if (top.length) over.placed = `ink.scene(${name})`
      drawing = draw('ink.sheet', fields)
    } else if (style === 'ink') {
      fields.push(`grid: ${grid}`)
      if (top.length) over.placed = `ink.scene(${name})`
      drawing = draw('ink.openSheet', fields)
    } else {
      if (top.length) fields.push(`body: map.body + paint.scene(${name})`)
      fields.push(`vignette: ${options.vignette}`)
      if (!title) fields.push(`title: ''`)
      drawing = draw('paint.fieldMap', fields)
    }
  }
  if (grid && style !== 'ink') {
    from.need('marks', ['gridLines'])
    over.grid = `gridLines(${size}, ${style === 'paint' ? 'paint' : 'ink'}.CELL)`
  }
  const layers = [over.placed, over.grid, over.walls].filter(Boolean)
  if (layers.length) {
    from.need('marks', ['add'])
    if (drawing !== 'vault.svg') { say(`const svg = ${drawing}`); drawing = 'svg' }
    drawing = `add(${drawing}, ${layers.join(' + ')})`
  }
  const blocks = from.text()
  return [lead(item.name), ...blocks.flatMap(text => ['', text]), ...body.flatMap((line, i) => !i || line.startsWith('//') ? ['', line] : [line]), '', `return ${drawing}`].join('\n') + '\n'
}

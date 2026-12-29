// A whole map of lands, on a sheet of old paper, and the one place to get
// everything it is drawn with:
//
//   import { chart, coast, sea, range, forest, river, label } from '@battlecorp/battlemat-atlas/atlas'
//
//   const mainland = coast([[-2, -2], [20, -2], [18, 9], [11, 14], [-2, 15]])
//   const spine = [[4, 3], [8, 5], [13, 4]]
//   const svg = chart({ cols: 28, rows: 18, parts: [
//     sea([mainland]),
//     range(spine),
//     river([[8, 5], [10, 9], [16, 13]]),
//     forest([[2, 7], [7, 7], [8, 11], [3, 12]]),
//     label('The Grey Teeth', spine, { kind: 'range' }),
//   ] })
//
// The parts can be given in any order and are settled together: what stands up
// is drawn from the farthest to the nearest, and what is strewn, the trees of
// a wood or the peaks of a range, keeps to the land and leaves room for the
// roads, the rivers, the places and the names. What is set down by hand stays
// where it is put.
import { CELL, f, fontFaces, FACES } from '../ink/pen.mjs'
import { idOf } from '../core/random.mjs'
import { paper, paperDefs } from '../ink/sheet.mjs'
import { together, settled, standing, shadow, LAND, SEA } from './part.mjs'
import { frame as framed, fieldOf } from './marginalia.mjs'

export * from './geometry.mjs'
export * from './part.mjs'
export * from './waters.mjs'
export * from './relief.mjs'
export * from './growth.mjs'
export * from './ways.mjs'
export * from './places.mjs'
export * from './lettering.mjs'
export * from './beasts.mjs'
export * from './marginalia.mjs'

//   cols, rows   the size of the sheet, in cells of 50 pixels
//   parts        what is on it, in lists as deep as is handy
//   inset        how far its frame stands in from the edge of the sheet, in
//                cells: one number, or [left, top, right, bottom]
//   frame        how the frame is drawn (see `frame`), or false for a map that
//                runs off the sheet
//   round        a round map, as of a whole world
//   aged         false for new paper
//   seed         for the ageing of it
// Where no part has any land to it, the whole of the sheet is land.
export function chart({ cols, rows, parts = [], inset = 1, frame = 'ruled', round = false, aged = true, seed = 5 }) {
  const width = cols * CELL, height = rows * CELL, all = together(parts), marks = settled(all)
  const box = frame ? fieldOf(cols, rows, inset, round) : null
  const border = box ? framed(box, { round, ...(typeof frame === 'object' ? frame : { kind: frame }) }) : { over: '' }
  const layer = (name) => all[name] ?? ''
  const id = idOf('chart', [width, height, border.field, layer('gaps'), layer('land'), layer('water')].join())
  const words = layer('names') + layer('over') + layer('panels') + border.over
  const fonts = Object.keys(FACES).filter((font) => words.includes(`'${FACES[font][0][0]}'`))
  const within = (name, body) => `<g clip-path="url(#${id}-${name})">${body}</g>`
  // Rivers stop at the shore, and the shore is open where they come to it.
  const dry = (all.lands ?? []).length > 0, inland = (body) => (dry ? within('land', body) : body), water = inland(layer('water'))
  const sheet = `<rect width="${width}" height="${height}"`, blank = `maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">${sheet} fill="#fff"/>`
  const map = `${layer('shoals')}${dry ? layer('land') : `${sheet} fill="${LAND}"/>`}${water}
<g mask="url(#${id}-gaps)">${layer('sea')}<g${dry ? ` mask="url(#${id}-mouths)"` : ''}>${layer('shore')}</g>${inland(layer('banks'))}${water}${inland(layer('ground'))}${layer('ways')}${shadow(all.shade, marks)}${standing(marks)}</g>
<g style="mix-blend-mode:multiply">${inland(layer('wash'))}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(width)}" height="${f(height)}" viewBox="0 0 ${f(width)} ${f(height)}">
<defs>${fonts.length ? fontFaces(fonts) : ''}${aged ? paperDefs(seed) : ''}
<mask id="${id}-gaps" ${blank}${layer('gaps')}</mask>${box ? `<clipPath id="${id}-field"><path d="${border.field}"/></clipPath>` : ''}
${dry ? `<clipPath id="${id}-land">${layer('land')}</clipPath><mask id="${id}-mouths" ${blank}${layer('water').replaceAll(SEA, '#000')}</mask>` : ''}</defs>
${sheet} fill="${SEA}"/>
${box ? within('field', map) : map}
${border.over}${layer('panels')}${layer('names')}${layer('over')}
${aged ? `${sheet} filter="url(#paper-mottle)" style="mix-blend-mode:multiply"/>
${sheet} filter="url(#paper-bleach)" style="mix-blend-mode:overlay" opacity=".7"/>
${paper(width, height, seed).over}` : ''}
</svg>`
}

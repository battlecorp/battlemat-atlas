// A town on a sheet of its own, seen from above:
//
//   import { townMap, district, temple } from '@battlecorp/battlemat-atlas/town'
//   import { label } from '@battlecorp/battlemat-atlas/atlas'
//
//   const minster = temple(12, 7, { name: 'The Minster' })
//   const oldTown = district([[2, 2], [22, 2], [22, 15], [2, 15]], { streets: 'medieval', density: 0.8, keep: [minster], seed: 42 })
//   const svg = townMap({ cols: 24, rows: 17, parts: [oldTown, label('Old Town', [12, 14], { kind: 'region' })] })
//
// A cell is thirty feet, or six cells of a battle map. All that is drawn here is
// a part, as in Atlas, and the names, scales, compasses and titles of Atlas go
// on this sheet as they do on a chart. Parts are laid in the order of their
// layers, and those of one layer in the order they are given.
import { CELL, f, fontFaces, FACES, flick } from '../ink/pen.mjs'
import { idOf, hash, noise } from '../core/random.mjs'
import { lightOver, daylight } from '../core/light.mjs'
import { paper, paperDefs } from '../ink/sheet.mjs'
import { together, settled, standing, shadow, LAND, SEA } from '../atlas/part.mjs'
import { frame as framed, fieldOf } from '../atlas/marginalia.mjs'

// What lies about a town: its colour, that of what grows on it, and how thickly.
export const COUNTRY = {
  meadow: { fill: '#c8ce9d', ink: '#7b8a4c', thick: 0.5 },
  heath: { fill: '#d6cb9f', ink: '#94824a', thick: 0.42 },
  earth: { fill: '#dccfa9', ink: '#a58955', thick: 0.16 },
  snow: { fill: '#eeeee6', ink: '#a9b2ae', thick: 0.14 },
  parchment: { fill: '#efe4c8', ink: '#a38f69', thick: 0 },
}

// The names of a town after dark, lettered again in a pale ink wherever they are not on a
// panel of their own.
function pale(names, clear = [], id, width, height) {
  const sheet = `x="0" y="0" width="${width}" height="${height}"`, panels = clear.filter((one) => one.of?.name === 'a panel').map(({ x, y, w, h }) => `<rect x="${f(x * CELL)}" y="${f(y * CELL)}" width="${f(w * CELL)}" height="${f(h * CELL)}"/>`).join('')
  return `<filter id="${id}-pale" filterUnits="userSpaceOnUse" ${sheet}><feColorMatrix type="matrix" values="0 0 0 0 .95  0 0 0 0 .89  0 0 0 0 .74  0 0 0 1 0"/></filter><mask id="${id}-open" maskUnits="userSpaceOnUse" ${sheet}><rect ${sheet} fill="#fff"/>${panels}</mask>
<g mask="url(#${id}-open)"><g filter="url(#${id}-pale)">${names}</g></g>`
}

//   cols, rows   the size of the sheet, in cells of 50 pixels
//   parts        what is on it, in lists as deep as is handy
//   ground       what lies about the town: meadow, heath, earth, snow or parchment
//   inset        how far its frame stands in from the edge, as on a chart
//   frame        how the frame is drawn (see `frame` in Atlas), or false for none
//   aged         false for new paper
//   lighting     lights in its streets, as light.mjs in core has them. `lampsOf` gives
//                those of some buildings. Names are lettered pale after dark
//   seed         for the ageing of it, and the tufts on the ground
export function townMap({ cols, rows, parts = [], ground = 'meadow', inset = 1, frame = 'ruled', aged = true, lighting, seed = 5 }) {
  const country = COUNTRY[ground]
  if (!country) throw new Error(`there is no such ground as ${ground}: choose from ${Object.keys(COUNTRY).join(', ')}`)
  const width = cols * CELL, height = rows * CELL, all = together(parts), marks = settled(all), layer = (name) => all[name] ?? ''
  const box = frame ? fieldOf(cols, rows, inset) : null, border = box ? framed(box, typeof frame === 'object' ? frame : { kind: frame }) : { over: '' }
  const words = layer('names') + layer('over') + layer('panels') + border.over, fonts = Object.keys(FACES).filter((font) => words.includes(`'${FACES[font][0][0]}'`))
  const id = idOf('town', [width, height, border.field].join()), sheet = `<rect width="${width}" height="${height}"`
  let tufts = ''
  for (let j = 0; j < rows * 2.4; j++) for (let i = 0; i < cols * 2.4; i++) {
    const x = (i + hash(i, j, seed)) / 2.4, y = (j + hash(i, j, seed + 1)) / 2.4, luck = hash(i, j, seed + 2)
    if (noise(x / 2.2, y / 2.2, seed + 3) * 0.8 + luck * 0.35 < country.thick) tufts += flick([x, y], [x - 0.02, y - 0.07], 1, 0.1) + flick([x + 0.03, y], [x + 0.05, y - 0.06], 1, -0.1) + (luck < 0.3 ? flick([x + 0.06, y + 0.01], [x + 0.1, y - 0.03], 1, -0.1) : '')
  }
  const map = `${sheet} fill="${country.fill}"/><path d="${tufts}" fill="${country.ink}" opacity=".75"/>
${['shoals', 'sea', 'land', 'shore', 'banks', 'water', 'ground', 'ways'].map(layer).join('')}${shadow(all.shade, marks)}${standing(marks)}
<g style="mix-blend-mode:multiply">${layer('wash')}</g>
<g fill="${LAND}" opacity=".78">${layer('gaps').replaceAll('#000', LAND)}</g>${lighting ? lightOver(lighting, { width, height, cell: CELL }) : ''}`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(width)}" height="${f(height)}" viewBox="0 0 ${f(width)} ${f(height)}">
<defs>${fonts.length ? fontFaces(fonts) : ''}${aged ? paperDefs(seed) : ''}${box ? `<clipPath id="${id}-field"><path d="${border.field}"/></clipPath>` : ''}</defs>
${sheet} fill="${SEA}"/>
${box ? `<g clip-path="url(#${id}-field)">${map}</g>` : map}
${border.over}${layer('panels')}${layer('names')}${lighting && daylight(lighting.ambient) < 0.5 ? pale(layer('names'), all.clear, id, width, height) : ''}${layer('over')}
${aged ? `${sheet} filter="url(#paper-mottle)" style="mix-blend-mode:multiply" opacity=".6"/>
${sheet} filter="url(#paper-bleach)" style="mix-blend-mode:overlay" opacity=".5"/>
${paper(width, height, seed).over}` : ''}
</svg>`
}

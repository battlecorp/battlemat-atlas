// What the app draws over a finished picture, and round a piece of one.
import * as ink from '@battlecorp/battlemat-atlas/ink'
import { svg as canvas } from '@battlecorp/battlemat-atlas/paint'

export const add = (svg, layer) => svg.replace('</svg>', () => layer + '</svg>')
export function gridLines(cols, rows, cell) {
  let lines = ''
  for (let i = 1; i < cols; i++) lines += `M${i * cell} 0v${rows * cell}`
  for (let i = 1; i < rows; i++) lines += `M0 ${i * cell}h${cols * cell}`
  return `<path d="${lines}" stroke="black" stroke-width="2.6" opacity=".32"/><path d="${lines}" stroke="white" opacity=".52"/>`
}

export function wallLines(walls) {
  return walls.map(({ start, end, kind }) => {
    const color = ['wall', 'jamb'].includes(kind) ? '#d14532' : '#138f83'
    return `<path d="M${start.x * ink.CELL} ${start.y * ink.CELL} L${end.x * ink.CELL} ${end.y * ink.CELL}" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`
  }).join('')
}

// A fragment has no fixed origin, so the window measures its painted group.
export const specimen = body => canvas(4, 3, (/<text/.test(body) && !body.includes("'DejaVu Serif'") ? ink.fontFaces(Object.keys(ink.FACES)) : '') + '<g id="specimen">' + body + '</g>')

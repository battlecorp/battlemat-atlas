// Lines and areas for maps of lands: those of core/geometry.mjs, and the pen
// that draws them.
import { pt, f } from '../ink/pen.mjs'

export { seedAt } from '../core/random.mjs'
export * from '../core/geometry.mjs'

// The path straight through some points. Closed, it runs clockwise as the
// strokes of the pen do, and can share a path with them.
export function trace(points, closed = false) {
  const turn = closed && points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return sum + x * v - u * y }, 0)
  return `M${(turn < 0 ? [...points].reverse() : points).map((p) => pt(...p).map(f).join(' ')).join('L')}${closed ? 'Z' : ''}`
}

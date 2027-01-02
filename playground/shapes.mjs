// A little geometry that the town and regional builders share.
import { centre, crossing as first, inside, meetings } from '@battlecorp/battlemat-atlas/core'
export { meetings }

// The middle of an area, or a place inside it if that is not.
export function middleOf(area) {
  const at = centre(area)
  if (area.length < 3 || inside(area, ...at)) return at
  return area[Math.floor(area.length / 2)]
}
// Where two lines meet about a place, and the heading of the first of them there.
export function crossing(a, b, [x, y]) {
  for (let i = 1; i < a.length; i++) {
    const [p, q] = [a[i - 1], a[i]]
    if (meetings([p, q], b).some(([u, v]) => Math.hypot(u - x, v - y) < 1e-6)) return [x, y, Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI]
  }
  return first(a, b)
}

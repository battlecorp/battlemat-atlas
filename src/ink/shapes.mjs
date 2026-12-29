// The outlines a floor plan is drawn with. The map inks them (sheet.mjs) and
// the walls on the mat follow them (walls.mjs), so the two always agree about
// where a wall is.
//
// Every point carries where on its loop it came from: i for corner i of the
// loop (the start of its edge i), i + 0.5 for a point along edge i.
import { hash, soften } from './pen.mjs'

// A loop of unit edges as the outline it is drawn with: square-cut rooms
// keep their corners, round rooms are pulled onto their circle, and caves
// are pushed about and worn smooth.
function shapeOf(loop, regionAt) {
  const styleOf = (e) => { const r = regionAt(e.cx, e.cy); return r.kind === 'cave' ? 'cave' : r.kind === 'round' ? r : 'square' }
  const n = loop.length
  const pts = [], free = [], onCircle = []
  for (let i = 0; i < n; i++) {
    const before = styleOf(loop[(i + n - 1) % n]), after = styleOf(loop[i])
    let p = [loop[i].x1, loop[i].y1], loose = false, circleOf = null
    if (before === after && before === 'cave') {
      p = [p[0] + (hash(p[0], p[1], 5) - 0.5) * 0.52, p[1] + (hash(p[0], p[1], 6) - 0.5) * 0.52]
      loose = true
    } else if (before === after && typeof before === 'object') {
      const [cx, cy, radius] = before.circle, d = Math.hypot(p[0] - cx, p[1] - cy)
      p = [cx + ((p[0] - cx) * radius) / d, cy + ((p[1] - cy) * radius) / d]
      circleOf = before
    }
    pts.push([p[0], p[1], i]); free.push(loose); onCircle.push(circleOf)
  }
  // Between two points on the same circle, follow the circle.
  const out = [], outFree = []
  for (let i = 0; i < n; i++) {
    out.push(pts[i]); outFree.push(free[i])
    const j = (i + 1) % n
    if (onCircle[i] && onCircle[i] === onCircle[j]) {
      const [cx, cy, radius] = onCircle[i].circle
      const a = Math.atan2(pts[i][1] - cy, pts[i][0] - cx)
      let b = Math.atan2(pts[j][1] - cy, pts[j][0] - cx)
      while (b - a > Math.PI) b -= Math.PI * 2
      while (b - a < -Math.PI) b += Math.PI * 2
      for (const t of [1 / 3, 2 / 3]) { out.push([cx + Math.cos(a + (b - a) * t) * radius, cy + Math.sin(a + (b - a) * t) * radius, i + 0.5]); outFree.push(false) }
    }
  }
  return { loop, points: soften(out, outFree, 2), cave: free.some(Boolean) }
}

// A loop round a chasm, with the bridges over it: a ragged lip, two points to
// an edge, each [x, y, whether it bites into floor, where on the loop].
// nearFloor is the way from a grid corner into whatever floor touches it.
function lipOf(loop, nearFloor) {
  const points = []
  loop.forEach((e, i) => {
    for (const t of [0, 0.5]) {
      const x = e.x1 + (e.x2 - e.x1) * t, y = e.y1 + (e.y2 - e.y1) * t
      const into = nearFloor(Math.round(e.x1), Math.round(e.y1)) && nearFloor(Math.round(e.x2), Math.round(e.y2)) ? [e.y2 - e.y1, -(e.x2 - e.x1)] : null
      // The lip eats into floor, never away from it; against rock it is free.
      const bite = 0.06 + hash(Math.round(x * 2), Math.round(y * 2), 71) * 0.3
      if (into) points.push([x + into[0] * bite, y + into[1] * bite, true, i + t])
      else points.push([x + (hash(Math.round(x * 2), Math.round(y * 2), 72) - 0.5) * 0.5, y + (hash(Math.round(x * 2), Math.round(y * 2), 73) - 0.5) * 0.5, false, i + t])
    }
  })
  return { loop, points }
}

// The plan's outlines: { floor, chasm }, each a list of { loop, points }, and
// a floor's says whether any of it is cave.
export function outlines(plan) {
  const { regionAt, isFloor, outline } = plan
  const inChasm = (x, y) => { const k = regionAt(x, y)?.kind; return k === 'chasm' || k === 'bridge' }
  const nearFloor = (x, y) => {
    let dx = 0, dy = 0
    for (const [i, j] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) if (isFloor(i, j) && !inChasm(i, j)) { dx += i + 0.5 - x; dy += j + 0.5 - y }
    return dx || dy ? [dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy)] : null
  }
  return {
    // The floor: everything open but the chasm.
    floor: outline(isFloor).map((loop) => shapeOf(loop, regionAt)),
    chasm: outline(inChasm).map((loop) => lipOf(loop, nearFloor)),
  }
}

// A floor plan drawn as a sheet of old paper, in pen and ink:
//
//   const plan = draft.finish(), shapes = outlines(plan)
//   const svg = sheet({ plan, shapes, furniture, clearings, labels, margins })
//
// The sheet is the paper, the rock hatched about the dungeon, the floor with
// its grid and its wear, chasms and their bridges, walls, stairs, doors, the
// rooms' numbers and a ruled border. What stands in the rooms and what is
// written in the margins are the adventure's to draw, with the pen (pen.mjs)
// and the pieces of props.mjs.
import { CELL, WALL, INK, PAPER, FLOOR, hash, noise, pt, f, path as pen, line, poly, rect, circle, blot, text, fontFaces, withSheet } from './pen.mjs'
import { rng } from '../core/random.mjs'
import { lightOver } from '../core/light.mjs'
import { wallPieces } from './walls.mjs'

// ---- The paper ------------------------------------------------------------
// Named as the paper's, since paint has a grain and a mottle of its own, and a
// picture may hold both.
export const paperDefs = (seed = 5) => `
<filter id="paper-mottle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0022" numOctaves="5" seed="${seed}"/><feColorMatrix type="matrix" values="0 0 0 0 .42  0 0 0 0 .30  0 0 0 0 .14  1.9 0 0 0 -0.86"/></filter>
<filter id="paper-bleach" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0035" numOctaves="4" seed="${seed + 9}"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 .97  0 0 0 0 .86  0 1.7 0 0 -0.8"/></filter>
<filter id="paper-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="${seed + 2}"/><feColorMatrix type="matrix" values="0 0 0 0 .25  0 0 0 0 .18  0 0 0 0 .1  0 0 1.1 0 -0.52"/></filter>
<filter id="paper-laid" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.35" numOctaves="2" seed="${seed + 4}"/><feColorMatrix type="matrix" values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 .9 0 -0.42"/></filter>
<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="blur-small" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
<radialGradient id="paper-edges" cx="50%" cy="50%" r="72%"><stop offset=".62" stop-color="#5a3d1c" stop-opacity="0"/><stop offset=".9" stop-color="#5a3d1c" stop-opacity=".22"/><stop offset="1" stop-color="#3a2410" stop-opacity=".5"/></radialGradient>`

export function paper(width, height, seed = 5) {
  const r = rng(seed * 7 + 1)
  let stains = ''
  // Foxing: the brown specks old paper gets.
  for (let i = 0; i < Math.round((width * height) / 90000); i++) {
    const x = r() * width, y = r() * height, s = 1.5 + r() * r() * 9
    stains += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s)}" ry="${f(s * (0.6 + r() * 0.5))}" fill="#7a5226" opacity="${f(0.05 + r() * 0.16)}"/>`
  }
  // Where it was folded, twice each way.
  let folds = ''
  for (const t of [1 / 3, 2 / 3]) {
    folds += `<path d="M${f(width * t)} 0 V${height}" stroke="#4a3418" stroke-width="2.2" opacity=".11"/><path d="M${f(width * t + 3)} 0 V${height}" stroke="#fff8e0" stroke-width="2" opacity=".16"/>`
    folds += `<path d="M0 ${f(height * t)} H${width}" stroke="#4a3418" stroke-width="2.2" opacity=".11"/><path d="M0 ${f(height * t + 3)} H${width}" stroke="#fff8e0" stroke-width="2" opacity=".16"/>`
  }
  return {
    under: `<rect width="${width}" height="${height}" fill="${PAPER}"/>
<rect width="${width}" height="${height}" filter="url(#paper-mottle)"/>
<rect width="${width}" height="${height}" filter="url(#paper-bleach)" opacity=".55"/>`,
    over: `<g style="mix-blend-mode:multiply">${stains}</g>${folds}
<rect width="${width}" height="${height}" filter="url(#paper-laid)" opacity=".5"/>
<rect width="${width}" height="${height}" filter="url(#paper-grain)"/>
<rect width="${width}" height="${height}" fill="url(#paper-edges)"/>`,
  }
}

// ---- Rock: the hatching about the dungeon ---------------------------------
function distanceToOpen(px, py, open) {
  let best = 9
  const cx = Math.floor(px), cy = Math.floor(py)
  for (let j = cy - 3; j <= cy + 3; j++) for (let i = cx - 3; i <= cx + 3; i++) {
    if (!open(i, j)) continue
    const dx = Math.max(i - px, 0, px - (i + 1)), dy = Math.max(j - py, 0, py - (j + 1))
    best = Math.min(best, Math.hypot(dx, dy))
  }
  return best
}
// A clearing is where none is drawn, so that something else can be: a
// rectangle { x, y, w, h } or a circle { x, y, r }.
function hatching({ cols, rows, regionAt, isOpen }, clearings) {
  const cleared = (x, y) => clearings.some((c) => (c.r ? Math.hypot(x - c.x, y - c.y) < c.r : x > c.x && y > c.y && x < c.x + c.w && y < c.y + c.h))
  const r = rng(77), gap = 0.4
  let d = ''
  for (let j = 0; j * gap < rows; j++) for (let i = 0; i * gap < cols; i++) {
    const x = (i + 0.5 + (r() - 0.5) * 0.5) * gap, y = (j + 0.5 + (r() - 0.5) * 0.5) * gap
    const turn = r(), bunch = r()
    const here = regionAt(Math.floor(x), Math.floor(y))
    // Square-cut floor hides whatever is under it; caves, round rooms and
    // the chasm are drawn inside their cells, so rock shows at their edges.
    if (here && (here.kind === 'room' || here.kind === 'corridor' || here.kind === 'bridge')) continue
    const reach = 1.25 + 1.5 * noise(x / 3.7, y / 3.7, 41)
    const dist = here ? 0 : distanceToOpen(x, y, isOpen)
    if (dist > reach || cleared(x, y)) continue
    if (dist > reach - 0.5 && bunch < 0.45) continue
    // A tuft: a few strokes side by side, turned away from its neighbours'.
    const a = ((((i + 2 * j) % 4) + 4) % 4) * (Math.PI / 4) + (turn - 0.5) * 0.5 + (hash(i >> 1, j >> 1, 3) > 0.5 ? 0.4 : 0)
    const ux = Math.cos(a), uy = Math.sin(a), n = dist > reach - 0.6 ? 2 : 3 + (bunch > 0.7 ? 1 : 0)
    for (let k = 0; k < n; k++) {
      const o = (k - (n - 1) / 2) * 0.125, half = 0.2 + r() * 0.07
      const [x1, y1] = pt(x - ux * half - uy * o, y - uy * half + ux * o), [x2, y2] = pt(x + ux * (half + r() * 0.04) - uy * o, y + uy * half + ux * o)
      d += `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`
    }
  }
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.35" stroke-linecap="round" opacity=".88"/>`
}

// ---- Floor ----------------------------------------------------------------
// The outlines are worked out in shapes.mjs, which the walls on the mat share.
const floorPath = (shapes) => shapes.map((s) => pen(s.points, { closed: true, waver: s.cave ? 1.6 : 0.9, step: 0.25 })).join('')

function grid(cols, rows) {
  let lines = ''
  for (let x = 1; x < cols; x++) lines += pen([[x, 0], [x, rows]], { waver: 0.5, step: 1.5, seed: 900 + x })
  for (let y = 1; y < rows; y++) lines += pen([[0, y], [cols, y]], { waver: 0.5, step: 1.5, seed: 1200 + y })
  return `<path d="${lines}" clip-path="url(#sheet-floor)" fill="none" stroke="#4d3d2a" stroke-width="1.1" opacity=".3"/>`
}

// Little marks of wear on the floor: specks, pebbles and the odd crack.
function wear(regions) {
  const r = rng(303)
  let dots = '', cracks = ''
  for (const region of regions) {
    if (region.kind === 'chasm' || region.kind === 'bridge') continue
    for (const [x, y] of region.cells) {
      const cave = region.kind === 'cave'
      if (r() < (cave ? 0.5 : 0.16)) {
        const n = 1 + Math.floor(r() * (cave ? 4 : 3)), cx = x + 0.15 + r() * 0.7, cy = y + 0.15 + r() * 0.7
        for (let k = 0; k < n; k++) dots += blot(cx + (r() - 0.5) * 0.3, cy + (r() - 0.5) * 0.3, 0.012 + r() * 0.022, { opacity: 0.7 })
      }
      if (r() < (cave ? 0.05 : 0.022)) {
        let px = x + r(), py = y + r(), a = r() * Math.PI * 2
        const pts = [[px, py]]
        for (let k = 0; k < 3 + Math.floor(r() * 3); k++) { a += (r() - 0.5) * 1.3; px += Math.cos(a) * (0.12 + r() * 0.2); py += Math.sin(a) * (0.12 + r() * 0.2); pts.push([px, py]) }
        cracks += line(pts, { w: 1.1, step: 1, waver: 0, opacity: 0.6 })
      }
    }
  }
  return `<g clip-path="url(#sheet-floor)">${dots}${cracks}</g>`
}

// ---- The chasm ------------------------------------------------------------
function chasm(shapes) {
  let fill = '', lips = ''
  for (const { points: pts } of shapes) {
    fill += pen(pts, { closed: true, waver: 1.2, step: 0.2 })
    // Pale strokes down the cliff from every lip, as light on the rock face.
    const n = pts.length
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n]
      const ex = b[0] - a[0], ey = b[1] - a[1], len = Math.hypot(ex, ey) || 1, nx = ey / len, ny = -ex / len
      for (let k = 0; k < 3; k++) {
        const t = (k + hash(i, k, 81)) / 3, sx = a[0] + ex * t, sy = a[1] + ey * t, reach = (a[2] ? 0.35 : 0.2) + hash(i, k, 82) * (a[2] ? 0.75 : 0.45)
        // The loop keeps the chasm on its right: the cliff falls that way.
        lips += line([[sx - nx * 0.04, sy - ny * 0.04], [sx - nx * reach, sy - ny * reach]], { w: 1.5, ink: PAPER, opacity: 0.5 + hash(i, k, 83) * 0.4, waver: 0.3, step: 0.3 })
      }
    }
  }
  return `<path d="${fill}" fill="#17110c" stroke="${INK}" stroke-width="${WALL}" stroke-linejoin="round"/>${lips}`
}

// A bridge of planks, with a rope along each side. It runs east and west.
function bridge([x, y, w, h]) {
  let s = rect(x - 0.25, y + 0.1, w + 0.5, h - 0.2, { fill: FLOOR, w: 3 })
  for (let i = 0; i <= w * 2; i++) s += line([[x - 0.25 + i * ((w + 0.5) / (w * 2)), y + 0.1], [x - 0.25 + i * ((w + 0.5) / (w * 2)) + (hash(i, 0, 9) - 0.5) * 0.08, y + h - 0.1]], { w: 1.4, opacity: 0.8 })
  for (const px of [x - 0.3, x + w / 2, x + w + 0.3]) for (const py of [y + 0.02, y + h - 0.02]) s += blot(px, py, 0.13)
  // The ropes sag between their posts.
  for (const py of [y - 0.12, y + h + 0.12]) s += line([[x - 0.3, py + (py < y ? 0.14 : -0.14)], [x + w / 4, py], [x + w / 2, py + (py < y ? 0.14 : -0.14)], [x + (3 * w) / 4, py], [x + w + 0.3, py + (py < y ? 0.14 : -0.14)]], { w: 1.6, ink: PAPER, opacity: 0.85 })
  return s
}

// ---- Walls inside the floor, and doors ------------------------------------
function thinWalls(walls) {
  let d = ''
  for (const w of walls) if (w.thin) d += pen(w.o === 'v' ? [[w.x, w.y], [w.x, w.y + w.len]] : [[w.x, w.y], [w.x + w.len, w.y]], { waver: 0.9, step: 0.25 })
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${WALL + 1.5}" stroke-linecap="round"/>`
}
// A door is a leaf between two jambs (two leaves, if it is more than a cell
// wide), a gate is bars, a secret door looks like the wall it is in, and a
// vault's door is a slab with a seal let into it every half cell.
function doorways(doors) {
  let s = ''
  for (const l of doors) {
    const [ax, ay] = l.o === 'v' ? [0, 1] : [1, 0], [nx, ny] = [ay, ax]
    const along = (t, across = 0) => [l.x + ax * t + nx * across, l.y + ay * t + ny * across]
    const wall = (from, to) => line([along(from), along(to)], { w: WALL, waver: 0.6 })
    if (l.kind === 'secret') { s += wall(0, l.len); continue }
    const jamb = l.kind === 'gate' ? 0.14 : l.len === 1 ? 0.2 : 0.22
    s += wall(0, jamb) + wall(l.len - jamb, l.len)
    if (l.kind === 'door') {
      const thick = 0.13
      s += poly([along(jamb, -thick), along(l.len - jamb, -thick), along(l.len - jamb, thick), along(jamb, thick)], { fill: FLOOR, w: 2.4, waver: 0.4 })
      if (l.len > 1) s += line([along(l.len / 2, -thick), along(l.len / 2, thick)], { w: 2.2, waver: 0 })
    } else if (l.kind === 'gate') {
      s += line([along(jamb, -0.07), along(l.len - jamb, -0.07)], { w: 1.5, waver: 0.2 }) + line([along(jamb, 0.07), along(l.len - jamb, 0.07)], { w: 1.5, waver: 0.2 })
      const bars = Math.round((l.len - 2 * jamb) / 0.24)
      for (let i = 0; i <= bars; i++) s += blot(...along(jamb + (i * (l.len - 2 * jamb)) / bars), 0.1)
    } else if (l.kind === 'vault') {
      s += poly([along(jamb - 0.05, -0.26), along(l.len - jamb + 0.05, -0.26), along(l.len - jamb + 0.05, 0.26), along(jamb - 0.05, 0.26)], { fill: INK, w: 2.5, waver: 0.4 })
      for (let t = 0.5; t < l.len; t += 0.5) s += circle(...along(t), 0.12, { fill: PAPER, w: 1.2, n: 10 })
    }
  }
  return s
}

// ---- Stairs ---------------------------------------------------------------
// A region's stairs are rectangles with the way down: [x, y, w, h, 'S']. The
// steps narrow as they go down, the old way of showing which end is lower.
function stairs(regions) {
  let s = ''
  for (const region of regions) for (const [x, y, w, h, way] of region.stairs ?? []) {
    const down = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }[way]
    const length = down[0] ? w : h, breadth = down[0] ? h : w, steps = Math.round(length / 0.34)
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, half = (breadth / 2) * (1 - 0.6 * t) - 0.04
      const along = down[0] + down[1] > 0 ? t * length : length - t * length
      const p = down[0] ? [[x + along, y + h / 2 - half], [x + along, y + h / 2 + half]] : [[x + w / 2 - half, y + along], [x + w / 2 + half, y + along]]
      s += line(p, { w: 1.7, waver: 0.4 })
    }
  }
  // A chute, [x, y, w, h]: a smooth slope south, with the way down marked.
  for (const region of regions) for (const [x, y, w, h] of region.chute ?? []) {
    s += line([[x + 0.3, y + 0.2], [x + 0.3, y + h - 0.2]], { w: 1.4 }) + line([[x + w - 0.3, y + 0.2], [x + w - 0.3, y + h - 0.2]], { w: 1.4 })
    for (let i = 0; i < 4; i++) { const cy = y + 0.9 + i * 1.3; s += line([[x + 0.55, cy], [x + w / 2, cy + 0.5], [x + w - 0.55, cy]], { w: 1.6 }) }
  }
  return s
}

// ---- For the margins ------------------------------------------------------
// A skull, for a title to sit between.
export function skull(x, y, size, o = {}) {
  const s = size
  return circle(x, y - 0.1 * s, 0.5 * s, { fill: o.fill ?? FLOOR, w: 2, ry: 0.46 * s, n: 16 }) +
    rect(x - 0.24 * s, y + 0.22 * s, 0.48 * s, 0.3 * s, { fill: o.fill ?? FLOOR, w: 2 }) +
    blot(x - 0.19 * s, y - 0.08 * s, 0.12 * s) + blot(x + 0.19 * s, y - 0.08 * s, 0.12 * s) +
    line([[x, y + 0.1 * s], [x - 0.05 * s, y + 0.22 * s], [x + 0.05 * s, y + 0.22 * s]], { w: 1.6, waver: 0 }) +
    line([[x - 0.08 * s, y + 0.28 * s], [x - 0.08 * s, y + 0.5 * s]], { w: 1.3, waver: 0 }) + line([[x + 0.08 * s, y + 0.28 * s], [x + 0.08 * s, y + 0.5 * s]], { w: 1.3, waver: 0 })
}
// A compass rose of eight points, with north up the sheet. It wants a clearing
// of radius 3.75 about it.
export function compass(x, y) {
  let s = circle(x, y, 2.35, { w: 2.2 }) + circle(x, y, 2.15, { w: 1.1 }) + circle(x, y, 0.5, { w: 1.4, fill: PAPER })
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; s += line([[x + Math.cos(a) * 2.15, y + Math.sin(a) * 2.15], [x + Math.cos(a) * (i % 4 ? 2.02 : 1.86), y + Math.sin(a) * (i % 4 ? 2.02 : 1.86)]], { w: 1.2, waver: 0 }) }
  // Eight points, each a kite, half of it inked.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2, long = i % 2 ? 1.75 : i === 0 ? 3.15 : 2.7, side = i % 2 ? 0.3 : 0.42
    const tip = [x + Math.cos(a) * long, y + Math.sin(a) * long]
    const left = [x + Math.cos(a - Math.PI / 2) * side * 0.9 + Math.cos(a) * side, y + Math.sin(a - Math.PI / 2) * side * 0.9 + Math.sin(a) * side]
    const right = [x + Math.cos(a + Math.PI / 2) * side * 0.9 + Math.cos(a) * side, y + Math.sin(a + Math.PI / 2) * side * 0.9 + Math.sin(a) * side]
    s += poly([[x, y], left, tip], { fill: INK, w: 1.3, waver: 0.2 }) + poly([[x, y], right, tip], { fill: PAPER, w: 1.3, waver: 0.2 })
  }
  s += blot(x, y, 0.1) + text(x, y - 3.4, 'N', { font: 'sc', size: 0.9 })
  return s
}
// Words in the margins: each { x, y, words } and whatever else of the pen's
// lettering it wants (size, anchor, turn, ink, opacity, font, spacing).
export const notes = (list) => list.map((n) => text(n.x, n.y, n.words, { italic: true, size: n.size ?? 0.42, anchor: n.anchor ?? 'middle', turn: n.turn, ink: n.ink, opacity: n.opacity ?? 0.9, font: n.font, spacing: n.spacing })).join('')

// A room's number stands in the corner of its first rectangle, or at the top
// of a round room, unless labels gives it a place of its own (as it must for
// a cave, which has neither).
function numbers(rooms, labels) {
  let s = ''
  for (const room of rooms) {
    if (!labels[room.id] && !room.rects) throw new Error(`${room.id} has no rectangle for its number to stand in: give it a place in labels`)
    const [x, y] = labels[room.id] ?? (room.circle ? [room.circle[0], room.circle[1] - room.circle[2] + 1.2] : [room.rects[0][0] + 0.75, room.rects[0][1] + 0.98])
    s += text(x, y, String(room.num), { size: 0.74, halo: true })
  }
  return s
}

// ---- The whole sheet ------------------------------------------------------
//   plan, shapes   a finished floor plan and its outlines (plan.mjs, shapes.mjs)
//   furniture()    what stands in the rooms, as { under, over }: SVG drawn
//                  under and over the chasm, the walls and the doors
//   clearings      where no rock is hatched (see hatching)
//   labels         where a room's number goes, by the room's id (see numbers)
//   margins()      what else is on the sheet: its title, a compass, notes
//   lighting       lights on the floors, as light.mjs in core has them: a wash of ink that
//                  leaves the paper bare where they fall. Walls and shut doors stop them
// It is plan.cols by plan.rows cells of CELL pixels.
export function sheet(options) {
  return withSheet(() => drawSheet(options))
}

// The dark on the floors of a plan. A gate lets light through, and so does a door that
// is `open`. The group that is cut to the floors is what darkens them, since nothing inside
// it can blend with what is under it.
export const GLOOM = '#1d1209'
function dim(plan, shapes, floor, lighting, width, height) {
  const stands = wallPieces(plan, shapes).filter(({ kind, door }) => kind !== 'gate' && !door?.open).map(({ start, end }) => ({ line: [[start.x, start.y], [end.x, end.y]] }))
  return `<clipPath id="lit-floor"><path d="${floor}"/></clipPath><g clip-path="url(#lit-floor)" style="mix-blend-mode:multiply">${lightOver(lighting, { width, height, cell: CELL, stands, wash: GLOOM, glow: 0 })}</g>`
}

function drawSheet({
  plan, shapes, furniture = () => ({}), clearings = [], labels = {}, margins = () => '', lighting,
  grid: showGrid = true, numbers: showNumbers = true, border = true, fonts = showNumbers ? undefined : [],
}) {
  const { cols, rows, regions } = plan
  const width = cols * CELL, height = rows * CELL
  const sheetPaper = paper(width, height)
  const d = floorPath(shapes.floor)
  const { under = '', over = '' } = furniture()
  const m = 0.85
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs>${fontFaces(fonts)}${paperDefs()}</defs>
${sheetPaper.under}
${hatching(plan, clearings)}
<path d="${d}" fill="${FLOOR}" stroke="${INK}" stroke-width="${WALL * 2}" stroke-linejoin="round"/>
<path d="${d}" fill="${FLOOR}"/>
<clipPath id="sheet-floor"><path d="${d}"/></clipPath>${showGrid ? grid(cols, rows) : ''}
${wear(regions)}
${under}
${chasm(shapes.chasm)}
${regions.filter((region) => region.kind === 'bridge').map((region) => bridge(region.rects[0])).join('')}
${thinWalls(plan.walls)}
${stairs(regions)}
${doorways(plan.doors)}
${over}${lighting ? dim(plan, shapes, d, lighting, width, height) : ''}
${showNumbers ? numbers(plan.rooms, labels) : ''}
${margins()}
${border ? rect(m, m, cols - 2 * m, rows - 2 * m, { w: 4.5, step: 1 }) + rect(m + 0.2, m + 0.2, cols - 2 * m - 0.4, rows - 2 * m - 0.4, { w: 1.5, step: 1 }) : ''}
${sheetPaper.over}
</svg>`
}

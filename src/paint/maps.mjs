// Maps in colour, drawn as SVG so that an adventure needs no artwork from
// anywhere else: whole maps of stone, of open ground and of floorboards
// (stoneMap, fieldMap, boardsMap), and the things that stand on them, from
// trees and ramparts to mugs and a cat.
//
// Everything is in grid cells; CELL is a cell in pixels. A thing that is
// scattered or rough takes r, a seeded generator (random.mjs), so that it is
// the same each time it is drawn. A stone map's floor plan also gives its mat
// the walls that line of sight is worked out from (see floorPlan).
import { rng } from '../core/random.mjs'
import { CELL, px, svg, f, TAU, dot, plate, banner } from './drawing.mjs'
import { flowerPatch, rubble } from './terrain.mjs'
import { brazier, glow, cobweb } from './props.mjs'

export { CELL, FONT, DEFS, plate, label, banner, outline } from './drawing.mjs'
export {
  tree, pine, flowers, stump, logSeat, reeds, boulder, rubble, masonry, rampart, pennant, tower,
  cobbles, nest, feather, snow, cliff, road, water, stream, stands,
} from './terrain.mjs'
export * from './props.mjs'

// Rooms, as [x, y, width, height], make a floor; every cell edge between
// floor and rock is a wall, and edges in a line are joined into one.
export function floorPlan(cols, rows, rooms) {
  const floor = Array.from({ length: cols }, () => Array(rows).fill(false))
  for (const [x, y, w, h] of rooms) for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) floor[i][j] = true
  const isFloor = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && floor[x][y]
  const horizontal = new Map(), vertical = new Map()
  const add = (map, key, value) => (map.get(key) ?? map.set(key, []).get(key)).push(value)
  for (let x = 0; x < cols; x++) for (let y = 0; y <= rows; y++) if (isFloor(x, y) !== isFloor(x, y - 1)) add(horizontal, y, x)
  for (let y = 0; y < rows; y++) for (let x = 0; x <= cols; x++) if (isFloor(x, y) !== isFloor(x - 1, y)) add(vertical, x, y)
  const runs = (cells) => {
    cells.sort((a, b) => a - b)
    const out = []
    let start = cells[0], prev = cells[0]
    for (const c of cells.slice(1)) { if (c !== prev + 1) { out.push([start, prev + 1]); start = c } prev = c }
    out.push([start, prev + 1])
    return out
  }
  const edges = []
  for (const [y, cells] of horizontal) for (const [a, b] of runs(cells)) edges.push({ start: { x: a, y }, end: { x: b, y } })
  for (const [x, cells] of vertical) for (const [a, b] of runs(cells)) edges.push({ start: { x, y: a }, end: { x, y: b } })
  return { cols, rows, rooms, isFloor, edges }
}

// ---- Whole maps -----------------------------------------------------------

// A dungeon of flagstones cut into rock. `under` is drawn on the floor
// (rugs), `over` on top of it (furniture). A light is [x, y, radius]; a
// fourth value of false leaves out its brazier (a candle, a hearth).
export function stoneMap({ plan, seed = 7, under = '', over = '', doors = '', plates = [], lights = [], title = '' }) {
  const { cols, rows, rooms, isFloor, edges } = plan
  const r = rng(seed)
  const W = cols * CELL, H = rows * CELL
  const rects = rooms.map(([x, y, w, h]) => `<rect x="${px(x)}" y="${px(y)}" width="${px(w)}" height="${px(h)}"/>`).join('')
  let slabs = '', bright = '', dim = ''
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
    if (!isFloor(x, y)) continue
    const split = r() < 0.25 ? 2 : 1, size = CELL / split
    for (let i = 0; i < split; i++) for (let j = 0; j < split; j++) {
      const sx = x * CELL + i * size + 2, sy = y * CELL + j * size + 2, s = size - 4
      slabs += `<rect x="${sx}" y="${sy}" width="${s}" height="${s}" rx="4" fill="hsl(${f(26 + r() * 10)} ${f(7 + r() * 7)}% ${f(45 + r() * 14)}%)"/>`
      bright += `M${sx + 2} ${sy + s - 3} V${sy + 2} H${sx + s - 3}`
      dim += `M${sx + s - 1.5} ${sy + 3} V${sy + s - 1.5} H${sx + 3}`
    }
  }
  let cracks = ''
  for (let n = 0; n < 60; n++) {
    const x = Math.floor(r() * cols), y = Math.floor(r() * rows)
    if (!isFloor(x, y)) continue
    let cx = (x + r()) * CELL, cy = (y + r()) * CELL
    let d = `M${cx.toFixed(0)} ${cy.toFixed(0)}`
    const heading = r() * Math.PI * 2
    for (let k = 0; k < 4 + r() * 4; k++) {
      cx += Math.cos(heading + (r() - 0.5) * 1.6) * 18; cy += Math.sin(heading + (r() - 0.5) * 1.6) * 18
      d += ` L${cx.toFixed(0)} ${cy.toFixed(0)}`
    }
    cracks += `<path d="${d}" fill="none" stroke="#2a2622" stroke-width="${(1.2 + r() * 1.6).toFixed(1)}" stroke-linecap="round" opacity="${(0.3 + r() * 0.3).toFixed(2)}"/>`
  }
  // What gathers along the walls: damp and moss, fallen stones, and cobwebs in the corners.
  let moss = '', fallen = '', webs = ''
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
    if (!isFloor(x, y)) continue
    const n = !isFloor(x, y - 1), s = !isFloor(x, y + 1), w = !isFloor(x - 1, y), e = !isFloor(x + 1, y)
    if (!(n || s || w || e)) continue
    const ox = w ? 0.16 : e ? 0.84 : 0.2 + r() * 0.6, oy = n ? 0.16 : s ? 0.84 : 0.2 + r() * 0.6
    if (r() < 0.2) moss += `<ellipse cx="${f((x + ox) * CELL)}" cy="${f((y + oy) * CELL)}" rx="${f(12 + r() * 22)}" ry="${f(9 + r() * 14)}" fill="hsl(${f(88 + r() * 30)} 32% ${f(22 + r() * 10)}%)" opacity="${f(0.35 + r() * 0.3)}"/>`
    if (r() < 0.09) fallen += rubble(x + ox, y + oy, r, 3 + Math.floor(r() * 4), 0.16)
    for (const [a, b, cx, cy, sx, sy] of [[n, w, x, y, 1, 1], [n, e, x + 1, y, -1, 1], [s, w, x, y + 1, 1, -1], [s, e, x + 1, y + 1, -1, -1]]) {
      if (a && b && r() < 0.6) webs += cobweb(cx + sx * 0.07, cy + sy * 0.07, sx, sy, 0.55 + r() * 0.5)
    }
  }
  const wallPath = edges.map((w) => `M${px(w.start.x)} ${px(w.start.y)}L${px(w.end.x)} ${px(w.end.y)}`).join('')
  const quoins = edges.flatMap((w) => [w.start, w.end]).map(({ x, y }) => `<rect x="${px(x) - 28}" y="${px(y) - 28}" width="56" height="56" rx="5" fill="#514e56" stroke="#0c0b0f" stroke-width="4"/>`).join('')
  return svg(cols, rows, `
  <clipPath id="floor">${rects}</clipPath>
  <mask id="rockOnly"><rect width="${W}" height="${H}" fill="#fff"/><g fill="#000">${rects}</g></mask>
  <rect width="${W}" height="${H}" fill="#121116"/>
  <rect width="${W}" height="${H}" filter="url(#rock)"/>
  <path d="${wallPath}" filter="url(#softer)" fill="none" stroke="#4a4452" stroke-width="110" opacity=".5" stroke-linecap="round"/>
  <g filter="url(#wobble)" fill="none">
    <path d="${wallPath}" stroke="#0c0b0f" stroke-width="64" stroke-linecap="square"/>
    <path d="${wallPath}" stroke="#48454c" stroke-width="54" stroke-dasharray="50 5"/>
    <path d="${wallPath}" stroke="#5a565e" stroke-width="54" stroke-dasharray="50 115" stroke-dashoffset="55"/>
    ${quoins}
  </g>
  <rect width="${W}" height="${H}" filter="url(#grain)" opacity=".4" mask="url(#rockOnly)"/>
  <g filter="url(#wobble)"><g fill="#2f2b27">${rects}</g>${slabs}
    <path d="${bright}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="2"/><path d="${dim}" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="2"/></g>
  <g clip-path="url(#floor)">
    <rect width="${W}" height="${H}" filter="url(#mottle)" fill="#000" opacity=".45"/>
    <rect width="${W}" height="${H}" filter="url(#grain)" opacity=".5"/>
    ${cracks}
    <g filter="url(#blur2)">${moss}</g>
    ${under}
    <path d="${wallPath}" filter="url(#soft)" fill="none" stroke="#000" stroke-width="40" opacity=".6" stroke-linecap="round"/>
    ${fallen}${webs}
  </g>
  ${over}
  <g filter="url(#wobble)" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${wallPath}" stroke="#08070a" stroke-width="15"/>
    <path d="${wallPath}" stroke="#77737c" stroke-width="5" opacity=".75"/>
  </g>
  ${doors}
  ${plates.map(([x, y]) => plate(x, y)).join('')}
  <g style="mix-blend-mode:screen" clip-path="url(#floor)">${lights.map(([x, y, radius]) => glow(x, y, radius)).join('')}</g>
  ${lights.filter((light) => light[3] !== false).map(([x, y]) => brazier(x, y)).join('')}
  <rect width="${W}" height="${H}" fill="url(#vignette)"/>
  ${title ? banner(title, cols) : ''}`)
}

// Open ground: grass, packed earth, sand or bare rock, with whatever stands on it.
const GROUNDS = {
  grass: { base: '#5b7a3a', noise: '0.16 0 0 0 0.20  0.30 0 0 0 0.30  0.10 0 0 0 0.10  0 0 0 0 1', tuft: [88, 122, 40, 26] },
  earth: { base: '#8a7355', noise: '0.26 0 0 0 0.40  0.22 0 0 0 0.32  0.16 0 0 0 0.20  0 0 0 0 1', tuft: [28, 40, 22, 40] },
  sand: { base: '#cdb27c', noise: '0.22 0 0 0 0.68  0.20 0 0 0 0.58  0.14 0 0 0 0.38  0 0 0 0 1', tuft: [34, 44, 30, 62] },
  crag: { base: '#77716a', noise: '0.26 0 0 0 0.34  0.25 0 0 0 0.32  0.26 0 0 0 0.30  0 0 0 0 1', tuft: [30, 40, 6, 44] },
}
// The small things that lie about on each kind of ground.
function litter(ground, W, H, r) {
  const per = (k) => Math.round(((W * H) / (CELL * CELL)) * k), spot = () => [r() * W, r() * H]
  let soft = '', s = ''
  const pebble = (x, y, size, hue = 32) => `<ellipse cx="${f(x + 1.5)}" cy="${f(y + 2)}" rx="${f(size)}" ry="${f(size * 0.75)}" fill="#000" opacity=".3"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(size)}" ry="${f(size * 0.75)}" fill="hsl(${hue} 8% ${f(46 + r() * 22)}%)" stroke="#221d18" stroke-width="1"/>`
  if (ground === 'grass') {
    for (let i = 0; i < per(0.07); i++) { const [x, y] = spot(); soft += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(50 + r() * 90)}" ry="${f(36 + r() * 60)}" fill="${r() < 0.5 ? '#b4d064' : '#14300e'}" opacity="${f(0.1 + r() * 0.12)}"/>` }
    for (let i = 0; i < per(4.5); i++) { const [x, y] = spot(); s += `<path d="M${f(x)} ${f(y)} l${f((r() - 0.5) * 6)} ${f(-4 - r() * 7)}" stroke="hsl(${f(80 + r() * 36)} ${f(42 + r() * 16)}% ${f(30 + r() * 20)}%)" stroke-width="${f(1.3 + r() * 1.2)}" stroke-linecap="round" opacity=".75"/>` }
    for (let i = 0; i < per(0.42); i++) {
      const [x, y] = spot(), tone = `hsl(${f(104 + r() * 16)} 40% ${f(15 + r() * 8)}%)`
      for (let k = -2; k <= 2; k++) s += `<path d="M${f(x + k * 1.5)} ${f(y)} l${f(k * 2.6 + (r() - 0.5) * 2)} ${f(-7 - r() * 7)}" stroke="${tone}" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>`
    }
    for (let i = 0; i < per(0.07); i++) { const [x, y] = spot(); s += flowerPatch(x, y, 14 + r() * 16, r) }
    for (let i = 0; i < per(0.07); i++) { const [x, y] = spot(); s += pebble(x, y, 2.5 + r() * 3.5) }
  } else if (ground === 'earth') {
    for (let i = 0; i < per(0.07); i++) { const [x, y] = spot(); soft += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(50 + r() * 100)}" ry="${f(36 + r() * 60)}" fill="${r() < 0.5 ? '#c4aa80' : '#3a2c1c'}" opacity="${f(0.1 + r() * 0.12)}"/>` }
    for (let i = 0; i < per(0.5); i++) { const [x, y] = spot(); s += pebble(x, y, 1.6 + r() * 3.2) }
    for (let i = 0; i < per(1.1); i++) { const [x, y] = spot(), a = r() * TAU, len = 5 + r() * 9; s += `<path d="M${f(x)} ${f(y)} l${f(Math.cos(a) * len)} ${f(Math.sin(a) * len)}" stroke="hsl(${f(44 + r() * 8)} ${f(50 + r() * 20)}% ${f(56 + r() * 16)}%)" stroke-width="1.3" stroke-linecap="round" opacity=".6"/>` }
    for (let i = 0; i < per(0.2); i++) { const [x, y] = spot(), turn = r() * 360; s += `<path d="M-8 0 q8 -4 16 0" transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})" fill="none" stroke="#4a3a26" stroke-width="2" stroke-linecap="round" opacity=".35"/>` }
  } else if (ground === 'sand') {
    for (let i = 0; i < per(0.05); i++) { const [x, y] = spot(); soft += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(60 + r() * 110)}" ry="${f(40 + r() * 60)}" fill="${r() < 0.5 ? '#ecd9a6' : '#6b5632'}" opacity="${f(0.1 + r() * 0.1)}"/>` }
    for (let i = 0; i < per(0.9); i++) { const [x, y] = spot(), turn = (r() - 0.5) * 50; s += `<path d="M-10 0 q5 -4 10 0 t10 0" transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})" fill="none" stroke="#8f7646" stroke-width="1.6" stroke-linecap="round" opacity=".32"/>` }
    for (let i = 0; i < per(0.12); i++) { const [x, y] = spot(); s += pebble(x, y, 1.6 + r() * 2.6, 36) }
  } else if (ground === 'crag') {
    for (let i = 0; i < per(0.07); i++) { const [x, y] = spot(); soft += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(50 + r() * 100)}" ry="${f(36 + r() * 60)}" fill="${r() < 0.5 ? '#c9c4bb' : '#2a2724'}" opacity="${f(0.1 + r() * 0.12)}"/>` }
    for (let i = 0; i < per(0.2); i++) {
      let [x, y] = spot(), d = `M${f(x)} ${f(y)}`
      const heading = r() * TAU
      for (let k = 0; k < 4 + r() * 6; k++) { x += Math.cos(heading + (r() - 0.5) * 1.3) * (14 + r() * 18); y += Math.sin(heading + (r() - 0.5) * 1.3) * (14 + r() * 18); d += ` L${f(x)} ${f(y)}` }
      s += `<path d="${d}" transform="translate(-1.5 -1.5)" fill="none" stroke="#d6d0c6" stroke-width="1.2" opacity=".3" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#2c2926" stroke-width="${f(1.4 + r() * 1.8)}" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`
    }
    for (let i = 0; i < per(0.9); i++) { const [x, y] = spot(); s += pebble(x, y, 1.5 + r() * 3.4, 30) }
    for (let i = 0; i < per(0.16); i++) {
      const [x, y] = spot(), tone = r() < 0.6 ? `hsl(${f(70 + r() * 30)} 34% 44%)` : 'hsl(32 60% 50%)'
      for (let k = 0; k < 5 + r() * 6; k++) s += dot(x + (r() - 0.5) * 26, y + (r() - 0.5) * 20, 1.6 + r() * 3.6, `fill="${tone}" opacity="${f(0.3 + r() * 0.3)}"`)
    }
  }
  return `<g filter="url(#softer)">${soft}</g>${s}`
}
export function fieldMap({ cols, rows, ground = 'grass', seed = 5, body = '', plates = [], title = '', vignette = true }) {
  const g = GROUNDS[ground], r = rng(seed)
  const W = cols * CELL, H = rows * CELL
  let tufts = ''
  for (let n = 0; n < cols * rows * 2.2; n++) {
    const x = r() * W, y = r() * H, len = 4 + r() * 7
    const [h0, h1, sat, light] = g.tuft
    tufts += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${((r() - 0.5) * 6).toFixed(1)} ${(-len).toFixed(1)}" stroke="hsl(${h0 + r() * (h1 - h0)} ${sat + r() * 14}% ${light + (r() - 0.5) * 16}%)" stroke-width="${(1.5 + r() * 1.5).toFixed(1)}" stroke-linecap="round" opacity=".7"/>`
  }
  return svg(cols, rows, `
  <filter id="ground" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.012 0.016" numOctaves="5" seed="${seed}"/>
    <feColorMatrix type="matrix" values="${g.noise}"/>
  </filter>
  <rect width="${W}" height="${H}" fill="${g.base}"/>
  <rect width="${W}" height="${H}" filter="url(#ground)" opacity=".85"/>
  <rect width="${W}" height="${H}" filter="url(#light)" opacity=".16"/>
  ${tufts}
  ${litter(ground, W, H, r)}
  <rect width="${W}" height="${H}" filter="url(#grain)" opacity=".3"/>
  ${body}
  ${plates.map(([x, y]) => plate(x, y)).join('')}
  ${vignette ? `<rect width="${W}" height="${H}" fill="url(#vignette)"/>` : ''}
  ${title ? banner(title, cols) : ''}`)
}

// Floorboards in a room with timbered walls: for the tavern. A window is
// [x, y, length, vertical]: a pane in the wall there, and the daylight it lets in.
export function boardsMap({ cols, rows, room, seed = 3, under = '', over = '', doors = '', windows = [], plates = [], lights = [], title = '' }) {
  const r = rng(seed)
  const W = cols * CELL, H = rows * CELL
  const [rx, ry, rw, rh] = room
  let planks = '', grain = '', nails = ''
  const plankH = CELL / 2
  for (let j = 0; j < (rh * CELL) / plankH; j++) {
    let x = px(rx) - r() * CELL * 2
    const y = px(ry) + j * plankH
    while (x < px(rx + rw)) {
      const len = CELL * (1.6 + r() * 2.2)
      planks += `<rect x="${x.toFixed(0)}" y="${y + 1}" width="${(len - 2).toFixed(0)}" height="${plankH - 2}" rx="2" fill="hsl(${f(25 + r() * 9)} ${f(38 + r() * 12)}% ${f(27 + r() * 11)}%)"/>`
      for (let k = 0; k < 2; k++) { const gy = y + 6 + r() * (plankH - 12), gx = x + 6 + r() * len * 0.3; grain += `M${f(gx)} ${f(gy)} q${f(len * 0.2)} ${f((r() - 0.5) * 5)} ${f(len * (0.3 + r() * 0.3))} 0` }
      if (r() < 0.22) grain += `M${f(x + len * (0.2 + r() * 0.6))} ${f(y + plankH / 2 - 3)} a5 3 0 1 0 0.1 0`
      nails += dot(x + 5, y + 8, 1.5) + dot(x + 5, y + plankH - 8, 1.5) + dot(x + len - 7, y + 8, 1.5) + dot(x + len - 7, y + plankH - 8, 1.5)
      x += len
    }
  }
  const wallD = `M${px(rx)} ${px(ry)} H${px(rx + rw)} V${px(ry + rh)} H${px(rx)} Z`
  let posts = '', panes = '', beams = ''
  const post = (x, y) => { posts += `<rect x="${px(x) - 13}" y="${px(y) - 13}" width="26" height="26" rx="3" fill="#3b2814" stroke="#0b0806" stroke-width="3"/><path d="M${px(x) - 9} ${px(y) + 9} V${px(y) - 9} H${px(x) + 9}" fill="none" stroke="#8a6a44" stroke-width="2" opacity=".6"/>` }
  for (let i = 0, n = Math.round(rw / 3.5); i <= n; i++) { post(rx + (rw * i) / n, ry); post(rx + (rw * i) / n, ry + rh) }
  for (let i = 1, n = Math.round(rh / 3.5); i < n; i++) { post(rx, ry + (rh * i) / n); post(rx + rw, ry + (rh * i) / n) }
  for (const [x, y, length, vertical] of windows) {
    const L = px(length)
    panes += `<g transform="translate(${px(x)} ${px(y)})${vertical ? ' rotate(90)' : ''}"><rect x="0" y="-9" width="${L}" height="18" rx="2" fill="#0b0806"/><rect x="3" y="-6" width="${L - 6}" height="12" fill="#a9cbd6" stroke="#3b2814" stroke-width="2"/><path d="M${f(L / 3)} -6 V6 M${f((L * 2) / 3)} -6 V6 M3 0 H${L - 3}" stroke="#3b2814" stroke-width="2"/><path d="M6 -4 H${f(L / 3 - 4)}" stroke="#fff" stroke-width="1.5" opacity=".7"/></g>`
    const reach = 3.4, [ax, ay, bx, by] = vertical ? [x, y, x, y + length] : [x, y, x + length, y]
    beams += `<polygon points="${px(ax)},${px(ay)} ${px(bx)},${px(by)} ${px(bx + reach)},${px(by + reach * 0.9)} ${px(ax + reach)},${px(ay + reach * 0.9)}" fill="url(#daylight)"/>`
  }
  return svg(cols, rows, `
  <clipPath id="room"><rect x="${px(rx)}" y="${px(ry)}" width="${px(rw)}" height="${px(rh)}"/></clipPath>
  <rect width="${W}" height="${H}" fill="#17130f"/>
  <rect width="${W}" height="${H}" filter="url(#rock)" opacity=".7"/>
  <path d="${wallD}" fill="none" stroke="#000" stroke-width="70" opacity=".5" filter="url(#softer)"/>
  <g clip-path="url(#room)">
    <rect x="${px(rx)}" y="${px(ry)}" width="${px(rw)}" height="${px(rh)}" fill="#2c1d10"/>
    ${planks}
    <path d="${grain}" fill="none" stroke="#1c1108" stroke-width="1.2" opacity=".4"/>
    <g fill="#140c06" opacity=".65">${nails}</g>
    <rect width="${W}" height="${H}" filter="url(#mottle)" fill="#000" opacity=".35"/>
    <rect width="${W}" height="${H}" filter="url(#grain)" opacity=".4"/>
    ${under}
    <path d="${wallD}" filter="url(#soft)" fill="none" stroke="#000" stroke-width="44" opacity=".55"/>
    <g style="mix-blend-mode:screen" filter="url(#soft)">${beams}</g>
  </g>
  ${over}
  <g filter="url(#ink)" fill="none" stroke-linejoin="round">
    <path d="${wallD}" stroke="#0b0806" stroke-width="30"/>
    <path d="${wallD}" stroke="#a8977a" stroke-width="19"/>
    <path d="${wallD}" stroke="#c9b997" stroke-width="5" stroke-dasharray="46 20 70 14" opacity=".55"/>
    <path d="${wallD}" stroke="#5e4a30" stroke-width="2" opacity=".6"/>
  </g>
  ${posts}${panes}${doors}
  ${plates.map(([x, y]) => plate(x, y)).join('')}
  <g style="mix-blend-mode:screen" clip-path="url(#room)">${lights.map(([x, y, radius]) => glow(x, y, radius)).join('')}</g>
  <rect width="${W}" height="${H}" fill="url(#vignette)"/>
  ${title ? banner(title, cols) : ''}`)
}

// Light over a map, for any style: how dark it is where none falls, where each lamp or
// fire reaches, and what stands in its way. A map given no `lighting` is drawn as it
// always was.
//
//   const camp = campOf(ground, { paths })
//   fieldMap({ cols, rows, body: scene(camp), lighting: { ambient: 'night', ...lightsOf(camp) } })
//
// A light is { x, y, radius, bright, color, strength, height }. It is at its full as far
// as `bright` and falls off from there to nothing at `radius`. height is how high it
// hangs, in cells, as `tall` is how high something stands: light goes over what is lower
// than it is, and leaves a shadow behind it. All but the colours is in cells.
import { bounds, inside } from './geometry.mjs'
import { groundOf, hull, centre } from './polygon.mjs'
import { idOf } from './random.mjs'
import { blend } from './color.mjs'

const TAU = Math.PI * 2, f = (n) => +n.toFixed(1), f2 = (n) => +n.toFixed(2)

// How it is where no lamp reaches: the colour of the dark, and how much of it there is
// from 0 to 1. Where the sun is out it has a colour of its own, and `light` and `low` say
// where it stands, as `reliefOf` and `shadowsOf` take them.
export const AMBIENT = {
  day: { color: '#000000', dark: 0, light: 225, low: 1.2 },
  dusk: { color: '#4b2a63', dark: 0.54, light: 190, low: 0.42, tone: -0.58, sun: '#ff8a3a' },
  night: { color: '#0c1840', dark: 0.86, light: 235, low: 0.8, tone: -0.3 },
  indoors: { color: '#2a1708', dark: 0.5 },
  dark: { color: '#020204', dark: 0.93 },
}
const ambientOf = (name) => { const air = typeof name === 'string' ? AMBIENT[name] : { color: '#000000', dark: 0, ...name }; if (!air) throw new Error(`there is no such light as ${name}: choose from ${Object.keys(AMBIENT).join(', ')}`); return air }

// How much of the light of day there is outside, from 0 to 1.
export const daylight = (ambient = 'day') => f2(Math.max(0, 1 - ambientOf(ambient).dark * 1.35))

// ---- What is lit, and what is in the way ----------------------------------------
// How high things stand, in cells of five feet. A thing may have a `tall` of its own.
const TALL = {
  wall: (t) => (t.low ? 0.5 : 2.4), column: (t) => (t.state === 'standing' ? 2.6 : 0.5), statue: 1.8, altar: 0.6, tent: (t) => (t.down ? 0.2 : t.tent === 'bell' ? 1.8 : 1.3), cart: 0.9, crate: 0.6, barrel: 0.65, chest: 0.45, sack: 0.35,
  palisade: 2, lookout: 3.4, rack: 1, stall: 1.5, fountain: 0.8, well: 0.7, boulder: (t) => t.r * 0.9, rock: (t) => (t.awash ? 0 : t.r * 0.9), stump: 0.3, log: 0.25, fallen: 0.45, tree: (t) => 2.4 + t.r * 1.6, bush: (t) => t.r * 1.4, cave: 1.8,
  mast: 9, post: 2.4, bulkhead: 2.4, door: 2.4, cannon: 0.6, capstan: 0.7, helm: 0.9, skiff: 0.5, stove: 0.8, table: 0.5, bunk: 0.4,
}
const tallOf = (t) => t.tall ?? (typeof TALL[t.kind] === 'function' ? TALL[t.kind](t) : TALL[t.kind]) ?? 0
// Things that burn: how far their light goes, how high it is, and its colour.
const BURNS = { fire: { radius: 6, height: 0.35, color: '#ff9a3c' }, brazier: { radius: 5, height: 0.8, color: '#ffa347' }, torch: { radius: 4.5, height: 1.4, color: '#ffb254' }, lantern: { radius: 4.5, height: 1.1, color: '#ffc46a' }, stove: { radius: 3, height: 0.9, color: '#ff9a3c' } }
const listOf = (layouts) => layouts.flat().flatMap((one) => one.things ?? [one])
// Terrain also uses a numeric light for the sun's direction or a stone's lightness.
const hasLight = (t) => t.light != null && typeof t.light === 'object'
// Light shines right through a crown and is spent by then, and a post is no thicker than it is.
const standing = (t) => (t.kind === 'tree' || t.kind === 'bush' ? { x: t.x, y: t.y, r: t.r, into: t.r * 2 } : t.kind === 'lookout' ? { x: t.x, y: t.y, r: 0.7 } : t.outline ? { outline: t.outline } : t.line ? { line: t.line, width: t.width ?? 0.3 } : { x: t.x, y: t.y, r: t.r ?? 0.3 })

// The lights of some layouts, and what stands in their way: { lights, stands }, to be put
// in a map's `lighting`. A fire, brazier, torch, lantern or stove that is lit is one, and so
// is anything with a `light` of its own, as { ...altar, light: { radius: 3 } }. What has
// `lit: false` is out.
export function lightsOf(...layouts) {
  const things = listOf(layouts)
  return {
    lights: things.filter((t) => t.lit !== false && (hasLight(t) || (BURNS[t.kind] && t.lit))).map((t) => ({ x: t.x, y: t.y, ...BURNS[t.kind], ...(t.reach ? { radius: t.reach } : {}), ...t.light })),
    stands: things.filter((t) => !(BURNS[t.kind] || hasLight(t)) && tallOf(t) > 0.15 && (t.x !== undefined || t.line || t.lines || t.outline)).flatMap((t) => (t.lines ?? [t.line]).map((line) => ({ ...standing({ ...t, line }), tall: tallOf(t) }))),
  }
}

// The shadows that the things of some layouts throw in the light of the sun, as a layout
// to draw with them. light and low are where it stands, as `reliefOf` has them and as
// AMBIENT has them for each time of day. tone is how dark they are.
export function shadowsOf(layouts, { light = 225, low = 1.2, tone = -0.34 } = {}) {
  if (!(low > 0)) throw new RangeError('low has to be more than 0')
  const a = (light * Math.PI) / 180, areas = lightsOf(...[layouts].flat()).stands.flatMap(({ tall, ...one }) => groundOf(one).map((ring) => { const u = (-Math.cos(a) * tall) / low, v = (-Math.sin(a) * tall) / low; return hull([...ring, ...ring.map(([x, y]) => [x + u, y + v])]) }))
  return { things: areas.length ? [{ kind: 'shading', areas, tone, light, cast: true, joined: true }] : [] }
}

// How far a ray from x, y goes before it meets each side of some points, nearest first. A
// corner is met twice, as it has two sides.
function hits(points, x, y, dx, dy, closed) {
  const out = []
  for (let i = closed ? 0 : 1; i < points.length; i++) {
    const [ax, ay] = points[(i + points.length - 1) % points.length], [bx, by] = points[i], ex = bx - ax, ey = by - ay, slant = dx * ey - dy * ex
    if (Math.abs(slant) < 1e-12) continue
    const t = ((ax - x) * ey - (ay - y) * ex) / slant, u = ((ax - x) * dy - (ay - y) * dx) / slant
    if (t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9) out.push(t)
  }
  return out.sort((a, b) => a - b)
}
// The ground that can be seen, or lit, from a place, as far as `reach`: an area. stands
// are what is in the way, each a wall { line } or anything that `groundOf` takes. The
// near side of a thing can be seen, `into` cells of it, and nothing past it. A thing may
// have an `into` of its own.
export function seenFrom([x, y], reach, stands = [], { into = 0.45 } = {}) {
  const near = (points) => { const [l, t, r, b] = bounds(points); return Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b)) < reach }, thin = [], solid = []
  for (const one of stands) if (one.line && !one.width && !one.r) { if (near(one.line)) thin.push(one.line) } else for (const ring of groundOf(one)) if (near(ring) && !inside(ring, x, y)) solid.push([ring, one.into ?? into])
  // A ray to every corner, one to either side of it, and enough of them for a round edge.
  const turns = Array.from({ length: 72 }, (_, i) => (i / 72) * TAU - Math.PI)
  for (const [u, v] of [...thin, ...solid.map(([ring]) => ring)].flat()) if (Math.hypot(u - x, v - y) < reach) { const a = Math.atan2(v - y, u - x); turns.push(a - 1e-4, a, a + 1e-4) }
  return turns.sort((a, b) => a - b).map((a) => {
    const dx = Math.cos(a), dy = Math.sin(a)
    let far = reach
    for (const line of thin) { const [t] = hits(line, x, y, dx, dy, false); if (t < far) far = t }
    for (const [ring, deep] of solid) { const met = hits(ring, x, y, dx, dy, true), enters = met[0], leaves = met.find((t) => t > enters + 1e-6) ?? enters; if (enters < far) far = Math.min(far, enters + deep, Math.max(leaves, enters + 0.02)) }
    return [x + dx * far, y + dy * far]
  })
}

// ---- Drawing --------------------------------------------------------------------
// How bright a light is at some parts of the way to its radius, with `full` the part at
// which it begins to fall off.
const falloff = (full) => [[0, 1], [full * 0.6, 0.97], [full, 0.84], [full + (1 - full) * 0.35, 0.5], [full + (1 - full) * 0.7, 0.16], [1, 0]]
// What lies over a map that is lit: darkness with holes in it where light falls, shadows
// behind what is lower than a light, and the colour of the light itself. This is what the
// whole maps of each style put on for their `lighting`.
//
//   width, height, cell   the size of the map and of a cell of it, in pixels
//   stands                what is in the way besides what lighting gives, as walls
//   wash                  a colour for the dark in place of that of the ambient light
//   glow                  how strong the colour of a light is, 0 for a style that has none
export function lightOver({ ambient = 'day', lights = [], stands: own = [] } = {}, { width, height, cell, stands = [], wash, glow = 1 }) {
  const air = ambientOf(ambient), dark = Math.max(0, Math.min(1, air.dark)), color = wash ?? air.color, all = [...own, ...stands], id = idOf('lit', JSON.stringify([ambient, lights, all.length, width, height])), p = (n) => f(n * cell), sheet = `width="${width}" height="${height}"`
  const trace = (area) => `M${area.map(([x, y]) => `${p(x)} ${p(y)}`).join('L')}Z`
  let defs = '', holes = '', shades = '', warm = ''
  for (const [i, { x, y, radius = 4, bright = radius * 0.4, color: hue = '#ffb254', strength = 1, height: up = 1.2 }] of lights.entries()) {
    if (!(radius > 0)) throw new RangeError(`a light at ${x}, ${y} has to have a radius of more than 0`)
    const lit = trace(seenFrom([x, y], radius, all.filter(({ tall = Infinity }) => tall >= up))), stops = falloff(Math.min(0.95, bright / radius)), ramp = (kind, shade, k) => { defs += `<radialGradient id="${id}-${kind}${i}" gradientUnits="userSpaceOnUse" cx="${p(x)}" cy="${p(y)}" r="${p(radius)}">${stops.map(([at, n]) => `<stop offset="${f2(at)}" stop-color="${shade}" stop-opacity="${f2(Math.min(1, n * k * strength))}"/>`).join('')}</radialGradient>`; return `url(#${id}-${kind}${i})` }
    if (dark > 0) holes += `<path d="${lit}" fill="${ramp('hole', '#000', 1)}"/>`
    // What is lower than the light is lit all over, and its shadow is as long as it has to be.
    const low = all.filter(({ tall = Infinity }) => tall < up).flatMap(({ tall, ...one }) => groundOf(one).filter((ring) => !inside(ring, x, y)).map((ring) => { const [u, v] = centre(ring), k = 1 + tall / (up - tall); return Math.hypot(u - x, v - y) < radius ? trace(hull([...ring, ...ring.map(([a, b]) => [x + (a - x) * k, y + (b - y) * k])])) + trace(ring) : '' })).filter(Boolean)
    if (low.length && dark > 0) { const fill = ramp('shade', color, dark * 0.7); shades += low.map((d) => `<path d="${d}" fill="${fill}" fill-rule="evenodd"/>`).join('') }
    if (glow > 0) warm += `<path d="${lit}" fill="${ramp('glow', hue, (0.3 + dark * 0.55) * glow)}"/>`
  }
  const soft = `<filter id="${id}-soft" filterUnits="userSpaceOnUse" x="0" y="0" ${sheet} color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${f(cell * 0.07)}"/></filter>`
  if (dark > 0) defs += `<mask id="${id}-dark" maskUnits="userSpaceOnUse" x="0" y="0" ${sheet}><rect ${sheet} fill="#fff"/><g filter="url(#${id}-soft)">${holes}</g></mask>`
  const a = ((air.light ?? 0) * Math.PI) / 180, far = Math.hypot(width, height) / 2, end = (k) => [width / 2 + Math.cos(a) * far * k, height / 2 + Math.sin(a) * far * k].map(f), [from, to] = [end(1), end(-1)], sunny = air.sun && glow > 0
  if (sunny) defs += `<linearGradient id="${id}-sun" gradientUnits="userSpaceOnUse" x1="${from[0]}" y1="${from[1]}" x2="${to[0]}" y2="${to[1]}"><stop offset="0" stop-color="${air.sun}" stop-opacity=".95"/><stop offset=".8" stop-color="${air.sun}" stop-opacity="0"/></linearGradient>`
  return `<g><defs>${soft}${defs}</defs>${dark > 0 ? `<rect ${sheet} fill="${blend('#ffffff', color, dark)}" style="mix-blend-mode:multiply" mask="url(#${id}-dark)"/>` : ''}${sunny ? `<rect ${sheet} fill="url(#${id}-sun)" style="mix-blend-mode:soft-light"/>` : ''}${shades ? `<g style="mix-blend-mode:multiply" filter="url(#${id}-soft)">${shades}</g>` : ''}${warm ? `<g style="mix-blend-mode:soft-light" filter="url(#${id}-soft)">${warm}</g>` : ''}</g>`
}

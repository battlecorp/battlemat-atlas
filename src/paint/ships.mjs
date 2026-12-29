// Ships and all that is aboard them, seen from above: hulls and decks, masts and sails,
// guns and gear, and what stands below. They are drawn from a layout of `shipOf`, or one by
// one. A thing with a front has it down the page at turn 0. Sizes are in cells, and r is a
// seeded generator.
import { px, f, TAU, at, cast, curve, dot, inPx, whole } from './drawing.mjs'
import { table as board, dish, mug, candle } from './props.mjs'
import { course, mix } from '../core/geometry.mjs'
import { laid } from '../core/polygon.mjs'
import { hullOf } from '../core/ship.mjs'
import { blend } from '../core/color.mjs'
import { idOf } from '../core/random.mjs'

const INK = '#1a120a', WOOD = '#8a5f36', DECK = '#b78d5b', CANVAS = '#e9dfc4', ROPE = '#cdb583', IRON = '#34343a'
const lit = (color, k) => (k > 0 ? blend(color, '#fff6dc', Math.min(0.9, k)) : blend(color, '#0f0904', Math.min(0.9, -k)))
const go = (points, closed) => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${closed ? 'Z' : ''}`, line = (points, closed) => go(inPx(points), closed)
const known = (name, all, what) => { if (!all.includes(name)) throw new Error(`there is no such ${what} as ${name}: choose from ${all.join(', ')}`) }
// The shadow of something so high up, as it has to be drawn before it is turned.
const shade = (d, turn, high = 1, attrs = '', opacity = 0.45) => { const [dx, dy] = cast(turn, 6 * high, 8 * high); return `<path d="${d}" transform="translate(${dx} ${dy})" opacity="${opacity}" filter="url(#${high > 1.6 ? 'soft' : 'blur2'})" ${attrs}/>` }

// ---- Hulls and decks -----------------------------------------------------------
// Planks over an area (in cells), that run the way `turn` says.
function planks(area, r, { turn = 0, wide = 0.23, color = DECK } = {}) {
  const c = area.reduce(([a, b], [x, y]) => [a + x / area.length, b + y / area.length], [0, 0]), flat = laid(area.map(([x, y]) => [x - c[0], y - c[1]]), 0, 0, -turn), us = flat.map(([u]) => u), vs = flat.map(([, v]) => v), [from, to, low, high] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)]
  const id = idOf('planks', `${line(area, true)}${turn}`), tones = ['', '', '', '', ''], run = (points) => line(laid(points, ...c, turn))
  let seams = '', butts = '', nails = ''
  for (let v = low - r() * wide; v < high; v += wide) {
    tones[Math.floor(r() * 5)] += run([[from, v + wide / 2], [to, v + wide / 2]]); seams += run([[from, v], [to, v]])
    for (let u = from + r() * 3.4; u < to; u += 2.6 + r() * 2) { butts += run([[u, v], [u, v + wide]]); for (const k of [-0.05, 0.05]) for (const j of [0.28, 0.72]) nails += `${run([[u + k, v + wide * j]])}h0` }
  }
  return `<clipPath id="${id}"><path d="${line(area, true)}"/></clipPath><g clip-path="url(#${id})" fill="none">${tones.map((d, i) => (d ? `<path d="${d}" stroke="${lit(color, (i - 2) * 0.055)}" stroke-width="${f(px(wide) + 0.8)}"/>` : '')).join('')}<path d="${seams}" stroke="#4a3018" stroke-width="1.7" opacity=".62"/><path d="${butts}" stroke="#4a3018" stroke-width="1.6" opacity=".6"/><path d="${nails}" stroke="#2e1d0e" stroke-width="2.4" stroke-linecap="round" opacity=".55"/></g>`
}
// A hull from above: her outline, and the floor inside it that is planked. level is below 0
// for a deck that is not open to the sky, and turn is the way her planks run.
export function hull(outline, floor, r, { turn = 0, level = 0, wood = WOOD, deck = level < 0 ? '#9a744a' : DECK } = {}) {
  const d = line(outline, true), inner = line(floor, true), id = idOf('hull', d + inner), ring = course([...outline, outline[0]])
  // Her timbers stand between the planks inside and those outside.
  const ribs = ring.every(level < 0 ? 0.8 : 1.15).slice(0, -1).map(([x, y, a]) => `M${px(x)} ${px(y)}L${px(x - Math.sin(a) * 0.3)} ${px(y + Math.cos(a) * 0.3)}`).join('')
  return `<g stroke-linejoin="round"><path d="${d}" transform="translate(11 15)" opacity=".5" filter="url(#soft)"/><path d="${d}" fill="${level < 0 ? lit(wood, -0.45) : wood}" stroke="${INK}" stroke-width="6"/>
    <clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})" fill="none"><path d="${ribs}" stroke="${level < 0 ? lit(wood, 0.12) : lit(wood, -0.5)}" stroke-width="${level < 0 ? 9 : 5}"/><path d="${d}" stroke="${lit(wood, level < 0 ? -0.1 : 0.36)}" stroke-width="11"/><path d="${d}" stroke="${INK}" stroke-width="5"/></g>
    <path d="${inner}" stroke="${INK}" stroke-width="5"/>${planks(floor, r, { turn, color: deck })}
    <clipPath id="${id}-deck"><path d="${inner}"/></clipPath><g clip-path="url(#${id}-deck)"><path d="${inner}" transform="translate(4 6)" fill="none" stroke="#000" stroke-width="${level < 0 ? 34 : 20}" opacity="${level < 0 ? 0.42 : 0.4}" filter="url(#soft)"/></g></g>`
}
// A deck raised over the rest of her, with rails along its edge where nobody goes down.
export function raisedDeck(area, r, { turn = 0, rails = [], wood = WOOD, deck = lit(DECK, 0.13) } = {}) {
  const d = line(area, true)
  return `<g stroke-linejoin="round"><path d="${d}" transform="translate(11 15)" opacity=".5" filter="url(#soft)"/><path d="${d}" stroke="${INK}" stroke-width="5"/>${planks(area, r, { turn, color: deck })}<path d="${d}" fill="none" stroke="${lit(wood, 0.3)}" stroke-width="3" opacity=".7"/>${rails.map((one) => rail(one)).join('')}</g>`
}
// A rail on posts along a line.
const rail = (points) => { const d = line(points), posts = course(points).every(0.32).map(([x, y]) => dot(px(x), px(y), 4.6, `fill="${lit(WOOD, 0.3)}" stroke="${INK}" stroke-width="1.8"`)).join(''); return `<g fill="none"><path d="${d}" transform="translate(5 7)" stroke="#000" stroke-width="7" opacity=".4" filter="url(#blur2)"/><path d="${d}" stroke="${INK}" stroke-width="9.5" stroke-linecap="square"/><path d="${d}" stroke="${WOOD}" stroke-width="5.5" stroke-linecap="square"/>${posts}</g>` }
// Where a deck has given way: what is under it, between broken ends of planks.
export function hole(area, r, { turn = 0 } = {}) {
  const a = (turn * Math.PI) / 180, rim = inPx(area).flatMap(([x, y], i, all) => { const [u, v] = all[(i + 1) % all.length]; return [0, 0.33, 0.67].map((t, k) => { const by = (k % 2 ? 1 : -1) * (3 + r() * 11); return [x + (u - x) * t + Math.cos(a) * by, y + (v - y) * t + Math.sin(a) * by] }) }), d = go(rim, true)
  let bits = ''
  for (let i = 0; i < 5; i++) { const [x, y] = rim[Math.floor(r() * rim.length)], b = a + (r() - 0.5) * 1.2, long = 7 + r() * 13; bits += `M${f(x + (r() - 0.5) * 26)} ${f(y + (r() - 0.5) * 22)}l${f(Math.cos(b) * long)} ${f(Math.sin(b) * long)}` }
  return `<g stroke-linejoin="miter"><path d="${d}" fill="#0d0805" stroke="${INK}" stroke-width="7"/><path d="${d}" fill="none" stroke="#dcb983" stroke-width="3"/><path d="${bits}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="${bits}" stroke="#caa26c" stroke-width="3" stroke-linecap="round"/></g>`
}

// ---- Ways up and down ------------------------------------------------------------
const HATCHES = ['open', 'grate', 'closed']
// A hatch w across and d deep: open, with a ladder down it, under a grating, or closed.
export function hatch(x, y, turn = 0, { state = 'closed', w = 1.2, d = 1.2 } = {}) {
  known(state, HATCHES, 'hatch')
  const W = px(w), D = px(d), frame = `M${f(-W / 2)} ${f(-D / 2)}h${W}v${D}h${-W}Z`
  let s = ''
  if (state === 'open') { s = `<path d="${frame}" fill="#0f0a06"/><path d="M${f(-W * 0.27)} ${f(-D * 0.44)}V${f(D * 0.4)}M${f(W * 0.27)} ${f(-D * 0.44)}V${f(D * 0.4)}" stroke="#7d5a34" stroke-width="5"/>`; for (let i = 0; i < 5; i++) s += `<path d="M${f(-W * 0.27)} ${f(-D * 0.36 + (i * D) / 5.6)}h${f(W * 0.54)}" stroke="${lit('#a57d4c', -i * 0.17)}" stroke-width="7"/>` } else if (state === 'grate') {
    s = `<path d="${frame}" fill="#120c07"/>`
    let bars = ''
    for (let i = 1, n = Math.round(W / 13); i < n; i++) bars += `M${f(-W / 2 + (i * W) / n)} ${f(-D / 2)}v${D}`
    for (let i = 1, n = Math.round(D / 13); i < n; i++) bars += `M${f(-W / 2)} ${f(-D / 2 + (i * D) / n)}h${W}`
    s += `<path d="${bars}" stroke="${INK}" stroke-width="7.4"/><path d="${bars}" stroke="#a8804f" stroke-width="4.6"/>`
  } else { let boards = ''; for (let i = 1, n = Math.round(W / 16); i < n; i++) boards += `M${f(-W / 2 + (i * W) / n)} ${f(-D / 2)}v${D}`; s = `<path d="${frame}" fill="#a47a48"/><path d="${boards}" stroke="#4a3018" stroke-width="2"/><path d="M${f(-W / 2)} ${f(-D * 0.28)}h${W}M${f(-W / 2)} ${f(D * 0.28)}h${W}" stroke="${INK}" stroke-width="10"/><path d="M${f(-W / 2)} ${f(-D * 0.28)}h${W}M${f(-W / 2)} ${f(D * 0.28)}h${W}" stroke="#8a6238" stroke-width="6"/>${dot(0, 0, 7, `fill="none" stroke="${INK}" stroke-width="5"`)}${dot(0, 0, 7, `fill="none" stroke="#8d8f94" stroke-width="2.4"`)}` }
  return at(x, y, turn, `${shade(frame, turn, 1, `stroke="#000" stroke-width="14"`)}${s}<path d="${frame}" fill="none" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/><path d="${frame}" fill="none" stroke="#9c7244" stroke-width="8" stroke-linejoin="round"/><path d="${frame}" fill="none" stroke="#c79c66" stroke-width="2" stroke-linejoin="round" transform="translate(-2 -2)" opacity=".7"/>`)
}
// A ladder that goes up from here, with its foot to the front and light down it.
export function ladder(x, y, turn = 0, { w = 0.9, d = 1.2 } = {}) {
  const W = px(w) * 0.36, D = px(d) / 2, rails = `M${f(-W)} ${f(-D)}L${f(-W * 0.86)} ${f(D)}M${f(W)} ${f(-D)}L${f(W * 0.86)} ${f(D)}`
  let rungs = ''
  for (let i = 0; i < 6; i++) { const v = -D + ((i + 0.6) / 6.2) * D * 2, k = W * (1 - 0.14 * ((v + D) / (2 * D))); rungs += `M${f(-k)} ${f(v)}H${f(k)}` }
  return at(x, y, turn, `<rect x="${f(-W * 1.7)}" y="${f(-D * 1.15)}" width="${f(W * 3.4)}" height="${f(D * 2.3)}" rx="10" fill="#fff2cc" opacity=".3" filter="url(#soft)"/>${shade(rails + rungs, turn, 1.3, 'fill="none" stroke="#000" stroke-width="7"')}<path d="${rungs}" stroke="${INK}" stroke-width="10"/><path d="${rungs}" stroke="#b98e59" stroke-width="6"/><path d="${rails}" stroke="${INK}" stroke-width="10.5" stroke-linecap="round"/><path d="${rails}" stroke="#94693c" stroke-width="6" stroke-linecap="round"/>`)
}
// A flight of a few steps, w across and d deep, with its foot to the front.
export function steps(x, y, turn = 0, { w = 0.9, d = 1, n = 4 } = {}) {
  const W = px(w), D = px(d), each = D / n, d0 = `M${f(-W / 2)} ${f(-D / 2)}h${W}v${D}h${-W}Z`
  let treads = ''
  for (let i = 0; i < n; i++) treads += `<rect x="${f(-W / 2)}" y="${f(-D / 2 + i * each)}" width="${W}" height="${f(each)}" fill="${lit(DECK, 0.2 - i * 0.13)}" stroke="${INK}" stroke-width="2"/><path d="M${f(-W / 2 + 4)} ${f(-D / 2 + (i + 1) * each - 3)}h${f(W - 8)}" stroke="#000" stroke-width="4" opacity=".28"/>`
  return at(x, y, turn, `${shade(d0, turn, 1.2)}${treads}<path d="M${f(-W / 2)} ${f(-D / 2)}v${D}M${f(W / 2)} ${f(-D / 2)}v${D}" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/><path d="M${f(-W / 2)} ${f(-D / 2)}v${D}M${f(W / 2)} ${f(-D / 2)}v${D}" stroke="${lit(WOOD, 0.2)}" stroke-width="4.8" stroke-linecap="round"/>`)
}

// ---- Masts, sails and rigging ------------------------------------------------------
const MASTS = ['standing', 'broken', 'below']
// A mast through a deck: standing, broken off, or as it is below, where it only passes.
export function mast(x, y, radius = 0.24, r, { state = 'standing' } = {}) {
  known(state, MASTS, 'mast')
  const R = px(radius), foot = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return `M${f(Math.cos(a) * R * 1.02)} ${f(Math.sin(a) * R * 1.02)}L${f(Math.cos(a) * R * 1.3)} ${f(Math.sin(a) * R * 1.3)}` }).join('')
  if (state === 'broken') {
    const rim = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * TAU, k = i % 2 ? 0.62 + r() * 0.2 : 1.02 + r() * 0.22; return [Math.cos(a) * R * k, Math.sin(a) * R * k] })
    return at(x, y, 0, `<circle r="${f(R * 1.32)}" fill="#5b3c20" stroke="${INK}" stroke-width="3"/><path d="${foot}" stroke="${INK}" stroke-width="1.6"/><path d="${go(rim, true)}" fill="#e3c391" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="${rim.filter((_, i) => i % 2).map(([a, b]) => `M${f(a * 0.2)} ${f(b * 0.2)}L${f(a)} ${f(b)}`).join('')}" stroke="#8a6236" stroke-width="2"/>`)
  }
  return at(x, y, 0, `${state === 'below' ? `<circle cx="5" cy="7" r="${f(R * 1.3)}" opacity=".5" filter="url(#blur2)"/>` : `<path d="M${f(-R * 0.7)} ${f(R * 0.7)}L${f(R * 0.7)} ${f(-R * 0.7)}l34 45l${f(-R * 1.4)} ${f(R * 1.4)}Z" opacity=".36" filter="url(#soft)"/>`}<circle r="${f(R * 1.32)}" fill="#6b4726" stroke="${INK}" stroke-width="3"/><path d="${foot}" stroke="${INK}" stroke-width="1.6"/><circle r="${f(R)}" fill="#a67a48" stroke="${INK}" stroke-width="3.2"/><circle r="${f(R * 0.74)}" fill="none" stroke="${IRON}" stroke-width="3.4"/><circle cx="${f(-R * 0.1)}" cy="${f(-R * 0.12)}" r="${f(R * 0.5)}" fill="#c59a62"/><path d="M${f(-R * 0.66)} ${f(-R * 0.3)}A${f(R * 0.74)} ${f(R * 0.74)} 0 0 1 ${f(-R * 0.06)} ${f(-R * 0.72)}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2.4" stroke-linecap="round"/>`)
}
// The outline of a pole from one place (in pixels) to another, thinner at its ends.
const pole = ([ax, ay], [bx, by], wide, [near, far] = [0.5, 0.5]) => { const long = Math.hypot(bx - ax, by - ay) || 1, u = -(by - ay) / long, v = (bx - ax) / long, side = (t, k) => { const w = (wide / 2) * (t < 0.5 ? near + (1 - near) * Math.sin(t * Math.PI) : far + (1 - far) * Math.sin(t * Math.PI)); return [ax + (bx - ax) * t + u * k * w, ay + (by - ay) * t + v * k * w] }, ts = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1]; return go([...ts.map((t) => side(t, 1)), ...[...ts].reverse().map((t) => side(t, -1))], true) }
const timber = (d, a, b) => `<path d="${d}" fill="#9a6e40" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M${f(a[0] - 1.6)} ${f(a[1] - 1.8)}L${f(b[0] - 1.6)} ${f(b[1] - 1.8)}" stroke="#d1a871" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`
// A spar from its butt to its tip: a bowsprit, or with broken a mast that has come down.
export function spar(points, width = 0.26, r, { broken = false } = {}) {
  const [a, b] = inPx([points[0], points.at(-1)]), d = pole(a, b, px(width), broken ? [1, 0.55] : [0.95, 0.42]), long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], W = px(width) / 2
  let bands = '', torn = ''
  for (let s = 34; s < long - 20; s += 78) { const w = W * 0.95, [x, y] = [a[0] + u[0] * s, a[1] + u[1] * s]; bands += `M${f(x - u[1] * w)} ${f(y + u[0] * w)}L${f(x + u[1] * w)} ${f(y - u[0] * w)}` }
  if (broken) { const rim = Array.from({ length: 9 }, (_, i) => { const v = (i / 8) * 2 - 1, out = i % 2 ? 4 + r() * 7 : 14 + r() * 20; return [a[0] - u[0] * out - u[1] * v * W, a[1] - u[1] * out + u[0] * v * W] }); torn = `<path d="${go([[a[0] - u[1] * -W, a[1] + u[0] * -W], ...rim, [a[0] - u[1] * W, a[1] + u[0] * W]], true)}" fill="#e3c391" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>` }
  return `<g><path d="${d}" transform="translate(${broken ? '8 11' : '11 15'})" opacity=".42" filter="url(#soft)"/>${torn}${timber(d, mix(a, b, 0.04), mix(a, b, 0.94))}<path d="${bands}" stroke="${IRON}" stroke-width="4.4"/></g>`
}
const SAILS = ['none', 'furled', 'set']
// A yard from one end to the other, with a sail on it that is furled or set. A sail that is
// set fills to the right of the line, or with belly less than 0 to the left, by so many
// cells. torn is how much of it is gone, from 0 to 1.
export function yard(points, r, { width = 0.2, sail = 'none', belly = 1, torn = 0, canvas = CANVAS } = {}) {
  known(sail, SAILS, 'sail')
  const [a, b] = inPx([points[0], points.at(-1)]), long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = [-u[1], u[0]], on = (t, out) => [a[0] + u[0] * long * t + n[0] * out, a[1] + u[1] * long * t + n[1] * out], d = pole(a, b, px(width)), wood = timber(d, mix(a, b, 0.05), mix(a, b, 0.95))
  if (sail === 'none') return `<g><path d="${d}" transform="translate(16 22)" opacity=".36" filter="url(#soft)"/>${wood}</g>`
  if (sail === 'furled') {
    const steps = Math.max(8, Math.round(long / 13)), W = px(0.2), roll = (k) => Array.from({ length: steps + 1 }, (_, i) => { const t = 0.05 + (i / steps) * 0.9; return on(t, k * W * Math.sin(Math.PI * Math.max(0.03, Math.min(0.97, t))) ** 0.45 * (0.72 + r() * 0.36)) }), rim = [...roll(1), ...roll(-0.75).reverse()], shape = curve(rim, true)
    let ties = '', folds = ''
    for (let s = 24; s < long - 18; s += 33) ties += `M${on(s / long, W * 0.95).map(f).join(' ')}L${on(s / long, -W * 0.8).map(f).join(' ')}`
    for (let i = 0; i < long / 26; i++) { const t = 0.08 + r() * 0.74, v = (r() - 0.45) * W; folds += `M${on(t, v).map(f).join(' ')}Q${on(t + 7 / long, v + (r() - 0.5) * 8).map(f).join(' ')} ${on(t + (14 + r() * 14) / long, v + (r() - 0.5) * 6).map(f).join(' ')}` }
    return `<g><path d="${shape}" transform="translate(16 22)" opacity=".38" filter="url(#soft)"/>${wood}<path d="${shape}" fill="${lit(canvas, -0.06 - torn * 0.14)}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="${folds}" fill="none" stroke="#6f6246" stroke-width="2" stroke-linecap="round" opacity=".7"/><path d="${ties}" stroke="${INK}" stroke-width="5"/><path d="${ties}" stroke="${ROPE}" stroke-width="2.6"/></g>`
  }
  // It fills out from the yard, and the foot of it is furthest from there.
  const steps = 22, full = (t) => px(belly) * Math.sin(Math.PI * t) ** 0.62, foot = Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps, gone = r() < torn * 0.8 ? 0.25 + r() * 0.6 : 0; return on(0.02 + t * 0.96, full(t) * (1 - gone)) }), edge = torn > 0.12 ? go(foot) : curve(foot), rim = `${edge}L${on(0.98, 0).map(f).join(' ')}L${on(0.02, 0).map(f).join(' ')}Z`, id = idOf('sail', rim)
  let seams = '', points2 = '', rents = ''
  for (let i = 1; i < long / 34; i++) { const t = (i * 34) / long; seams += `M${on(t, 0).map(f).join(' ')}Q${on(t + (0.5 - t) * 0.05, full(t) * 0.6).map(f).join(' ')} ${on(t + (0.5 - t) * 0.02, full(t)).map(f).join(' ')}`; for (const k of [0.34, 0.62]) points2 += `M${on(t, full(t) * k).map(f).join(' ')}l3 5` }
  for (let i = 0; i < Math.round(torn * 6); i++) { const [x, y] = on(0.15 + r() * 0.7, full(0.4) * (0.2 + r() * 0.4)), s = 5 + r() * 13; rents += `M${f(x - s)} ${f(y)}L${f(x - s * 0.2)} ${f(y - s * 0.6)}L${f(x + s)} ${f(y - s * 0.1)}L${f(x + s * 0.2)} ${f(y + s * 0.7)}Z` }
  return `<g><path d="${rim}" transform="translate(22 30)" opacity=".34" filter="url(#soft)"/><clipPath id="${id}"><path d="${rim}"/></clipPath><path d="${rim}" fill="${canvas}" opacity=".96"/><g clip-path="url(#${id})" fill="none"><path d="${edge}" stroke="#7c6d4b" stroke-width="44" opacity=".5" filter="url(#soft)"/><path d="${go([on(0, px(belly) * 0.3), on(1, px(belly) * 0.3)])}" stroke="#fffdf0" stroke-width="26" opacity=".6" filter="url(#soft)"/><path d="${seams}" stroke="#8d7f5c" stroke-width="1.6" opacity=".7"/><path d="${points2}" stroke="#6b5c3c" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>${rents ? `<path d="${rents}" fill="#2a2014" opacity=".72" stroke="${INK}" stroke-width="1.5"/>` : ''}<path d="${rim}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${wood}</g>`
}
// Her standing rigging: stays, each a line, and ladders of rope from two places at her side
// to one at the mast, as [near, far, top].
export function rigging(lines = [], ladders = []) {
  const stays = lines.map((one) => line(one)).join('')
  let ropes = '', rungs = ''
  for (const [near, far, top] of ladders) {
    for (let i = 0; i <= 3; i++) ropes += line([mix(near, far, i / 3), top])
    for (const t of [0.07, 0.16, 0.26, 0.37, 0.5, 0.65, 0.82]) rungs += line([mix(near, top, t), mix(far, top, t)])
  }
  return `<g fill="none" stroke-linecap="round"><g transform="translate(9 13)" opacity=".2" filter="url(#blur2)">${whole}<path d="${stays}${ropes}" stroke="#000" stroke-width="3"/></g><path d="${stays}${ropes}" stroke="${INK}" stroke-width="3.8"/><path d="${stays}${ropes}" stroke="#b59c6c" stroke-width="1.6"/><path d="${rungs}" stroke="${INK}" stroke-width="2.2" opacity=".85"/></g>`
}

// ---- Guns and gear -------------------------------------------------------------------
// A gun on its carriage, with the muzzle to the front, and the ropes that hold it. It is
// two cells long, or as many times that as size says.
export function cannon(x, y, turn = 0, { size = 1, metal = '#3b3d42', wood = '#8b3a26' } = {}) {
  const cheeks = 'M-17 -34L-13 22L13 22L17 -34Z', barrel = 'M-9.5 -40Q-11 -30 -10 -14L-7.2 70L7.2 70L10 -14Q11 -30 9.5 -40Z', wheels = [[-21, -26], [21, -26], [-19, 12], [19, 12]].map(([u, v]) => `<rect x="${u - 4.5}" y="${v - 8}" width="9" height="16" rx="3" fill="#5a3c20" stroke="${INK}" stroke-width="2.4"/>`).join('')
  const ropes = 'M-17 -24Q-40 -2 -25 42M17 -24Q40 -2 25 42'
  return at(x, y, turn, `<g stroke-linejoin="round"${size === 1 ? '' : ` transform="scale(${size.toFixed(2)})"`}>${shade(cheeks + barrel, turn, 1.2, 'stroke="#000" stroke-width="6"')}<path d="${ropes}" fill="none" stroke="${INK}" stroke-width="4.8"/><path d="${ropes}" fill="none" stroke="${ROPE}" stroke-width="2.4"/>${wheels}<path d="${cheeks}" fill="${wood}" stroke="${INK}" stroke-width="3"/><path d="M-15 -20H15M-13.6 6H13.6" stroke="${INK}" stroke-width="5" opacity=".5"/><circle cy="-45" r="5" fill="${metal}" stroke="${INK}" stroke-width="2.4"/><path d="${barrel}" fill="${metal}" stroke="${INK}" stroke-width="3"/><path d="M-10.6 -28H10.6M-10 -12H10M-8.6 22H8.6" stroke="#1b1c1f" stroke-width="4"/><rect x="-10.2" y="62" width="20.4" height="11" rx="2.5" fill="${lit(metal, 0.1)}" stroke="${INK}" stroke-width="2.4"/><ellipse cy="72.5" rx="6" ry="2.4" fill="#050505"/><path d="M-4.4 -36L-3.4 58" stroke="#fff" stroke-opacity=".34" stroke-width="3.4" stroke-linecap="round"/></g>`)
}
// A wheel on its stand, for whoever steers to stand behind.
export function helm(x, y, turn = 0) {
  const R = 25, spokes = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU + TAU / 16; return `M0 0L${f(Math.cos(a) * R * 1.42)} ${f(Math.sin(a) * R * 1.42)}` }).join('')
  return at(x, y, turn, `<rect x="-13" y="-24" width="26" height="44" rx="4" fill="#6b4726" stroke="${INK}" stroke-width="3"/>${shade(`M${R} 0A${R} ${R} 0 1 0 ${-R} 0A${R} ${R} 0 1 0 ${R} 0Z`, turn, 1.5, 'fill="none" stroke="#000" stroke-width="10"')}<path d="${spokes}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="${spokes}" stroke="#b98e59" stroke-width="4.4" stroke-linecap="round"/><circle r="${R}" fill="none" stroke="${INK}" stroke-width="11.5"/><circle r="${R}" fill="none" stroke="#a97a45" stroke-width="7"/><circle r="${R}" fill="none" stroke="#dcb77f" stroke-width="1.6"/><circle r="7" fill="#c9a03a" stroke="${INK}" stroke-width="2.6"/>`)
}
// A capstan with its bars in, to raise an anchor with.
export function capstan(x, y, radius = 0.5) {
  const R = px(radius), bars = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU + 0.26; return `M${f(Math.cos(a) * R * 0.3)} ${f(Math.sin(a) * R * 0.3)}L${f(Math.cos(a) * R * 1.24)} ${f(Math.sin(a) * R * 1.24)}` }).join('')
  return at(x, y, 0, `${shade(bars, 0, 1.4, 'stroke="#000" stroke-width="9"')}<circle cx="7" cy="10" r="${f(R * 0.6)}" opacity=".45" filter="url(#blur2)"/><circle r="${f(R * 0.66)}" fill="#5b3c20" stroke="${INK}" stroke-width="3"/><path d="${bars}" stroke="${INK}" stroke-width="9.5" stroke-linecap="round"/><path d="${bars}" stroke="#b98e59" stroke-width="5.6" stroke-linecap="round"/><circle r="${f(R * 0.5)}" fill="#8a5f36" stroke="${INK}" stroke-width="3"/><circle r="${f(R * 0.33)}" fill="none" stroke="${IRON}" stroke-width="3.4"/><circle cx="-1.5" cy="-2" r="${f(R * 0.2)}" fill="#b98e59"/>`)
}
// An anchor, with its ring up the page and its arms to the front.
export function anchor(x, y, turn = 0, size = 0.6) {
  const S = px(size), arms = `M${f(-S * 0.62)} ${f(S * 0.32)}Q${f(-S * 0.42)} ${f(S * 0.86)} 0 ${f(S * 0.9)}Q${f(S * 0.42)} ${f(S * 0.86)} ${f(S * 0.62)} ${f(S * 0.32)}`, shank = `M0 ${f(-S * 0.72)}V${f(S * 0.9)}`, fluke = (k) => `M${f(k * S * 0.62)} ${f(S * 0.12)}L${f(k * S * 0.82)} ${f(S * 0.5)}L${f(k * S * 0.44)} ${f(S * 0.44)}Z`, stock = `M${f(-S * 0.46)} ${f(-S * 0.56)}H${f(S * 0.46)}`
  return at(x, y, turn, `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${shade(arms + shank + stock, turn, 1.2, 'fill="none" stroke="#000" stroke-width="10"')}<path d="${arms}${shank}" stroke="${INK}" stroke-width="12"/><path d="${arms}${shank}" stroke="#565a61" stroke-width="7"/><path d="${fluke(-1)}${fluke(1)}" fill="#565a61" stroke="${INK}" stroke-width="3"/><path d="M-1.6 ${f(-S * 0.6)}V${f(S * 0.8)}" stroke="#aeb3bb" stroke-width="1.8" opacity=".8"/><path d="${stock}" stroke="${INK}" stroke-width="12"/><path d="${stock}" stroke="#8a5f36" stroke-width="7.5"/><circle cy="${f(-S * 0.86)}" r="${f(S * 0.15)}" stroke="${INK}" stroke-width="7"/><circle cy="${f(-S * 0.86)}" r="${f(S * 0.15)}" stroke="#8d9198" stroke-width="3.4"/></g>`)
}
// Rope in a coil.
export function coil(x, y, radius = 0.26, r) {
  const R = px(radius), rings = [1, 0.76, 0.52].map((k) => `M${f(R * k)} 0A${f(R * k)} ${f(R * k)} 0 1 1 ${f(-R * k)} 0A${f(R * k)} ${f(R * k)} 0 1 1 ${f(R * k)} 0`).join(''), tail = `M${f(R * 0.9)} ${f(R * 0.4)}q${f(R * 0.7)} ${f(R * 0.2)} ${f(R * (0.3 + r() * 0.4))} ${f(R * (0.3 + r() * 0.5))}`
  return at(x, y, Math.floor(r() * 360), `<circle r="${f(R * 1.1)}" cx="3" cy="4" opacity=".4" filter="url(#blur2)"/><path d="${tail}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="${tail}" fill="none" stroke="${ROPE}" stroke-width="3.4" stroke-linecap="round"/><g fill="none"><path d="${rings}" stroke="${INK}" stroke-width="6.4"/><path d="${rings}" stroke="${ROPE}" stroke-width="3.8"/><path d="${rings}" stroke="#7d6a42" stroke-width="3.8" stroke-dasharray="1.6 4"/></g>`)
}
// A ship's boat with her bow to the front. oars are laid in her, or out over the water.
export function skiff(x, y, turn = 0, { length = 3, beam = length * 0.33, oars = 'in', color = '#8f6236' } = {}) {
  if (oars) known(oars, ['in', 'out'], 'way to have oars')
  const lines = { stern: 0.55, fullest: 0.48, entry: 1.9, points: 10 }, up = (list) => laid(list, 0, 0, 90), rim = line(up(hullOf(length, beam, lines)), true), inner = line(up(hullOf(length * 0.92, beam * 0.78, lines)), true), P = px(length), B = px(beam)
  let ribs = '', seats = '', pulls = ''
  for (let i = -4; i <= 4; i++) ribs += `M${f(-B * 0.36)} ${f((i * P) / 11)}H${f(B * 0.36)}`
  for (const k of [-0.26, 0, 0.24]) seats += `M${f(-B * 0.39)} ${f(k * P)}H${f(B * 0.39)}`
  if (oars) for (const k of [-1, 1]) pulls += oars === 'in' ? `M${f(k * B * 0.13)} ${f(-P * 0.4)}L${f(k * B * 0.17)} ${f(P * 0.27)}` : `M${f(k * B * 0.2)} ${f(-P * 0.04)}L${f(k * B * 1.45)} ${f(-P * 0.26)}`
  const blades = pulls && (oars === 'in' ? [-1, 1].map((k) => `<ellipse cx="${f(k * B * 0.17)}" cy="${f(P * 0.31)}" rx="5" ry="${f(P * 0.055)}" fill="#c79c66" stroke="${INK}" stroke-width="2"/>`).join('') : [-1, 1].map((k) => `<ellipse cx="0" cy="0" rx="13" ry="5.5" transform="translate(${f(k * B * 1.52)} ${f(-P * 0.272)}) rotate(${k * -24})" fill="#c79c66" stroke="${INK}" stroke-width="2"/>`).join(''))
  return at(x, y, turn, `<g stroke-linejoin="round">${shade(rim, turn, 1.3)}<path d="${rim}" fill="${color}" stroke="${INK}" stroke-width="4"/><path d="${inner}" fill="#6d4826" stroke="${INK}" stroke-width="2.4"/><path d="${ribs}" stroke="#4a3018" stroke-width="2.6"/><path d="${seats}" stroke="${INK}" stroke-width="13"/><path d="${seats}" stroke="#b98e59" stroke-width="9"/>${pulls ? `<path d="${pulls}" stroke="${INK}" stroke-width="6.4" stroke-linecap="round"/><path d="${pulls}" stroke="#c79c66" stroke-width="3.4" stroke-linecap="round"/>${blades}` : ''}</g>`)
}
// A plank to go aboard by, from one place to another, with cleats across it.
export function gangplank(a, b, r, { width = 0.6 } = {}) {
  const long = px(Math.hypot(b[0] - a[0], b[1] - a[1])), W = px(width), turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, shape = `M0 ${f(-W / 2)}h${f(long)}v${W}h${f(-long)}Z`, boards = Math.max(2, Math.round(width / 0.26))
  let s = '', cleats = ''
  for (let i = 0; i < boards; i++) s += `<path d="M${f((r() - 0.5) * 12)} ${f(-W / 2 + (i * W) / boards)}H${f(long + (r() - 0.5) * 12)}v${f(W / boards)}H${f((r() - 0.5) * 12)}Z" fill="${lit(DECK, (r() - 0.4) * 0.3)}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
  for (let u = 20; u < long - 10; u += 25) cleats += `M${f(u)} ${f(-W / 2 + 3)}V${f(W / 2 - 3)}`
  return at(...a, f(turn), `${shade(shape, turn, 1.9)}${s}<path d="${cleats}" stroke="${INK}" stroke-width="7.4"/><path d="${cleats}" stroke="#8a6238" stroke-width="4"/>`)
}
// A rope from one place to a hook that has caught at another.
export function grapnel(a, b) {
  const [ax, ay, bx, by] = [...a, ...b].map(px), long = Math.hypot(bx - ax, by - ay), slack = `M${f(ax)} ${f(ay)}Q${f((ax + bx) / 2 + long * 0.05)} ${f((ay + by) / 2 + long * 0.09)} ${f(bx)} ${f(by)}`, turn = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI, hooks = 'M-10 0H7M7 0Q9 -13 -5 -13M7 0Q9 13 -5 13M7 0Q17 -2 17 -9'
  return `<g fill="none" stroke-linecap="round"><g transform="translate(9 13)" opacity=".25" filter="url(#blur2)">${whole}<path d="${slack}" stroke="#000" stroke-width="4"/></g><path d="${slack}" stroke="${INK}" stroke-width="5"/><path d="${slack}" stroke="${ROPE}" stroke-width="2.6"/>${at(...b, f(turn), `<path d="${hooks}" stroke="${INK}" stroke-width="7.6"/><path d="${hooks}" stroke="#8d9198" stroke-width="3.8"/>`)}</g>`
}
// A lantern.
export function lantern(x, y, { size = 0.15, lit: burning = true } = {}) {
  const R = px(size)
  return at(x, y, 0, `${burning ? `<circle r="${f(R * 5)}" fill="url(#warm)"/>` : ''}<circle cx="3" cy="4" r="${f(R)}" opacity=".45" filter="url(#blur2)"/><circle r="${f(R)}" fill="#8a6a24" stroke="${INK}" stroke-width="2.8"/><circle r="${f(R * 0.62)}" fill="${burning ? '#ffe39a' : '#4d5558'}" stroke="${INK}" stroke-width="1.6"/><path d="M${f(-R)} 0H${f(R)}M0 ${f(-R)}V${f(R)}" stroke="${INK}" stroke-width="1.8" opacity=".75"/>`)
}

// ---- Below decks -----------------------------------------------------------------------
// A wall of boards along a line.
export function bulkhead(points, { width = 0.16, wood = '#8a5f36' } = {}) {
  const d = line(points), W = px(width), posts = course(points).every(0.7).map(([x, y]) => dot(px(x), px(y), W * 0.3, `fill="${INK}" opacity=".6"`)).join('')
  return `<g fill="none"><path d="${d}" transform="translate(6 9)" stroke="#000" stroke-width="${f(W + 4)}" opacity=".5" filter="url(#blur2)"/><path d="${d}" stroke="${INK}" stroke-width="${f(W + 5)}" stroke-linecap="square"/><path d="${d}" stroke="${wood}" stroke-width="${W}" stroke-linecap="square"/><path d="${d}" stroke="${lit(wood, 0.32)}" stroke-width="2.4" transform="translate(-2 -2)"/>${posts}</g>`
}
// Iron bars along a line, with a rail over them.
export function bars(points, { gap = 0.17 } = {}) {
  const d = line(points)
  return `<g><path d="${d}" transform="translate(4 6)" stroke="#000" stroke-width="7" opacity=".4" filter="url(#blur2)"/><path d="${d}" stroke="#4a4d53" stroke-width="3.4"/>${course(points).every(gap).map(([x, y]) => dot(px(x), px(y), 4.2, `fill="#777c84" stroke="${INK}" stroke-width="2"`)).join('')}</g>`
}
// The windows across her stern, along a line.
export function panes(points, { width = 0.12, glass = '#a9cfd6' } = {}) {
  const d = line(points), W = px(width), way = course(points), n = Math.max(2, Math.round(way.length / 0.34)), bits = Array.from({ length: n + 1 }, (_, i) => { const [x, y, a] = way.at((i / n) * way.length), k = width * 0.62; return line([[x - Math.sin(a) * k, y + Math.cos(a) * k], [x + Math.sin(a) * k, y - Math.cos(a) * k]]) }).join('')
  return `<g fill="none"><path d="${d}" stroke="${glass}" stroke-width="54" opacity=".16" filter="url(#soft)"/><path d="${d}" stroke="${INK}" stroke-width="${f(W + 6)}"/><path d="${d}" stroke="${glass}" stroke-width="${f(W)}"/><path d="${d}" stroke="#fff" stroke-width="1.8" opacity=".7" transform="translate(-1 -1)"/><path d="${bits}" stroke="${INK}" stroke-width="4.4"/><path d="${bits}" stroke="#a97a45" stroke-width="2.2"/></g>`
}
// A bed built of boards, with its head up the page, or with bare only the boards.
export function bunk(x, y, turn = 0, r, { w = 0.9, d = 1.9, bare = false, color = '#5d6f86' } = {}) {
  const W = px(w), D = px(d), box = `M${f(-W / 2)} ${f(-D / 2)}h${W}v${D}h${-W}Z`
  const made = bare ? `<path d="${[0.25, 0.5, 0.75].map((t) => `M${f(-W / 2 + t * W)} ${f(-D / 2)}v${D}`).join('')}" stroke="#4a3018" stroke-width="2"/><g fill="none" stroke="#cdb36a" stroke-width="1.8" stroke-linecap="round" opacity=".85"><path d="${Array.from({ length: 30 }, () => `M${f((r() - 0.5) * W * 0.7)} ${f((r() - 0.5) * D * 0.8)}l${f((r() - 0.5) * 16)} ${f((r() - 0.5) * 16)}`).join('')}"/></g>` : `<rect x="${f(-W / 2 + 6)}" y="${f(-D / 2 + 6)}" width="${f(W - 12)}" height="${f(D - 12)}" rx="5" fill="#e4dac0" stroke="${INK}" stroke-width="1.8"/><rect x="${f(-W * 0.33)}" y="${f(-D / 2 + 11)}" width="${f(W * 0.66)}" height="24" rx="8" fill="#f5efdd" stroke="${INK}" stroke-width="1.8"/><path d="M${f(-W / 2 + 6)} ${f(-D * 0.17)}Q0 ${f(-D * 0.13)} ${f(W / 2 - 6)} ${f(-D * 0.19)}V${f(D / 2 - 8)}Q0 ${f(D / 2 - 3)} ${f(-W / 2 + 6)} ${f(D / 2 - 8)}Z" fill="${color}" stroke="${INK}" stroke-width="2"/><path d="M${f(-W / 2 + 7)} ${f(-D * 0.13)}Q0 ${f(-D * 0.08)} ${f(W / 2 - 7)} ${f(-D * 0.14)}" fill="none" stroke="${lit(color, 0.35)}" stroke-width="5"/><path d="M${f(-W * 0.2)} ${f(D * 0.02)}q6 26 -2 54M${f(W * 0.18)} ${f(-D * 0.04)}q-7 30 3 60" fill="none" stroke="#000" stroke-width="2" opacity=".28"/>`
  return at(x, y, turn, `${shade(box, turn, 1)}<path d="${box}" fill="#8a5f36" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>${made}`)
}
// A hammock from one hook to another, with its head up the page.
export function hammock(x, y, turn = 0, r, { w = 0.5, d = 1.55, color = '#d6cba9' } = {}) {
  const W = px(w) / 2, D = px(d) / 2, sway = (r() - 0.5) * 7, shape = `M0 ${f(-D * 0.86)}C${f(-W * 0.9 + sway)} ${f(-D * 0.6)} ${f(-W * 1.05 + sway)} ${f(D * 0.5)} 0 ${f(D * 0.86)}C${f(W * 1.05 + sway)} ${f(D * 0.5)} ${f(W * 0.9 + sway)} ${f(-D * 0.6)} 0 ${f(-D * 0.86)}Z`, cloth = ['#7a4a3a', '#5d6f86', '#6b6a3f', '#8a6a42'][Math.floor(r() * 4)]
  return at(x, y, turn, `${shade(shape, turn, 1.7)}<path d="M0 ${f(-D)}V${f(D)}" stroke="${INK}" stroke-width="4.6"/><path d="M0 ${f(-D)}V${f(D)}" stroke="${ROPE}" stroke-width="2.2"/><path d="${shape}" fill="${lit(color, (r() - 0.6) * 0.2)}" stroke="${INK}" stroke-width="2.6"/><path d="M${f(sway - W * 0.5)} ${f(D * 0.04)}Q${f(sway)} ${f(D * 0.12)} ${f(sway + W * 0.5)} ${f(D * 0.02)}Q${f(sway + W * 0.44)} ${f(D * 0.42)} ${f(sway * 0.4)} ${f(D * 0.66)}Q${f(sway - W * 0.42)} ${f(D * 0.44)} ${f(sway - W * 0.5)} ${f(D * 0.04)}Z" fill="${cloth}" stroke="${INK}" stroke-width="1.6"/><ellipse cx="${f(sway * 0.8)}" cy="${f(-D * 0.42)}" rx="${f(W * 0.4)}" ry="${f(D * 0.12)}" fill="#f0e8d2" stroke="${INK}" stroke-width="1.5"/><path d="M${f(-W * 0.3 + sway * 0.6)} ${f(-D * 0.62)}Q${f(-W * 0.62 + sway)} 0 ${f(-W * 0.26 + sway * 0.6)} ${f(D * 0.6)}" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/>`)
}
// The stove that a crew is fed from, with its fire to the front.
export function stove(x, y, turn = 0, r, { w = 1, d = 0.95, lit: burning = true } = {}) {
  const W = px(w), D = px(d), box = `M${f(-W / 2)} ${f(-D / 2)}h${W}v${D}h${-W}Z`
  let bricks = ''
  for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) bricks += `<rect x="${f(-W / 2 + ((i + (j % 2 ? 0.5 : 0)) * W) / 4.5)}" y="${f(-D / 2 + (j * D) / 5)}" width="${f(W / 4.5)}" height="${f(D / 5)}" fill="hsl(${f(12 + r() * 10)} ${f(30 + r() * 10)}% ${f(33 + r() * 9)}%)" stroke="#2a1a12" stroke-width="1.8"/>`
  return at(x, y, turn, `${burning ? `<circle cy="${f(D * 0.4)}" r="${px(1.5)}" fill="url(#warm)"/>` : ''}${shade(box, turn, 1.4)}<path d="${box}" fill="#4a2d20" stroke="${INK}" stroke-width="4"/>${bricks}<rect x="${f(-W * 0.38)}" y="${f(-D * 0.34)}" width="${f(W * 0.76)}" height="${f(D * 0.56)}" rx="4" fill="#33353a" stroke="${INK}" stroke-width="3"/><circle cx="${f(-W * 0.14)}" cy="${f(-D * 0.06)}" r="14" fill="#1d1f22" stroke="${INK}" stroke-width="3"/><circle cx="${f(-W * 0.14)}" cy="${f(-D * 0.06)}" r="9.6" fill="#8a6a3a"/><path d="M${f(-W * 0.14 - 5)} ${f(-D * 0.09)}q5 -4 9 1" fill="none" stroke="#e0c89a" stroke-width="2" stroke-linecap="round"/><circle cx="${f(W * 0.2)}" cy="${f(-D * 0.12)}" r="9" fill="#26282c" stroke="#6d7178" stroke-width="2.6"/><rect x="${f(-W * 0.24)}" y="${f(D * 0.3)}" width="${f(W * 0.48)}" height="${f(D * 0.17)}" rx="3" fill="#150c06" stroke="${INK}" stroke-width="2.4"/>${burning ? `<rect x="${f(-W * 0.2)}" y="${f(D * 0.335)}" width="${f(W * 0.4)}" height="${f(D * 0.1)}" rx="2" fill="#ff9a3a"/><rect x="${f(-W * 0.12)}" y="${f(D * 0.35)}" width="${f(W * 0.2)}" height="${f(D * 0.06)}" rx="2" fill="#ffe08a"/>` : ''}`)
}
const SPREADS = ['bare', 'charts', 'supper']
// A table w across and d deep, bare or laid with charts or with supper.
export function laidTable(x, y, turn = 0, r, { w = 1.5, d = 0.8, laid: spread = 'bare' } = {}) {
  known(spread, SPREADS, 'way to lay a table')
  const long = Math.max(w, d), along = (u, v) => (w >= d ? [u, v] : [v, u])
  let on = ''
  if (spread === 'charts') {
    const sheet = (u, v, a, k) => at(...along(u, v), a, `<rect x="${f(-26 * k)}" y="${f(-18 * k)}" width="${f(52 * k)}" height="${f(36 * k)}" fill="#ecdfb6" stroke="${INK}" stroke-width="1.8"/><path d="M${f(-22 * k)} ${f(4 * k)}q${f(9 * k)} ${f(-14 * k)} ${f(17 * k)} ${f(-4 * k)}t${f(16 * k)} ${f(-6 * k)}t${f(9 * k)} ${f(8 * k)}" fill="none" stroke="#6b5836" stroke-width="1.8"/><path d="M${f(8 * k)} ${f(7 * k)}l5 5m0 -5l-5 5" stroke="#b0342a" stroke-width="2.2"/>`)
    on = sheet(-long * 0.14, 0.02, (w >= d ? 0 : 90) - 6 + r() * 12, Math.min(1, long * 0.7)) + (long > 1.2 ? sheet(long * 0.24, -0.06, (w >= d ? 0 : 90) + 10 + r() * 14, 0.6) + candle(...along(long * 0.4, 0.12)) : '')
  } else if (spread === 'supper') for (let i = 0, n = Math.max(2, Math.round(long / 0.5)); i < n; i++) on += dish(...along(((i + 0.5) / n - 0.5) * long * 0.9, i % 2 ? 0.08 : -0.08), ['#a8743a', '#8a9a4a', '#c08a4a'][i % 3]) + (i % 2 ? mug(...along(((i + 0.05) / n - 0.5) * long * 0.9, -0.12), Math.floor(r() * 360)) : '')
  return at(x, y, turn, board(-w / 2, -d / 2, w, d) + on)
}

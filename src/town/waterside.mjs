// Water in a town and beside it, and what is built there: harbours, canals and
// moats, quays, piers and bridges, and the ships.
import { INK, pt, f, quill, blot } from '../ink/pen.mjs'
import { rng, hash, noise, seedAt } from '../core/random.mjs'
import { mix, course, smooth, beside, bounds, soundings, isolines, scatter } from '../core/geometry.mjs'
import { box, round, around, laid } from '../core/polygon.mjs'
import { blend } from '../core/color.mjs'
import { hullOf } from '../core/ship.mjs'
import { trace } from '../atlas/geometry.mjs'
import { part, together } from '../atlas/part.mjs'
import { raise, shadeOf, lotAt } from './buildings.mjs'
import { paving } from './streets.mjs'

export const WATER = '#a6c3c6', DEEP = '#7ea6ae', RIPPLE = '#4f7a86'
const STONE = '#d3c8ab', TIMBER = '#b08d62'
const at = ([x, y]) => pt(x, y).map(f).join(' ')
const stroke = (d, w, ink = INK, more = '') => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f(w)}" stroke-linejoin="round"${more}/>`
const face = (area, color, w = 1.2, ink = INK) => `<path d="${trace(area, true)}" fill="${color}"${w ? ` stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`
// A thing with some height to it that others may stand on: its foot is behind
// theirs, wherever they are.
const deck = (area, svg, tall) => { const [left, top, right] = bounds(area); return { x: (left + right) / 2, y: top, w: 0, h: 0, svg, shade: shadeOf([area], tall) } }

// ---- Water -----------------------------------------------------------------
const wavelets = (area, gap, seed) => scatter(area, gap, { seed, squash: 0.7, stray: 0.9 }).map(([x, y]) => { const k = 0.6 + hash(Math.round(x * 30), Math.round(y * 30), seed) * 0.8; return quill([0, 1, 2, 3, 4].map((i) => [x + (i / 4 - 0.5) * 0.26 * k, y - Math.sin((i / 4) * Math.PI) * 0.045 * k]), [0.3, 1.2, 0.3]) }).join('')
// Open water inside an area: a harbour, a pond, or a river too broad to be a
// line. It deepens away from its banks.
export function water(area, { edge = 2.4, seed = 1 } = {}) {
  const depth = soundings([area], 1.6, 0.12), d = trace(area, true)
  depth.values.forEach((value, i) => { depth.values[i] = -value })
  const shoal = (off) => isolines(depth, off).filter((line) => line.length > 8).map((line) => trace(line, true)).join('')
  const ripple = [0.12, 0.26].map((off, k) => isolines(depth, off).map((line) => { let run = [], d = ''; const lift = () => { if (run.length > 4) d += trace(run); run = [] }; for (const p of line) { if (noise(p[0] * 1.1, p[1] * 1.1, seed + k * 5) < 0.3 + k * 0.2) lift(); else run.push(p) } lift(); return d }).join('')).join('')
  return part({
    banks: stroke(d, edge * 2), water: face(area, WATER, 0) + `<path d="${shoal(0.35)}" fill="${blend(WATER, DEEP, 0.4)}"/><path d="${shoal(1)}" fill="${blend(WATER, DEEP, 0.85)}"/>`,
    ground: stroke(ripple, 0.9, RIPPLE, ' opacity=".75"') + `<path d="${wavelets(area, 1.1, seed)}" fill="${RIPPLE}" opacity=".8"/>`, clear: [{ area }],
  })
}
// A canal along some points, between banks of stone, or of earth. Two that meet
// run into each other. Closed, it goes all round.
export function canal(points, { width = 0.7, banks = 'stone', closed = false, bend = false, seed = 1 } = {}) {
  if (!['stone', 'earth'].includes(banks)) throw new Error(`there are no such banks as ${banks}: choose from stone, earth`)
  const line = bend ? smooth(points, { step: 0.2, closed }) : points, whole = closed ? [...line, line[0]] : line, d = closed ? trace(line, true) : trace(line), road = course(whole), edge = banks === 'stone' ? 0.1 : 0.05
  let flow = ''
  for (let s = 0.2; s < road.length - 0.3; s += 0.3) {
    const [x, y] = road.at(s), luck = hash(Math.round(x * 40), Math.round(y * 40), seed), off = (hash(Math.round(x * 40), Math.round(y * 40), seed + 1) - 0.5) * width * 0.7
    if (luck < 0.62) flow += quill([0, 0.1, 0.2].map((on) => { const [u, v, h] = road.at(Math.min(road.length, s + on * (0.8 + luck))); return [u - Math.sin(h) * off, v + Math.cos(h) * off] }), [0.3, 1.1, 0.3])
  }
  return Object.assign(part({
    banks: stroke(d, (width + edge * 2) * 50 + 2.6) + stroke(d, (width + edge * 2) * 50, banks === 'stone' ? STONE : '#b7a878') + stroke(d, width * 50 + 2.2),
    // What is deep lies over the water of every canal, so that it goes on where two of them meet.
    water: stroke(d, width * 50, WATER), ground: stroke(d, width * 24, blend(WATER, DEEP, 0.5)) + `<path d="${flow}" fill="${RIPPLE}" opacity=".85"/>`, clear: [{ line: whole, r: width / 2 + edge }],
  }), { line: whole, course: whole, width: width + edge * 2 })
}
// A moat round a town or a castle, so many cells outside it.
export const moat = (area, { gap = 0.5, width = 0.8, banks = 'earth', seed = 1 } = {}) => canal(around(area, gap + width / 2), { width, banks, closed: true, seed })

// ---- Waterside -------------------------------------------------------------
// A quay along the edge of the water, `width` cells across, with the water on the
// left of its way, or on the right if side is -1. A district can have it for a
// street.
export function quay(points, { width = 0.8, side = 1, goods = 0.5, seed = 1 } = {}) {
  const middle = beside(points, (side * width) / 2), back = beside(points, side * width), front = course(points), strip = [...points, ...[...back].reverse()]
  let bollards = '', heaps = '', joints = ''
  for (const [x, y, h] of front.every(0.3)) { const n = h + (Math.PI / 2) * side; joints += `M${at([x, y])}L${at([x + Math.cos(n) * 0.1, y + Math.sin(n) * 0.1])}` }
  front.every(0.9).slice(1, -1).forEach(([x, y, h]) => { const n = h + (Math.PI / 2) * side, p = [x + Math.cos(n) * 0.09, y + Math.sin(n) * 0.09]; bollards += face(round(...p, 0.042, 0.042, 8), '#5d5448', 1) })
  // Goods wait to be carried, a little way back from the edge.
  front.every(0.75).slice(1, -1).forEach(([x, y, h], i) => {
    const luck = (k) => hash(Math.round(x * 50), Math.round(y * 50), seed + k), n = h + (Math.PI / 2) * side
    if (luck(0) > goods) return
    const [u, v] = [x + Math.cos(n) * (0.24 + luck(1) * 0.1), y + Math.sin(n) * (0.24 + luck(1) * 0.1)]
    for (let k = 0; k < 2 + luck(2) * 3; k++) { const a = luck(3 + k) * 6.3, d = k ? 0.1 : 0, p = [u + Math.cos(a) * d, v + Math.sin(a) * d]; heaps += luck(9) < 0.5 ? face(round(...p, 0.05, 0.05, 9), '#9a6f45', 0.9) + blot(...p, 0.013) : face(box(...p, 0.1, 0.1, luck(5 + k) * 90), TIMBER, 0.9) }
  })
  return Object.assign(part({
    ground: `<path d="${trace(strip, true)}" fill="#e7dcc0"/>` + paving(middle, width * 0.8, { kind: 'flags', seed }),
    ways: stroke(trace(points), 9, INK) + stroke(trace(points), 6.6, STONE) + stroke(joints, 0.9) + bollards + heaps, clear: [{ area: strip }],
  }), { line: middle, course: middle, width, kind: 'quay', edge: points })
}
// A pier of planks from x, y on the shore out over the water, the way `turn`
// says, clockwise from the east in degrees.
export function pier(x, y, turn = 90, { length = 2, width = 0.32, head = false } = {}) {
  const on = (list) => laid(list, x, y, turn), half = width / 2, strip = on([[0, -half], [length, -half], [length, half], [0, half]]), end = head ? on([[length - 0.02, -width * 1.3], [length + width, -width * 1.3], [length + width, width * 1.3], [length - 0.02, width * 1.3]]) : null
  let planks = '', piles = ''
  for (let u = 0.08; u < length; u += 0.085) { const [p, q] = on([[u, -half], [u, half]]); planks += `M${at(p)}L${at(q)}` }
  if (head) for (let u = length + 0.06; u < length + width; u += 0.085) { const [p, q] = on([[u, -width * 1.3], [u, width * 1.3]]); planks += `M${at(p)}L${at(q)}` }
  for (let u = 0.3; u <= length + 0.01; u += Math.max(0.4, length / Math.round(length / 0.55))) for (const v of [-half, half]) piles += face(round(...on([[Math.min(u, length - 0.04), v]])[0], 0.04, 0.04, 8), '#7a5a3c', 1)
  const all = end ? [strip, end] : [strip]
  return part({ marks: [{ ...deck(strip, all.map((one) => face(one, TIMBER, 1.4)).join('') + stroke(planks, 0.8, '#5b4226', ' opacity=".8"') + piles, 0.1), shade: shadeOf(all, 0.12) }], clear: all.map((area) => ({ area, of: { name: 'a pier' } })) })
}
// A crane on a quay at x, y, with its jib out over the water the way `turn` says.
export function crane(x, y, turn = 0, { size = 0.42 } = {}) {
  const on = (list) => laid(list, x, y, turn), hut = on([[-size / 2, -size / 2], [size / 2, -size / 2], [size / 2, size / 2], [-size / 2, size / 2]]), [top, tip] = on([[0, 0], [size * 1.9, 0]]), cap = [[0, 1], [1, 2], [2, 3], [3, 0]].map(([i, j], k) => face([hut[i], hut[j], top], ['#c2a585', '#8d7053', '#7a5f46', '#ad9071'][(k + Math.round(turn / 90) + 4) % 4], 0.8)).join('')
  return part({ marks: [{ x, y: y + size / 2, w: size, h: size, svg: cap + face(hut, 'none', 1.5) + stroke(`M${at(top)}L${at(tip)}`, 4.6) + stroke(`M${at(top)}L${at(tip)}`, 2.4, TIMBER) + face(round(...tip, 0.05, 0.05, 8), '#8a6a48', 1), shade: shadeOf([hut], 0.45) }], clear: [{ x, y, r: size * 0.7, of: { name: 'a crane' } }] })
}

// ---- Bridges ---------------------------------------------------------------
// A bridge about x, y that carries a street of heading `turn`, clockwise from the
// east in degrees: stone, with piers in the stream, or timber. Houses can stand
// along both sides of a stone one.
export function bridge(x, y, turn = 0, { length = 1.4, width = 0.5, kind = 'stone', houses = false, seed = seedAt(x, y) } = {}) {
  if (!['stone', 'timber'].includes(kind)) throw new Error(`there is no such bridge as ${kind}: choose from stone, timber`)
  const on = (list) => laid(list, x, y, turn), broad = houses ? width + 1.3 : width, half = broad / 2, l = length / 2, strip = on([[-l, -half], [l, -half], [l, half], [-l, half]]), n = Math.max(1, Math.round(length / 0.8))
  let piers = '', planks = '', posts = ''
  if (kind === 'stone') for (let i = 1; i < n + 1; i++) { const u = -l + (length * (i - 0.5)) / n; for (const s of [-1, 1]) piers += face(on([[u - 0.13, s * half], [u, s * (half + 0.19)], [u + 0.13, s * half]]), STONE, 1.3) }
  else for (let u = -l + 0.05; u < l; u += 0.085) { const [p, q] = on([[u, -half], [u, half]]); planks += `M${at(p)}L${at(q)}` }
  for (const s of [-1, 1]) { const [p, q] = on([[-l, s * half], [l, s * half]]); posts += kind === 'stone' ? stroke(`M${at(p)}L${at(q)}`, 5) + stroke(`M${at(p)}L${at(q)}`, 2.4, '#e9dfc4') : stroke(`M${at(p)}L${at(q)}`, 2.6) }
  const body = part({ marks: [deck(strip, piers + face(strip, kind === 'stone' ? '#e7dcc0' : TIMBER, 0) + stroke(planks, 0.8, '#5b4226', ' opacity=".8"') + posts, 0.16)], clear: [{ area: strip, of: { name: 'a bridge' } }] })
  if (!houses) return body
  const r = rng(seed), stand = [], deep = (broad - width) / 2 - 0.03, count = Math.max(1, Math.round((length - 0.3) / 0.62)), wide = (length - 0.3) / count
  for (let i = 0; i < count; i++) for (const s of [-1, 1]) {
    const a = -l + 0.15 + i * wide + 0.02, b = a + wide - 0.04, lot = on(s < 0 ? [[b, -width / 2], [a, -width / 2], [a, -width / 2 - deep], [b, -width / 2 - deep]] : [[a, width / 2], [b, width / 2], [b, width / 2 + deep], [a, width / 2 + deep]])
    stand.push(raise(r() < 0.4 ? 'shop' : 'house', lot, { tall: 0.36, seed: Math.floor(r() * 1e9) }))
  }
  return Object.assign(together(body, stand), { buildings: stand })
}

// ---- Ships -----------------------------------------------------------------
// A ship at x, y seen from her masthead, with her bow the way `turn` says,
// clockwise from the east in degrees. sails is furled, set, or false for none.
export function ship(x, y, turn = 0, { length = 2.4, beam = length * 0.29, masts = length > 1.8 ? 3 : length > 1.1 ? 2 : 1, sails = 'furled', color = '#8f6a45', seed = seedAt(x, y) } = {}) {
  if (sails && !['furled', 'set'].includes(sails)) throw new Error(`there are no such sails as ${sails}: choose from furled, set`)
  const on = (list) => laid(list, x, y, turn), hull = on(hullOf(length, beam)), well = on(hullOf(length * 0.93, beam * 0.82)), l = length, b = beam, luck = rng(seed)
  let planks = '', rig = '', spars = '', canvas = ''
  for (let v = -0.4; v <= 0.41; v += 0.1) { const [p, q] = on([[-l * 0.45, v * b], [l * (0.44 - Math.abs(v) * 0.55), v * b]]); planks += `M${at(p)}L${at(q)}` }
  const castle = (from, to, k) => face(on([[from * l, -b * k], [to * l, -b * (k + 0.04)], [to * l, b * (k + 0.04)], [from * l, b * k]]), blend(color, '#e6cfa0', 0.35), 1.1), house = castle(-0.46, -0.28, 0.27) + castle(0.24, 0.34, 0.25)
  const hatch = face(on([[-0.08 * l, -b * 0.13], [0.04 * l, -b * 0.13], [0.04 * l, b * 0.13], [-0.08 * l, b * 0.13]]), '#4a3524', 1), steps = masts === 3 ? [-0.3, -0.01 + 0.1, 0.33] : masts === 2 ? [-0.14, 0.24] : [0.06]
  steps.forEach((u, i) => {
    const wide = b * (masts === 3 && !i ? 0.85 : 1.15), [mast, port, star] = on([[u * l, 0], [u * l, -wide], [u * l, wide]])
    if (sails === 'set') { const belly = on([[u * l, -wide], [u * l + b * 0.3, -wide * 0.55], [u * l + b * 0.38, 0], [u * l + b * 0.3, wide * 0.55], [u * l, wide]]); canvas += `<path d="${trace(smooth(belly, { step: 0.05 }))}Z" fill="#f3ead2" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` }
    else if (sails) canvas += `<path d="${quill([port, mix(port, star, 0.25), mast, mix(port, star, 0.75), star], [1.5, 6, 4.5, 6, 1.5])}" fill="#efe4c8" stroke="${INK}" stroke-width="1"/>`
    spars += stroke(`M${at(port)}L${at(star)}`, 1.6) + face(round(...mast, Math.max(0.035, b * 0.06), undefined, 9), '#5b4226', 1)
    for (const s of [-1, 1]) { const [p, q] = on([[u * l - 0.07 * l, s * b * 0.46], [u * l + 0.02 * l, s * b * 0.48]]); rig += `M${at(mast)}L${at(p)}M${at(mast)}L${at(q)}` }
  })
  const [stem, sprit] = on([[l * 0.42, 0], [l * 0.66, 0]]), pennon = luck() < 0.6 ? '#a8402e' : '#3d5f78', [aft, fly, tip] = on([[-l * 0.5, 0], [-l * 0.62, b * 0.06], [-l * 0.62, -b * 0.12]])
  const area = hullOf(l * 1.02, b * 1.1)
  return part({
    marks: [{ x, y: Math.max(...hull.map((p) => p[1])), w: l, h: b, svg: face(hull, color, 1.8) + face(well, '#d8bd8c', 1) + stroke(planks, 0.6, '#7a5a34', ' opacity=".8"') + hatch + house + stroke(`M${at(stem)}L${at(sprit)}`, 2.6) + stroke(rig, 0.6) + canvas + spars + `<path d="M${at(aft)}L${at(fly)}L${at(tip)}Z" fill="${pennon}" stroke="${INK}" stroke-width=".8"/>`, shade: shadeOf([hull], 0.16) }],
    clear: [{ area: on(area), of: { name: 'a ship' } }],
  })
}
// A boat with oars.
export function boat(x, y, turn = 0, { length = 0.6, oars = true, color = '#a27a4e' } = {}) {
  const on = (list) => laid(list, x, y, turn), hull = on(hullOf(length, length * 0.38, { stern: 0.5, entry: 1.7, points: 8 })), inner = on(hullOf(length * 0.84, length * 0.26, { stern: 0.45, entry: 1.7, points: 8 })), l = length
  const thwarts = [-0.22, 0.02, 0.22].map((u) => { const [p, q] = on([[u * l, -l * 0.13], [u * l, l * 0.13]]); return `M${at(p)}L${at(q)}` }).join(''), rows = oars ? [-1, 1].map((s) => { const [p, q] = on([[0, s * l * 0.1], [-l * 0.16, s * l * 0.46]]); return `M${at(p)}L${at(q)}` }).join('') : ''
  return part({ marks: [{ x, y: Math.max(...hull.map((p) => p[1])), w: l, h: l * 0.4, svg: stroke(rows, 1.3) + face(hull, color, 1.4) + face(inner, '#6b4c2e', 0.8) + stroke(thwarts, 2.2, '#d2ab76'), shade: shadeOf([hull], 0.05) }], clear: [{ x, y, r: length / 2, of: { name: 'a boat' } }] })
}
// A shipyard: a slip that runs down to the water the way `turn` says, clockwise
// from the east in degrees, with a hull in frame on it, a shed and timber. It is
// set down by the foot of the slip, where the water begins.
export function shipyard(x, y, turn = 90, { length = 2.6, seed = seedAt(x, y) } = {}) {
  const on = (list) => laid(list, x, y, turn), beam = length * 0.32, luck = rng(seed), slip = on([[-length * 1.12, -beam * 0.36], [0.5, -beam * 0.36], [0.5, beam * 0.36], [-length * 1.12, beam * 0.36]]), yard = on([[-length * 1.35, -beam * 1.5], [0, -beam * 1.5], [0, beam * 1.5], [-length * 1.35, beam * 1.5]])
  let sleepers = '', ribs = '', props = ''
  for (let u = -length * 1.08; u < 0.48; u += 0.13) { const [p, q] = on([[u, -beam * 0.42], [u, beam * 0.42]]); sleepers += `M${at(p)}L${at(q)}` }
  const middle = -length * 0.55, frame = hullOf(length * 0.92, beam)
  // Her ribs stand up from the keel to where the planks will be.
  for (let i = 1; i < 14; i++) { const u = (i / 14 - 0.5) * length * 0.9, wide = Math.max(...frame.filter(([a]) => Math.abs(a - u) < length * 0.09).map(([, b]) => Math.abs(b)), beam * 0.1); ribs += `M${at(on([[middle + u, -wide]])[0])}L${at(on([[middle + u, wide]])[0])}`; if (i % 3 === 1) for (const s of [-1, 1]) { const [p, q] = on([[middle + u, s * wide], [middle + u, s * (wide + 0.16)]]); props += `M${at(p)}L${at(q)}` } }
  const outline = on(frame.map(([u, v]) => [middle + u, v])), [bow, stern] = on([[middle + length * 0.46, 0], [middle - length * 0.46, 0]])
  let timber = ''
  for (let i = 0; i < 5; i++) timber += face(on([[-length * (0.95 - luck() * 0.03), beam * (0.98 + i * 0.075)], [-length * (0.5 - luck() * 0.04), beam * (0.98 + i * 0.075)], [-length * 0.5, beam * (1.045 + i * 0.075)], [-length * 0.95, beam * (1.045 + i * 0.075)]]), blend('#c09a68', '#8a6a48', luck()), 0.9)
  const [sx, sy] = on([[-length * 0.62, -beam * 1.22]])[0], shed = raise('shed', lotAt(sx, sy, length * 0.55, beam * 0.5, turn), { cover: 'shingle', roof: 'gabled', seed })
  return together(part({
    ground: `<path d="${trace(smooth(yard, { closed: true, step: 0.2 }), true)}" fill="#d9c9a0"/>`, marks: [{ ...deck(slip, face(slip, '#cdb58a', 1.2) + stroke(sleepers, 2.4, '#7a5a3c') + stroke(`M${at(bow)}L${at(stern)}`, 5, INK) + stroke(`M${at(bow)}L${at(stern)}`, 2.6, '#c09a68') + stroke(ribs, 4, INK) + stroke(ribs, 2, '#d2ab76') + `<path d="${trace(outline, true)}" fill="none" stroke="${INK}" stroke-width="3.6"/><path d="${trace(outline, true)}" fill="none" stroke="#c09a68" stroke-width="1.8"/>` + stroke(props, 1.6) + timber, 0.05), shade: shadeOf([outline], 0.14) }], clear: [{ area: yard, of: { name: 'a shipyard' } }],
  }), part({ marks: shed.marks }))
}

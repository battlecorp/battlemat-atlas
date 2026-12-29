// What the makers of old maps drew where they had nothing to show: ships and
// serpents on the sea, and dragons over the waste.
import { INK, quill, flick, pt, f } from '../ink/pen.mjs'
import { rng } from '../core/random.mjs'
import { part, stand, sketch, LAND, SEA, RED } from './part.mjs'
import { seedAt, smooth, course, trace, mix } from './geometry.mjs'

// The two sides of a body about its middle line, which is wide where told.
function sides(middle, widths) {
  const way = course(smooth(middle, { step: 0.02 })), line = way.every(way.length / 60), left = [], right = []
  line.forEach(([x, y, a], i) => {
    const t = (i / (line.length - 1)) * (widths.length - 1), k = Math.min(widths.length - 2, Math.floor(t)), e = t - k, half = (widths[k] + (widths[k + 1] - widths[k]) * e * e * (3 - 2 * e)) / 2
    left.push([x + Math.sin(a) * half, y - Math.cos(a) * half]); right.push([x - Math.sin(a) * half, y + Math.cos(a) * half])
  })
  return { line, left, right }
}
const flipped = (flip) => (points) => (flip ? points.map(([u, v]) => [-u, v]) : points)

// ---- On the sea -----------------------------------------------------------
// The water about something that breaks it.
const swell = (pen, m, places) => places.map(([u, v, long]) => pen.curve(m([[u - long, v], [u - long * 0.45, v + 0.022], [u, v - 0.004], [u + long * 0.45, v + 0.022], [u + long, v]]), [0.4, 1.4, 0.4])).join('')

// A ship under sail. She goes the way her pennant blows, east, or west if flipped.
export function ship(x, y, size = 1, { ink = INK, flip = false, fill = LAND } = {}) {
  const p = sketch(x, y, size, { ink, fill }), m = flipped(flip)
  const hull = m([[-0.5, 0.4], [-0.43, 0.2], [-0.32, 0.07], [-0.15, 0.02], [0.16, 0.02], [0.33, 0.08], [0.45, 0.22], [0.52, 0.42], [0.585, 0.46], [0.56, 0.35], [0.5, 0.29], [0.4, 0.235], [0.2, 0.19], [-0.18, 0.185], [-0.36, 0.235], [-0.43, 0.29]])
  const sail = m([[-0.27, 0.86], [-0.02, 0.89], [0.27, 0.86], [0.34, 0.7], [0.35, 0.52], [0.29, 0.335], [0.02, 0.29], [-0.24, 0.335], [-0.16, 0.5], [-0.17, 0.7]])
  return stand(x, y, size, size, p.line(m([[0, 0.18], [0, 1.02]]), 1.7) + p.body(hull) + p.curve(m([[-0.42, 0.21], [-0.18, 0.115], [0.18, 0.115], [0.42, 0.215]]), [0.6, 1.2, 0.6]) + p.shade(...m([[-0.3, 0.105], [0.36, 0.145], [-0.2, 0.035], [0.27, 0.05]]), 14) +
    p.body(sail) + p.curve(m([[-0.09, 0.875], [0, 0.6], [-0.08, 0.315]]), 0.9) + p.curve(m([[0.1, 0.875], [0.18, 0.6], [0.12, 0.31]]), 0.9) + p.shade(...m([[0.27, 0.83], [0.32, 0.4], [0.18, 0.8], [0.22, 0.38]]), 12) +
    p.line(m([[-0.3, 0.865], [0.3, 0.865]]), 1.8) + p.line(m([[-0.24, 0.335], [-0.4, 0.24]]), 0.6) + p.line(m([[0.29, 0.335], [0.46, 0.27]]), 0.6) + p.line(m([[0, 1.0], [0.5, 0.3]]), 0.5) + p.line(m([[0, 1.0], [-0.46, 0.27]]), 0.5) +
    p.curve(m([[0, 1.02], [0.09, 1.05], [0.17, 1.0], [0.27, 1.04]]), [3.4, 2.6, 0.4]) + swell(p, m, [[-0.4, 0.03, 0.14], [0.5, 0.05, 0.13], [0.03, -0.03, 0.2], [0.3, -0.05, 0.1]]))
}

// A serpent of the sea, in as many coils as it shows.
export function serpent(x, y, size = 1.8, { ink = INK, flip = false, coils = 3, fill = SEA } = {}) {
  const p = sketch(x, y, size, { ink, fill }), m = flipped(flip)
  // A length of it, with a crest along its back and bands across its belly.
  const limb = ({ line, left, right }, crest) => {
    const [back, belly] = crest === 'left' ? [left, right] : [right, left], thin = (side) => side.filter((_, i) => i % 5 === 0)
    let s = ''
    for (let i = 2; i < back.length - 4; i += 4) { const [ax, ay] = back[i], [bx, by] = back[i + 3], out = [(ax + bx) / 2 - line[i + 1][0], (ay + by) / 2 - line[i + 1][1]]; s += p.dark(m([[ax, ay], [(ax + bx) / 2 + out[0] * 0.75, (ay + by) / 2 + out[1] * 0.75], [bx, by]])) }
    s += `<path d="${trace(m([...left, ...[...right].reverse()]).map(p.at))}" fill="${fill}"/>` + p.curve(m(thin(left)), 1.7) + p.curve(m(thin(right)), 1.7)
    for (let i = 3; i < line.length - 2; i += 3) s += p.curve(m([belly[i], mix(belly[i], back[i], 0.42)]), [1.2, 0.5])
    return s
  }
  let s = ''
  for (let i = coils - 1; i >= 0; i--) {
    const cx = -0.1 + i * 0.235, wide = 0.098 - i * 0.012, high = 0.25 - i * 0.045, arch = []
    for (let k = 0; k <= 8; k++) { const a = Math.PI * (1 - k / 8); arch.push([cx + Math.cos(a) * wide, Math.sin(a) * high - 0.015]) }
    s += limb(sides(arch, [0.075 - i * 0.012, 0.082 - i * 0.013, 0.066 - i * 0.012]), 'right')
  }
  const tail = -0.1 + coils * 0.235 - 0.03
  s += p.body(m([[tail - 0.02, -0.01], [tail - 0.005, 0.07], [tail + 0.05, 0.12], [tail + 0.03, 0.15], [tail + 0.09, 0.15], [tail + 0.12, 0.09], [tail + 0.08, 0.1], [tail + 0.025, 0.05], [tail + 0.02, -0.01]]))
  s += limb(sides([[-0.3, -0.015], [-0.335, 0.12], [-0.3, 0.25], [-0.325, 0.36], [-0.39, 0.4]], [0.09, 0.082, 0.07, 0.06, 0.055]), 'left')
  s += p.body(m([[-0.36, 0.435], [-0.42, 0.44], [-0.47, 0.415], [-0.525, 0.4], [-0.53, 0.38], [-0.46, 0.375], [-0.51, 0.35], [-0.505, 0.335], [-0.44, 0.34], [-0.385, 0.365]])) + p.dark(m([[-0.435, 0.415], [-0.42, 0.425], [-0.41, 0.412]])) + p.curve(m([[-0.37, 0.43], [-0.33, 0.47], [-0.3, 0.46]]), [2.4, 0.4]) + p.curve(m([[-0.35, 0.42], [-0.31, 0.44], [-0.285, 0.42]]), [2, 0.4]) + p.curve(m([[-0.525, 0.365], [-0.57, 0.355], [-0.6, 0.375]]), [1.2, 0.4]) + p.curve(m([[-0.56, 0.357], [-0.6, 0.34]]), [1, 0.4])
  return stand(x, y, size * 1.15, size * 0.48, s + swell(p, m, [[-0.31, -0.01, 0.12], [-0.2, -0.012, 0.055], ...Array.from({ length: coils }, (_, i) => [0.02 + i * 0.235, -0.012 - (i % 2) * 0.012, 0.075]), [tail + 0.06, -0.012, 0.07], [-0.06, -0.06, 0.12], [0.22, -0.055, 0.1]]))
}

// A whale, blowing.
export function whale(x, y, size = 1.3, { ink = INK, flip = false, fill = SEA } = {}) {
  const p = sketch(x, y, size, { ink, fill }), m = flipped(flip)
  return stand(x, y, size, size * 0.6, p.body(m([[-0.47, 0.0], [-0.49, 0.12], [-0.42, 0.24], [-0.24, 0.29], [0.0, 0.25], [0.18, 0.14], [0.29, 0.11], [0.37, 0.2], [0.33, 0.31], [0.23, 0.35], [0.33, 0.375], [0.42, 0.31], [0.5, 0.39], [0.57, 0.355], [0.5, 0.28], [0.45, 0.18], [0.38, 0.06], [0.24, 0.0]])) +
    p.curve(m([[-0.485, 0.09], [-0.36, 0.08], [-0.25, 0.12]]), [1.4, 0.6]) + p.dark(m([[-0.27, 0.155], [-0.25, 0.17], [-0.235, 0.15]])) + p.shade(...m([[-0.44, 0.075], [-0.12, 0.05], [-0.42, 0.0], [-0.1, 0.0]]), 12) + p.shade(...m([[0.0, 0.22], [0.3, 0.09], [0.0, 0.12], [0.26, 0.02]]), 12) +
    // The spout falls to either side.
    p.curve(m([[-0.31, 0.3], [-0.33, 0.45], [-0.42, 0.53], [-0.48, 0.47]]), [1.4, 1.8, 0.4]) + p.curve(m([[-0.3, 0.3], [-0.29, 0.47], [-0.2, 0.55], [-0.14, 0.48]]), [1.4, 1.8, 0.4]) + p.curve(m([[-0.305, 0.32], [-0.31, 0.48], [-0.34, 0.58]]), [1.2, 0.4]) + p.curve(m([[-0.3, 0.34], [-0.28, 0.5], [-0.25, 0.6]]), [1.1, 0.4]) +
    swell(p, m, [[-0.42, -0.01, 0.14], [-0.1, -0.02, 0.16], [0.22, -0.01, 0.14], [0.02, -0.07, 0.12]]))
}

// ---- Over the waste -------------------------------------------------------
// A dragon in flight, going west, or east if flipped.
export function dragon(x, y, size = 3, { ink = RED, flip = false, fire = true, fill = LAND } = {}) {
  const p = sketch(x, y, size, { ink, fill }), m = flipped(flip), k = Math.min(1.6, 0.6 + size * 0.28)
  // A wing: its arm to the wrist, three long fingers, and the skin between.
  const wing = (move, dark) => {
    const [S, W, T, B, C, R] = [[-0.11, 0.155], [-0.185, 0.47], [0.2, 0.71], [0.345, 0.5], [0.31, 0.3], [0.09, 0.16]].map(move)
    const bow = (a, b, off) => { const [mx, my] = mix(a, b, 0.5); return [a, [mx - (b[1] - a[1]) * off, my + (b[0] - a[0]) * off], b] }
    const lead = smooth(bow(W, T, 0.15), { step: 0.03 }), edge = [bow(T, B, -0.2), bow(B, C, -0.22), bow(C, R, -0.2)].map((arc) => smooth(arc, { step: 0.03 }))
    const skin = [S, ...lead, ...edge.flat()], fingers = [bow(W, B, 0.12), bow(W, C, 0.1)]
    let s = `<path d="${trace(m(skin).map(p.at), true)}" fill="${dark ? ink : fill}"${dark ? ' fill-opacity=".28"' : ''} stroke="none"/>` + (dark ? '' : fingers.map((arc, i) => p.shade(...m([mix(arc[0], arc[2], 0.3), mix(arc[0], arc[2], 0.94), mix(mix(W, i ? R : C, 0.36), arc[1], 0.5), mix(i ? R : C, arc[2], 0.52)]), 11)).join(''))
    s += p.curve(m([S, [(S[0] + W[0]) / 2 - 0.03, (S[1] + W[1]) / 2], W]), [4.2 * k, 3 * k, 2.6 * k]) + p.curve(m(lead.filter((_, i) => i % 3 === 0 || i === lead.length - 1)), [2.6 * k, 1.8 * k, 0.6]) + fingers.map((arc) => p.curve(m(arc), [1.9 * k, 1.2 * k, 0.6])).join('') + edge.map((arc) => p.curve(m(arc.filter((_, i) => i % 3 === 0 || i === arc.length - 1)), [0.7, 1.1 * k, 0.7])).join('')
    return s + p.curve(m([W, [W[0] - 0.02, W[1] + 0.035], [W[0] - 0.045, W[1] + 0.045]]), [2.4 * k, 1.4 * k, 0.4])
  }
  const spine = [[-0.375, 0.315], [-0.32, 0.29], [-0.285, 0.215], [-0.235, 0.135], [-0.13, 0.095], [0.0, 0.095], [0.12, 0.075], [0.22, 0.01], [0.33, -0.055], [0.44, -0.035], [0.49, 0.045], [0.45, 0.115]]
  const { line, left, right } = sides(spine, [0.052, 0.058, 0.066, 0.1, 0.142, 0.14, 0.105, 0.066, 0.045, 0.03, 0.02, 0.012])
  let trunk = `<path d="${trace(m([...left, ...[...right].reverse()]).map(p.at), true)}" fill="${fill}" stroke="${ink}" stroke-width="${f(1.5 * k)}" stroke-linejoin="round"/>`
  // Which side is its belly: the one nearer the ground as it flies west.
  const [back, belly] = left[20][1] > right[20][1] ? [left, right] : [right, left]
  trunk += p.curve(m(line.map((q, i) => mix(belly[i], back[i], 0.34)).slice(2, 50).filter((_, i) => i % 4 === 0)), [0.5, 1.1 * k, 0.5])
  for (let i = 3; i < 52; i += 1.5) { const n = Math.floor(i); trunk += p.curve(m([belly[n], mix(belly[n], back[n], 0.34)]), [1.1 * k, 0.6]) }
  let ridge = ''
  for (let i = 1; i < 56; i += 2) {
    const [ax, ay] = back[i], [bx, by] = back[i + 1], big = 0.016 * (1 - Math.abs(i - 20) / 70), out = Math.hypot(ax - line[i][0], ay - line[i][1]) || 1
    ridge += p.dark(m([[ax, ay], [bx + ((ax - line[i][0]) / out) * big, by + ((ay - line[i][1]) / out) * big], [bx, by]]))
  }
  const leg = (points, claws) => p.curve(m(points), [5.4 * k, 3.4 * k, 1.8 * k]) + claws.map((claw) => p.curve(m([points.at(-1), [(points.at(-1)[0] + claw[0]) / 2, points.at(-1)[1] + 0.004], claw]), [1.8 * k, 1.4 * k, 0.4])).join('')
  const head = p.body(m([[-0.352, 0.352], [-0.385, 0.372], [-0.425, 0.363], [-0.47, 0.337], [-0.515, 0.33], [-0.524, 0.31], [-0.5, 0.302], [-0.432, 0.3], [-0.485, 0.27], [-0.488, 0.256], [-0.44, 0.255], [-0.385, 0.268], [-0.35, 0.29]]), { w: f(1.4 * k) }) + p.dark(m([[-0.43, 0.337], [-0.41, 0.348], [-0.402, 0.332]])) +
    p.curve(m([[-0.378, 0.368], [-0.335, 0.412], [-0.27, 0.42]]), [3.2 * k, 2 * k, 0.4]) + p.curve(m([[-0.358, 0.352], [-0.315, 0.378], [-0.265, 0.372]]), [2.8 * k, 1.6 * k, 0.4])
  const flame = fire ? [[[-0.47, 0.285], [-0.56, 0.3], [-0.64, 0.275], [-0.72, 0.295]], [[-0.47, 0.283], [-0.55, 0.265], [-0.62, 0.24], [-0.69, 0.235]], [[-0.48, 0.284], [-0.58, 0.28], [-0.66, 0.255], [-0.76, 0.262]]].map((lick) => p.curve(m(lick), [1.4 * k, 3 * k, 0.4])).join('') : ''
  // Its tail ends in a barb.
  const barb = `<path d="${trace(m([[0.452, 0.11], [0.505, 0.118], [0.476, 0.142], [0.452, 0.176], [0.418, 0.232], [0.405, 0.17], [0.398, 0.132], [0.382, 0.098], [0.43, 0.118]]).map(p.at), true)}" fill="${ink}" stroke="${ink}" stroke-width="1" stroke-linejoin="round"/>`
  const far = ([u, v]) => [u * 0.86 - 0.075, v * 0.94 + 0.035]
  return stand(x, y, size * 1.1, size * 0.72, wing(far, true) + leg([[-0.16, 0.05], [-0.235, 0.0], [-0.21, -0.05]], [[-0.255, -0.08], [-0.22, -0.095], [-0.185, -0.085]]) + ridge + trunk + barb + leg([[0.09, 0.05], [0.16, -0.045], [0.105, -0.1]], [[0.06, -0.13], [0.095, -0.145], [0.135, -0.135]]) + leg([[-0.12, 0.05], [-0.175, -0.03], [-0.135, -0.085]], [[-0.18, -0.115], [-0.145, -0.13], [-0.105, -0.12]]) + flame + head + wing((q) => q, false) +
    // The wing is rooted behind the line of its back.
    p.curve(m(back.slice(12, 40).filter((_, i) => i % 3 === 0)), [0.8, 1.8 * k, 1.2 * k]))
}

// A spider, seen from above.
export function spider(x, y, size = 0.8, { ink = INK, turn = 0, seed = seedAt(x, y) } = {}) {
  const r = rng(seed), c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180), at = (u, v) => [x + (u * c - v * s) * size, y - size * 0.35 + (u * s + v * c) * size]
  const round = (cx, cy, rx, ry) => trace(Array.from({ length: 14 }, (_, i) => at(cx + Math.cos((i / 7) * Math.PI) * rx, cy + Math.sin((i / 7) * Math.PI) * ry)), true)
  let d = round(0, 0.15, 0.135, 0.17) + round(0, -0.07, 0.08, 0.085)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = -0.95 + i * 0.62, knee = [side * (0.25 + r() * 0.03 - Math.abs(i - 1.5) * 0.02), -0.07 + Math.sin(a) * 0.3 - 0.03], foot = [side * (0.42 + r() * 0.05 - Math.abs(i - 1.5) * 0.045), -0.05 + Math.sin(a) * 0.62 + 0.04]
      d += quill([[side * 0.05, -0.08 + i * 0.02], knee].map((q) => at(...q)), [size * 2.6, size * 2]) + quill([knee, foot].map((q) => at(...q)), [size * 2, 0.6])
    }
    d += flick(at(side * 0.03, -0.14), at(side * 0.045, -0.21), size * 2.2, side * 0.2)
  }
  return stand(x, y, size * 0.95, size * 0.85, `<path d="${d}" fill="${ink}"/>`)
}
// A web hung between threads that run out from x, y: every way round, or from
// one heading to another, in degrees, for a corner.
export function web(x, y, r = 1, { from = 0, to = 360, threads, seed = seedAt(x, y), ink = INK } = {}) {
  const luck = rng(seed), full = to - from >= 360, n = threads ?? Math.max(3, Math.round((to - from) / 36)), arms = Array.from({ length: full ? n : n + 1 }, (_, i) => ({ a: ((from + ((to - from) * (i + (full || (i && i < n) ? (luck() - 0.5) * 0.4 : 0))) / n) * Math.PI) / 180, far: r * (0.85 + luck() * 0.3) }))
  let d = ''
  for (const { a, far } of arms) d += quill([[x, y], [x + Math.cos(a) * far, y + Math.sin(a) * far]], [1, 0.8])
  for (let ring = 0.16; ring < 0.93; ring += 0.11) {
    for (let i = 0; i < (full ? arms.length : arms.length - 1); i++) {
      const p = arms[i], q = arms[(i + 1) % arms.length], off = ring + (luck() - 0.5) * 0.02, a = [x + Math.cos(p.a) * p.far * off, y + Math.sin(p.a) * p.far * off], b = [x + Math.cos(q.a) * q.far * off, y + Math.sin(q.a) * q.far * off]
      d += quill([a, mix(mix(a, b, 0.5), [x, y], 0.14), b], 0.8)
    }
  }
  return part({ ground: `<path d="${d}" fill="${ink}"/>`, clear: [{ x, y, r: r * 0.8 }] })
}

// Birds, far off.
export function birds(x, y, size = 0.24, { count = 5, seed = seedAt(x, y), ink = INK } = {}) {
  const r = rng(seed)
  let d = ''
  for (let i = 0; i < count; i++) {
    // They fly in two loose rows, with room for their wings.
    const cx = x + (i - (count - 1) / 2 + (r() - 0.5) * 0.5) * size * 1.35, cy = y - (i % 2 ? 1.5 : 0.1) * size - r() * size * 0.8, s = size * (0.7 + r() * 0.5), lift = 0.2 + r() * 0.3
    d += flick([cx, cy], [cx - s, cy - s * lift], 2, 0.3) + flick([cx, cy], [cx + s * 0.9, cy - s * lift * 1.3], 2, -0.3)
  }
  return stand(x, y, size * (count * 1.35 + 0.6), size * 2.8, `<path d="${d}" fill="${ink}"/>`)
}

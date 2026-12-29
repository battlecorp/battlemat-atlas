import { CELL, px, f, TAU, pick, dot, at, cast, curve, inPx, along, whole } from './drawing.mjs'
import { idOf } from '../core/random.mjs'
import { TREES } from './woods.mjs'

// ---- Green things ---------------------------------------------------------

// A tree from above. kind is broadleaf, oak, birch, willow, fir, palm, mangrove,
// acacia or dead (see woods.mjs). A broadleaf is a ring of leafy clumps round a
// few in the middle.
export const tree = (x, y, radius, r, { hue, kind = 'broadleaf' } = {}) => {
  if (kind !== 'broadleaf') return kind === 'fir' ? pine(x, y, radius, r) : grown(kind)(px(x), px(y), px(radius), r, hue)
  const cx = px(x), cy = px(y), R = px(radius), h = hue ?? 86 + r() * 36
  const clumps = [], ring = Math.max(6, Math.round(7 + radius * 3))
  for (let i = 0; i < ring; i++) {
    const a = (i / ring) * TAU + r() * 0.4, d = R * (0.56 + r() * 0.14)
    clumps.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, R * (0.33 + r() * 0.12)])
  }
  for (let i = 0; i < 6; i++) {
    const a = r() * TAU, d = R * r() * 0.36
    clumps.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, R * (0.3 + r() * 0.14)])
  }
  // The clumps down and to the right are drawn first, and darker.
  const lit = ([kx, ky]) => -(kx - cx + (ky - cy)) / (2 * R)
  clumps.sort((a, b) => lit(a) - lit(b))
  let rim = '', leaves = '', dabs = ''
  for (const [kx, ky, kr] of clumps) {
    const t = lit([kx, ky]), hh = h + (r() - 0.5) * 12, L = 26 + t * 11 + r() * 4, S = 40 + r() * 12
    rim += dot(kx, ky, kr)
    leaves += dot(kx, ky, kr, `fill="hsl(${f(hh)} ${f(S)}% ${f(L)}%)" stroke="#102008" stroke-opacity=".3" stroke-width="1.5"`)
      + dot(kx - kr * 0.2, ky - kr * 0.24, kr * 0.6, `fill="hsl(${f(hh - 8)} ${f(S + 6)}% ${f(L + 8)}%)" opacity=".6"`)
  }
  for (let i = 0; i < 16 + radius * 16; i++) {
    const a = r() * TAU, d = R * Math.sqrt(r()) * 0.92
    dabs += dot(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5 + r() * 2.4, r() < 0.55 ? `fill="hsl(${f(h - 12)} 55% 50%)" opacity=".5"` : 'fill="#0d1c08" opacity=".35"')
  }
  return `<g>
    <ellipse cx="${f(cx + R * 0.26)}" cy="${f(cy + R * 0.34)}" rx="${f(R * 1.02)}" ry="${f(R * 0.96)}" fill="#000" opacity=".4" filter="url(#soft)"/>
    <g fill="#102008" stroke="#102008" stroke-width="${f(Math.max(5, R * 0.12))}">${rim}</g>
    ${leaves}${dabs}
  </g>`
}

const grown = (kind) => { if (!TREES[kind]) throw new Error(`there is no such tree as ${kind}: choose from broadleaf, fir, ${Object.keys(TREES).join(', ')}`); return (...set) => `<g>${TREES[kind](...set)}</g>` }

// A pine from above: three tiers of spiky boughs.
export const pine = (x, y, radius, r) => {
  const cx = px(x), cy = px(y), R = px(radius), n = 11 + Math.floor(r() * 4), turn = r() * TAU
  const star = (rad, inner, rot) => Array.from({ length: n * 2 }, (_, i) => {
    const a = rot + (i / (n * 2)) * TAU, d = i % 2 ? rad * inner : rad * (0.88 + r() * 0.22)
    return `${f(cx + Math.cos(a) * d)},${f(cy + Math.sin(a) * d)}`
  }).join(' ')
  return `<g stroke-linejoin="round">
    <ellipse cx="${f(cx + R * 0.3)}" cy="${f(cy + R * 0.38)}" rx="${f(R)}" ry="${f(R * 0.94)}" fill="#000" opacity=".42" filter="url(#soft)"/>
    <polygon points="${star(R, 0.6, turn)}" fill="#1c3a22" stroke="#0b180d" stroke-width="4"/>
    <polygon points="${star(R * 0.72, 0.58, turn + 0.3)}" fill="#27502f" stroke="#10230f" stroke-width="2.5"/>
    <polygon points="${star(R * 0.46, 0.55, turn + 0.6)}" fill="#36683b" stroke="#16321a" stroke-width="2"/>
    <polygon points="${star(R * 0.2, 0.5, turn)}" fill="#55864d"/>
  </g>`
}

export const flowerPatch = (x, y, spread, r, color = pick(r, ['#f4f1e4', '#f1d44a', '#b48be0', '#e9a0c0', '#f4f1e4'])) => {
  let s = ''
  for (let i = 0, n = 4 + Math.floor(r() * 6); i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * spread, fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d
    s += dot(fx, fy, 2.4 + r() * 1.6, `fill="${color}" stroke="#263414" stroke-width=".8"`) + dot(fx, fy, 1, 'fill="#7a5a12"')
  }
  return s
}
export const flowers = (x, y, spread, r, color) => flowerPatch(px(x), px(y), px(spread), r, color)

export const stump = (x, y, size = 0.3) => {
  const s = px(size)
  return at(x, y, 0, `
    <ellipse cx="5" cy="7" rx="${f(s * 1.1)}" ry="${f(s)}" fill="#000" opacity=".4" filter="url(#soft)"/>
    <circle r="${f(s)}" fill="#6a4a2a" stroke="#22150a" stroke-width="3"/>
    <circle r="${f(s * 0.74)}" fill="#b08a56" stroke="#7a5a34" stroke-width="1.5"/>
    <circle cx="-1" cy="-1" r="${f(s * 0.46)}" fill="none" stroke="#7a5a34" stroke-width="1.2"/>
    <circle cx="-2" cy="-1" r="${f(s * 0.2)}" fill="none" stroke="#7a5a34" stroke-width="1.2"/>
    <path d="M1 1 l${f(s * 0.55)} ${f(s * 0.3)}" stroke="#5a3e20" stroke-width="1.5"/>`)
}

// A felled log to sit on.
export const logSeat = (x, y, turn = 0, length = 1) => {
  const L = px(length), [dx, dy] = cast(turn)
  return at(x, y, turn, `
    <rect x="${f(-L / 2 + +dx)}" y="${f(-11 + +dy)}" width="${L}" height="22" rx="11" fill="#000" opacity=".4" filter="url(#soft)"/>
    <rect x="${f(-L / 2)}" y="-11" width="${L}" height="22" rx="10" fill="#6a4a2a" stroke="#22150a" stroke-width="3"/>
    <path d="M${f(-L / 2 + 14)} -4 H${f(L / 2 - 18)} M${f(-L / 2 + 20)} 4 H${f(L / 2 - 12)}" stroke="#3f2a14" stroke-width="1.6" opacity=".7"/>
    <ellipse cx="${f(L / 2 - 5)}" rx="5" ry="9" fill="#b08a56" stroke="#22150a" stroke-width="2"/>`)
}

// Rushes at the water's edge.
export const reeds = (x, y, r, n = 6) => {
  let s = ''
  for (let i = 0; i < n; i++) {
    const bx = (r() - 0.5) * 26, by = (r() - 0.5) * 16, lean = (r() - 0.5) * 12, len = 16 + r() * 14
    s += `<path d="M${f(bx)} ${f(by)} l${f(lean)} ${f(-len)}" stroke="hsl(${f(80 + r() * 30)} 40% ${f(28 + r() * 14)}%)" stroke-width="2.2" stroke-linecap="round"/>`
    if (r() < 0.5) s += `<path d="M${f(bx + lean)} ${f(by - len)} l${f(lean * 0.2)} -7" stroke="#5a3c20" stroke-width="3.6" stroke-linecap="round"/>`
  }
  return at(x, y, 0, s)
}

// ---- Rock -----------------------------------------------------------------

// A boulder: facets round a peak, lighter where they face the light.
export const boulder = (x, y, size, r, { hue = 34, sat = 8, light = 50 } = {}) => {
  const cx = px(x), cy = px(y), s = px(size), n = 7 + Math.floor(r() * 3)
  const pts = Array.from({ length: n }, (_, k) => {
    const a = (k / n) * TAU + (r() - 0.5) * 0.5, rad = s * (0.76 + r() * 0.4)
    return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.86]
  })
  const peak = [cx - s * 0.16 + (r() - 0.5) * s * 0.3, cy - s * 0.2 + (r() - 0.5) * s * 0.3]
  let facets = ''
  pts.forEach((p, k) => {
    const q = pts[(k + 1) % n], mx = (p[0] + q[0]) / 2 - cx, my = (p[1] + q[1]) / 2 - cy, len = Math.hypot(mx, my) || 1
    const L = light + ((-mx - my) / len / 1.414) * 15 + (r() - 0.5) * 5
    facets += `<polygon points="${f(peak[0])},${f(peak[1])} ${f(p[0])},${f(p[1])} ${f(q[0])},${f(q[1])}" fill="hsl(${hue} ${sat}% ${f(L)}%)" stroke="#221d18" stroke-opacity=".3" stroke-width="1"/>`
  })
  const edge = pts.map((p) => `${f(p[0])},${f(p[1])}`).join(' ')
  return `<g stroke-linejoin="round">
    <ellipse cx="${f(cx + s * 0.22)}" cy="${f(cy + s * 0.3)}" rx="${f(s * 1.12)}" ry="${f(s * 0.92)}" fill="#000" opacity=".42" filter="url(#soft)"/>
    <polygon points="${edge}" fill="#221d18" stroke="#221d18" stroke-width="${f(Math.max(2.5, s * 0.1))}"/>
    ${facets}
  </g>`
}

// Loose stones.
export const rubble = (x, y, r, n = 5, spread = 0.3) => {
  let s = ''
  for (let i = 0; i < n; i++) {
    const cx = px(x) + (r() - 0.5) * 2 * px(spread), cy = px(y) + (r() - 0.5) * 2 * px(spread), size = 3.5 + r() * 6.5, k = 5 + Math.floor(r() * 2), turn = r() * TAU
    const pts = Array.from({ length: k }, (_, j) => { const a = turn + (j / k) * TAU, d = size * (0.7 + r() * 0.5); return `${f(cx + Math.cos(a) * d)},${f(cy + Math.sin(a) * d)}` }).join(' ')
    s += `<polygon points="${pts}" transform="translate(2 3)" fill="#000" opacity=".35"/><polygon points="${pts}" fill="hsl(28 7% ${f(40 + r() * 18)}%)" stroke="#16130f" stroke-width="1.6" stroke-linejoin="round"/>`
  }
  return `<g>${s}</g>`
}

// ---- Stonework ------------------------------------------------------------

// Dressed stone laid in courses, seen from above.
const blocks = (x, y, w, h, r, { course = 0.5, hue = 30, sat = 7, light = 46, vertical = false } = {}) => {
  const X = px(x), Y = px(y), rows = Math.max(1, Math.round((vertical ? w : h) / course)), across = px(vertical ? w : h) / rows, length = px(vertical ? h : w)
  let s = '', shine = ''
  for (let j = 0; j < rows; j++) {
    let from = -r() * CELL * 0.5
    while (from < length) {
      const len = CELL * (0.42 + r() * 0.5), a = Math.max(0, from), b = Math.min(length, from + len)
      if (b - a > 7) {
        const [bx, by, bw, bh] = vertical ? [X + j * across, Y + a, across, b - a] : [X + a, Y + j * across, b - a, across]
        s += `<rect x="${f(bx + 1.5)}" y="${f(by + 1.5)}" width="${f(bw - 3)}" height="${f(bh - 3)}" rx="3" fill="hsl(${f(hue + (r() - 0.5) * 10)} ${f(sat + r() * 5)}% ${f(light + (r() - 0.5) * 15)}%)"/>`
        shine += `M${f(bx + 3)} ${f(by + bh - 3.5)} V${f(by + 3)} H${f(bx + bw - 3.5)}`
      }
      from += len
    }
  }
  return `${s}<path d="${shine}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="2"/>`
}

// A block of masonry seen from above: a chimney stack, a length of wall.
export const masonry = (x, y, w, h, r, options = {}) => `<g>
  <rect x="${px(x) + 8}" y="${px(y) + 12}" width="${px(w)}" height="${px(h)}" rx="5" fill="#000" opacity=".45" filter="url(#soft)"/>
  <rect x="${px(x)}" y="${px(y)}" width="${px(w)}" height="${px(h)}" rx="5" fill="#2b2622" stroke="#15120f" stroke-width="5"/>
  ${blocks(x, y, w, h, r, { vertical: h > w, ...options })}
  <rect x="${px(x)}" y="${px(y)}" width="${px(w)}" height="${px(h)}" rx="5" fill="none" stroke="#15120f" stroke-width="5"/>
</g>`

// The top of a castle wall: a walk between parapets, with merlons on the
// sides named ('n', 's', 'e', 'w').
export const rampart = (x, y, w, h, r, { merlons = 'ns', lip = 0.27, shadow = true, light = 44 } = {}) => {
  let teeth = '', lips = ''
  const row = (mx, my, len, across) => {
    const [lw, lh] = across ? [len, lip] : [lip, len]
    lips += `<rect x="${px(mx)}" y="${px(my)}" width="${px(lw)}" height="${px(lh)}" fill="#6a635a" stroke="#191512" stroke-width="2"/>`
    const unit = 0.44, gap = 0.22, count = Math.max(1, Math.floor((len + gap) / (unit + gap))), pad = (len - (count * unit + (count - 1) * gap)) / 2
    for (let i = 0; i < count; i++) {
      const o = pad + i * (unit + gap), [ax, ay, aw, ah] = across ? [mx + o, my, unit, lip] : [mx, my + o, lip, unit]
      teeth += `<rect x="${px(ax) + 3}" y="${px(ay) + 4}" width="${px(aw)}" height="${px(ah)}" rx="2" fill="#000" opacity=".5"/>
        <rect x="${px(ax)}" y="${px(ay)}" width="${px(aw)}" height="${px(ah)}" rx="2" fill="hsl(${f(30 + r() * 8)} 9% ${f(58 + r() * 10)}%)" stroke="#191512" stroke-width="2.5"/>
        <path d="M${px(ax) + 2.5} ${px(ay + ah) - 3} V${px(ay) + 2.5} H${px(ax + aw) - 3}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.5"/>`
    }
  }
  if (merlons.includes('n')) row(x, y, w, true)
  if (merlons.includes('s')) row(x, y + h - lip, w, true)
  if (merlons.includes('w')) row(x, y, h, false)
  if (merlons.includes('e')) row(x + w - lip, y, h, false)
  return `<g>
    ${shadow ? `<rect x="${px(x) + 12}" y="${px(y) + 17}" width="${px(w)}" height="${px(h)}" rx="4" fill="#000" opacity=".5" filter="url(#soft)"/>` : ''}
    <rect x="${px(x)}" y="${px(y)}" width="${px(w)}" height="${px(h)}" rx="4" fill="#2b2622" stroke="#12100d" stroke-width="5"/>
    ${blocks(x, y, w, h, r, { vertical: h > w, light })}
    ${lips}${teeth}
    <rect x="${px(x)}" y="${px(y)}" width="${px(w)}" height="${px(h)}" rx="4" fill="none" stroke="#12100d" stroke-width="5"/>
  </g>`
}

// A pennant on its pole, streaming to the right.
export const pennant = (x, y, color = '#b9362c', turn = 18, length = 1.5) => {
  const L = px(length), [dx, dy] = cast(turn, 12, 17)
  const cloth = `M0 -11 Q${f(L * 0.3)} -19 ${f(L * 0.56)} -9 T${L} -5 L${f(L * 0.84)} 0 L${L} 6 Q${f(L * 0.7)} 2 ${f(L * 0.5)} 10 T0 11 Z`
  return at(x, y, turn, `
    <path d="${cloth}" transform="translate(${dx} ${dy})" fill="#000" opacity=".35" filter="url(#soft)"/>
    <path d="${cloth}" fill="${color}" stroke="#1a0f0c" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M4 0 Q${f(L * 0.3)} -7 ${f(L * 0.55)} 1 T${f(L * 0.82)} 0" fill="none" stroke="#f1d44a" stroke-width="3" opacity=".9"/>
    <circle r="6.5" fill="#3b2814" stroke="#150d06" stroke-width="2.5"/><circle cx="-1.5" cy="-1.5" r="2.2" fill="#c9a66b"/>`)
}

// A tower's top: a paved platform inside a ring of merlons, with a hatch and a flag.
export const tower = (x, y, w, h, r, { flag = '#b9362c', flagTurn = 18, flagAt = 0.36, hatch = true } = {}) => `<g>
  <rect x="${px(x) + 18}" y="${px(y) + 26}" width="${px(w)}" height="${px(h)}" rx="6" fill="#000" opacity=".55" filter="url(#soft)"/>
  ${rampart(x, y, w, h, r, { merlons: 'nsew', lip: 0.3, shadow: false, light: 50 })}
  <rect x="${px(x + 0.3) + 3}" y="${px(y + 0.3) + 3}" width="${px(w - 0.6) - 6}" height="${px(h - 0.6) - 6}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="7"/>
  ${hatch ? `<g transform="translate(${px(x + w / 2 - 0.45)} ${px(y + h * (flagAt < 0.5 ? 0.64 : 0.3))})">
    <rect x="-17" y="-17" width="34" height="34" rx="3" fill="#6f4a26" stroke="#20140a" stroke-width="3"/>
    <path d="M-17 -6 H17 M-17 6 H17" stroke="#3b2814" stroke-width="1.6"/><circle cx="9" r="3.2" fill="none" stroke="#1a1a1c" stroke-width="2"/>
  </g>` : ''}
  ${flag ? pennant(x + w / 2 + 0.2, y + h * flagAt, flag, flagTurn) : ''}
</g>`

// Cobbles packed into a box.
export const cobbles = (x, y, w, h, r, { size = 0.3, hue = 32, light = 45 } = {}) => {
  const nx = Math.round(w / size), ny = Math.round(h / size), sx = px(w) / nx, sy = px(h) / ny
  let s = ''
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const cx = px(x) + (i + 0.5 + (j % 2 ? 0.5 : 0)) * sx, cy = px(y) + (j + 0.5) * sy
    if (cx > px(x + w) - sx * 0.3) continue
    s += `<ellipse cx="${f(cx + (r() - 0.5) * 3)}" cy="${f(cy + (r() - 0.5) * 3)}" rx="${f(sx * (0.42 + r() * 0.07))}" ry="${f(sy * (0.4 + r() * 0.07))}" fill="hsl(${f(hue + (r() - 0.5) * 12)} ${f(6 + r() * 6)}% ${f(light + (r() - 0.5) * 16)}%)" stroke="#1d1915" stroke-width="1.5"/>`
  }
  return `<g><rect x="${px(x)}" y="${px(y)}" width="${px(w)}" height="${px(h)}" fill="#2b2622"/>${s}</g>`
}

// ---- Wild places ----------------------------------------------------------

// A great nest of sticks with eggs in it, and what the birds have dropped round it.
export const nest = (x, y, radius, r) => {
  const R = px(radius)
  let twigs = '', lining = '', eggs = ''
  for (const [ring, count, width] of [[1.18, 30, 7], [0.98, 34, 6], [0.8, 26, 5]]) for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + r() * 0.3, d = R * ring * (0.9 + r() * 0.2), len = R * (0.34 + r() * 0.3), turn = a + Math.PI / 2 + (r() - 0.5) * 0.7
    const tx = Math.cos(a) * d, ty = Math.sin(a) * d
    const line = `M${f(tx - Math.cos(turn) * len)} ${f(ty - Math.sin(turn) * len)} L${f(tx + Math.cos(turn) * len)} ${f(ty + Math.sin(turn) * len)}`
    twigs += `<path d="${line}" stroke="#1c120a" stroke-width="${width + 2.5}" stroke-linecap="round"/><path d="${line}" stroke="hsl(${f(26 + r() * 10)} ${f(30 + r() * 20)}% ${f(24 + r() * 20)}%)" stroke-width="${width}" stroke-linecap="round"/>`
  }
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.62; lining += `<path d="M${f(Math.cos(a) * d)} ${f(Math.sin(a) * d)} l${f((r() - 0.5) * 16)} ${f((r() - 0.5) * 16)}" stroke="${r() < 0.5 ? '#cdbf9a' : '#8a7a58'}" stroke-width="2" stroke-linecap="round" opacity=".7"/>` }
  for (const [ex, ey, turn] of [[-0.24, -0.1, -20], [0.2, -0.18, 25], [0.02, 0.24, 80]]) {
    let specks = ''
    for (let i = 0; i < 6; i++) specks += dot((r() - 0.5) * 18, (r() - 0.5) * 24, 1 + r() * 1.2, 'fill="#7a6a4a" opacity=".7"')
    eggs += `<g transform="translate(${f(ex * R)} ${f(ey * R)}) rotate(${turn})"><ellipse cx="3" cy="5" rx="15" ry="19" fill="#000" opacity=".4"/><ellipse rx="15" ry="19" fill="#ece4cf" stroke="#4a4232" stroke-width="2"/>${specks}<ellipse cx="-5" cy="-7" rx="4" ry="6" fill="#fff" opacity=".5"/></g>`
  }
  return at(x, y, 0, `
    <ellipse cx="${f(R * 0.2)}" cy="${f(R * 0.28)}" rx="${f(R * 1.5)}" ry="${f(R * 1.42)}" fill="#000" opacity=".42" filter="url(#soft)"/>
    <circle r="${f(R * 0.92)}" fill="#33261a"/>${twigs}
    <circle r="${f(R * 0.66)}" fill="#4a3a26" stroke="#1c120a" stroke-width="2"/>${lining}${eggs}`)
}

export const feather = (x, y, turn = 0, color = '#d8d2c4') => at(x, y, turn, `
  <path d="M-14 0 Q0 -9 16 0 Q0 7 -14 0 Z" fill="${color}" stroke="#2a2622" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M-20 0 H15" stroke="#2a2622" stroke-width="1.4"/><path d="M-6 -3 l4 3 M0 -4 l4 4 M6 -3 l3 3 M-6 3 l4 -3 M1 3.5 l3 -3.5" stroke="#2a2622" stroke-width=".8" opacity=".5"/>`)

// A patch of old snow.
export const snow = (x, y, w, h, r) => {
  const pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU; return [px(x) + Math.cos(a) * px(w) * (0.7 + r() * 0.45), px(y) + Math.sin(a) * px(h) * (0.7 + r() * 0.45)] })
  const d = curve(pts, true), inner = curve(pts.map(([sx, sy]) => [px(x) + (sx - px(x)) * 0.72 - 3, px(y) + (sy - px(y)) * 0.72 - 3]), true)
  return `<g><path d="${d}" transform="translate(5 7)" fill="#3c4758" opacity=".45" filter="url(#blur2)"/><path d="${d}" fill="#e3e9f0" stroke="#aab6c6" stroke-width="2"/><path d="${inner}" fill="#fff" opacity=".85" filter="url(#blur2)"/></g>`
}

// The edge of the world: a cliff along `edge` (points in cells, top to
// bottom), with everything to the right of it far below.
export const cliff = (edge, cols, rows, r) => {
  // The edge, broken up so that it is ragged rock and not a ruled line.
  const ragged = []
  edge.forEach(([x, y], i) => {
    ragged.push([x, y])
    const next = edge[i + 1]
    if (next) for (let k = 1; k < 4; k++) ragged.push([x + ((next[0] - x) * k) / 4 + (r() - 0.5) * 0.42, y + ((next[1] - y) * k) / 4 + (r() - 0.5) * 0.3])
  })
  const down = (shift) => `M${ragged.map(([x, y]) => `${px(x + shift)} ${px(y)}`).join(' L')} L${px(cols + 1)} ${px(rows + 1)} L${px(cols + 1)} ${px(-1)} Z`
  const lip = `M${ragged.map(([x, y]) => `${px(x)} ${px(y)}`).join(' L')}`
  const id = idOf('cliff', down(0))
  let hatch = '', clouds = '', far = ''
  for (const [x, y] of along(ragged, 0.16)) hatch += `M${f(px(x) + 3)} ${f(px(y))} l${f(14 + r() * 26)} ${f(8 + r() * 12)}`
  for (let i = 0; i < 9; i++) clouds += `<ellipse cx="${f(px(cols - 1.6 + r() * 1.8))}" cy="${f(px(r() * rows))}" rx="${f(60 + r() * 90)}" ry="${f(26 + r() * 30)}" fill="#dfe8f2" opacity="${f(0.1 + r() * 0.14)}"/>`
  const river = curve(inPx([[cols - 0.6, -0.5], [cols - 1.4, 2.5], [cols - 0.5, 5], [cols - 1.2, 8], [cols - 0.4, 11], [cols - 1.1, 13.5], [cols - 0.5, rows + 0.5]]))
  for (let i = 0; i < 46; i++) far += dot(px(cols - 1.9 + r() * 2.1), px(r() * rows), 5 + r() * 9, 'fill="#1f3a2c" opacity=".5"')
  return `<g>
    <path d="${down(0)}" transform="translate(-10 4)" fill="#000" opacity=".5" filter="url(#softer)"/>
    <clipPath id="${id}"><path d="${down(0)}"/></clipPath>
    <g clip-path="url(#${id})">
      <rect width="100%" height="100%" fill="url(#abyss)"/>
      <g filter="url(#blur2)">${far}<path d="${river}" fill="none" stroke="#6fa8c8" stroke-width="7" opacity=".5"/></g>
      <g filter="url(#softer)">${clouds}</g>
      <path d="${down(0.02)}" fill="#6f6860"/>
      <path d="${hatch}" stroke="#221f1c" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
      <path d="${down(0.5)}" fill="#3c3a40" opacity=".96"/>
      <path d="${down(0.95)}" fill="#26262e" opacity=".9"/>
      <path d="${down(1.4)}" fill="url(#abyss)" opacity=".9"/>
      <g filter="url(#softer)" opacity=".8">${clouds}</g>
    </g>
    <path d="${lip}" fill="none" stroke="#1d1a17" stroke-width="5" stroke-linejoin="round"/>
    <path d="${lip}" transform="translate(-4 -1)" fill="none" stroke="#d6d0c6" stroke-width="2.5" stroke-linejoin="round" opacity=".5"/>
  </g>`
}

// A road along points, in cells: packed dirt with wheel ruts, stones, and
// grass creeping in at its edges.
export const road = (points, width, r, { fill = '#a58a62', edge = '#6f5a3c', ruts = true, verge = true } = {}) => {
  const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x)} ${px(y)}`).join(' ')
  const steps = along(points, 0.2), side = (k) => curve(steps.filter((_, i) => i % 4 === 0).map(([x, y, a]) => [px(x + Math.cos(a + Math.PI / 2) * k), px(y + Math.sin(a + Math.PI / 2) * k)]))
  let stones = '', tufts = ''
  for (const [x, y, a] of steps) {
    if (r() < 0.5) {
      const k = (r() - 0.5) * width * 0.9, sx = px(x + Math.cos(a + Math.PI / 2) * k), sy = px(y + Math.sin(a + Math.PI / 2) * k), size = 1.6 + r() * 3.4
      stones += `<ellipse cx="${f(sx + 1.5)}" cy="${f(sy + 2)}" rx="${f(size)}" ry="${f(size * 0.75)}" fill="#000" opacity=".28"/><ellipse cx="${f(sx)}" cy="${f(sy)}" rx="${f(size)}" ry="${f(size * 0.75)}" fill="hsl(34 ${f(10 + r() * 10)}% ${f(48 + r() * 22)}%)" stroke="#3a2f20" stroke-width=".9"/>`
    }
    for (const way of [-1, 1]) if (verge && r() < 0.55) {
      const k = way * (width / 2 + (r() - 0.35) * 0.16), tx = px(x + Math.cos(a + Math.PI / 2) * k), ty = px(y + Math.sin(a + Math.PI / 2) * k), tone = `hsl(${f(88 + r() * 28)} 40% ${f(22 + r() * 14)}%)`
      for (let b = -1; b <= 1; b++) tufts += `<path d="M${f(tx + b * 2)} ${f(ty)} l${f(b * 3 + (r() - 0.5) * 2)} ${f(-6 - r() * 6)}" stroke="${tone}" stroke-width="1.8" stroke-linecap="round"/>`
    }
  }
  return `<g>
    <g filter="url(#soft)" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".28">${whole}<path d="${d}" stroke="#3d3320" stroke-width="${px(width) + 44}"/></g>
    <g filter="url(#rough)" fill="none" stroke-linecap="round" stroke-linejoin="round">${whole}
      <path d="${d}" stroke="${edge}" stroke-width="${px(width) + 14}"/>
      <path d="${d}" stroke="${fill}" stroke-width="${px(width)}"/>
    </g>
    <g filter="url(#soft)" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".45">${whole}<path d="${d}" stroke="#c7ac80" stroke-width="${f(px(width) * 0.34)}"/></g>
    ${ruts ? `<g fill="none" stroke-linecap="round" opacity=".42" filter="url(#blur2)">${whole}${[-0.21, 0.21].map((k) => `<path d="${side(width * k)}" stroke="#6b5636" stroke-width="9"/>`).join('')}</g>` : ''}
    ${stones}${tufts}
  </g>`
}

// A pond or pool with a smooth bank through `points` (in cells). murk is how much of
// the bog there is in it, from 0 to 1.
export const water = (points, r, { bank = '#b9ad86', rushes = 0, pads = 0, rocks = 0, murk = 0 } = {}) => {
  const pts = inPx(points), d = curve(pts, true), n = pts.length, id = idOf('pond', d)
  const cx = pts.reduce((sum, p) => sum + p[0], 0) / n, cy = pts.reduce((sum, p) => sum + p[1], 0) / n
  const inner = (k) => curve(pts.map(([x, y]) => [cx + (x - cx) * k + 3, cy + (y - cy) * k + 5]), true)
  const within = (k) => { const [x, y] = pts[Math.floor(r() * n)], t = r() * k; return [cx + (x - cx) * t, cy + (y - cy) * t] }
  let ripples = '', growth = ''
  for (let i = 0; i < 9; i++) { const [x, y] = within(0.8); ripples += `<path d="M${f(x - 14)} ${f(y)} q7 -5 14 0 t14 0" fill="none" stroke="#e3f4f2" stroke-width="1.8" stroke-linecap="round" opacity="${f(0.2 + r() * 0.25)}"/>` }
  for (let i = 0; i < pads; i++) {
    const [x, y] = within(0.75), size = 7 + r() * 5, turn = r() * 360
    growth += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})"><path d="M0 0 L${f(size)} -3 A${f(size)} ${f(size)} 0 1 0 ${f(size)} 3 Z" fill="hsl(${f(110 + r() * 20)} 40% ${f(30 + r() * 10)}%)" stroke="#14300e" stroke-width="1.4" stroke-linejoin="round"/>${r() < 0.4 ? dot(-2, 0, 3, 'fill="#f3d7e2" stroke="#7a4a5a" stroke-width="1"') : ''}</g>`
  }
  for (let i = 0; i < rushes; i++) { const [x, y] = pts[Math.floor(r() * n)]; growth += reeds((cx + (x - cx) * 0.93) / CELL + (r() - 0.5) * 0.5, (cy + (y - cy) * 0.93) / CELL + (r() - 0.5) * 0.5, r) }
  for (let i = 0; i < rocks; i++) { const [x, y] = pts[Math.floor(r() * n)]; growth += boulder((cx + (x - cx) * 1.02) / CELL + (r() - 0.5) * 0.4, (cy + (y - cy) * 1.02) / CELL + (r() - 0.5) * 0.4, 0.1 + r() * 0.12, r) }
  return `<g>
    <clipPath id="${id}"><path d="${d}"/></clipPath>
    <path d="${d}" fill="none" stroke="#2c2618" stroke-width="34" opacity=".35" filter="url(#soft)"/>
    <g filter="url(#ink)"><path d="${d}" fill="#2f7f88" stroke="${bank}" stroke-width="11" stroke-linejoin="round"/></g>
    <g clip-path="url(#${id})">
      <path d="${inner(0.84)}" fill="#26707e"/>
      <path d="${inner(0.62)}" fill="#1c586a" filter="url(#soft)"/>
      <path d="${inner(0.36)}" fill="#123f52" filter="url(#softer)"/>
      ${murk ? `<path d="${d}" fill="#3c421c" opacity="${murk}"/>` : ''}<rect width="100%" height="100%" filter="url(#glints)" opacity="${murk ? f(0.5 - murk * 0.4) : '.5'}"/>
      ${ripples}
      <path d="${d}" fill="none" stroke="#0b2f38" stroke-width="30" opacity=".45" filter="url(#soft)"/>
      <path d="${d}" transform="translate(4 5)" fill="none" stroke="#e8f6f2" stroke-width="2.5" opacity=".3"/>
    </g>
    ${growth}
  </g>`
}

// A brook along points (in cells).
export const stream = (points, width = 0.3, { bank = '#9a948a' } = {}) => {
  const d = curve(inPx(points))
  return `<g fill="none" stroke-linecap="round">
    <g filter="url(#soft)" opacity=".35">${whole}<path d="${d}" stroke="#2c2618" stroke-width="${px(width) + 26}"/></g>
    <g filter="url(#ink)">${whole}<path d="${d}" stroke="${bank}" stroke-width="${px(width) + 10}"/><path d="${d}" stroke="#2f7f88" stroke-width="${px(width)}"/></g>
    <path d="${d}" stroke="#1c586a" stroke-width="${f(px(width) * 0.45)}" opacity=".8"/>
    <path d="${d}" stroke="#e3f4f2" stroke-width="1.8" stroke-dasharray="10 22" opacity=".45"/>
  </g>`
}

// The arena's stands: tiers of stone benches round an oval of sand, with a
// crowd on them. cx, cy, rx, ry are the oval of the arena's wall, in cells.
export function stands({ cols, rows, cx, cy, rx, ry, r, gates = [], box = null, keepClear = [] }) {
  const W = px(cols), H = px(rows), X = px(cx), Y = px(cy)
  const oval = (grow, attrs) => `<ellipse cx="${X}" cy="${Y}" rx="${px(rx + grow)}" ry="${px(ry + grow)}" ${attrs}/>`
  const hole = `M0 0 H${W} V${H} H0 Z M${px(cx - rx)} ${Y} a${px(rx)} ${px(ry)} 0 1 0 ${px(rx * 2)} 0 a${px(rx)} ${px(ry)} 0 1 0 ${px(-rx * 2)} 0 Z`
  const id = idOf('stands', hole)
  const tier = 0.62, tiers = 9, aisles = [28, 62, 118, 152, 208, 242, 298, 332]
  let rings = '', steps = '', crowd = ''
  for (let k = tiers - 1; k >= 0; k--) {
    const mid = 0.3 + (k + 0.5) * tier
    rings += oval(mid, `fill="none" stroke="hsl(32 8% ${f(44 - k * 1.6)}%)" stroke-width="${px(tier) + 1}"`)
      + oval(mid - tier / 2, 'fill="none" stroke="#17130f" stroke-width="3.5" opacity=".7"')
      + oval(mid - tier / 2 + 0.07, 'fill="none" stroke="#fff" stroke-width="1.5" opacity=".14"')
  }
  const reach = Math.hypot(cols, rows)
  for (const deg of aisles) {
    const a = (deg * Math.PI) / 180, ex = Math.cos(a), ey = Math.sin(a), k = 1 / Math.hypot(ex / rx, ey / ry)
    const from = `${f(X + px(ex * (k + 0.3)))} ${f(Y + px(ey * (k + 0.3)))}`, to = `${f(X + px(ex * (k + reach)))} ${f(Y + px(ey * (k + reach)))}`
    steps += `<path d="M${from} L${to}" stroke="#17130f" stroke-width="30"/><path d="M${from} L${to}" stroke="#8a8274" stroke-width="23"/><path d="M${from} L${to}" stroke="#3a352f" stroke-width="23" stroke-dasharray="2.5 9" opacity=".7"/>`
  }
  const clear = (x, y) => keepClear.some(([bx, by, bw, bh]) => x > bx && x < bx + bw && y > by && y < by + bh)
  // The crowd, at the scale of everything else on the map (a little over half
  // a cell across the shoulders), one to a seat, each facing the sand.
  const cloth = ['#8a2a22', '#2f4f6b', '#3f6b3a', '#a8843a', '#d8cdb4', '#6b4a2a', '#5a3a6b', '#b9552c', '#4a4a4a', '#c9b98a']
  const heads = ['#2a1c12', '#4a2f1a', '#6b4a2a', '#8a6a3a', '#c9b98a', '#b9b6ae', '#1a1512', '#7a2f1c', '#e2b88f', '#c99a70', '#6b7c8a', '#5a3a1c']
  const skin = ['#e2b88f', '#c99a70', '#8a5f3c', '#f0cba6']
  const onSteps = (x, y) => aisles.some((deg) => {
    const t = (deg * Math.PI) / 180, ex = Math.cos(t), ey = Math.sin(t)
    return (x - cx) * ex + (y - cy) * ey > 0 && Math.abs((x - cx) * ey - (y - cy) * ex) < 0.56
  })
  for (let k = 0; k < tiers; k++) {
    const grow = 0.3 + (k + 0.56) * tier, A = rx + grow, B = ry + grow
    for (let a = r() * 0.1; a < TAU; a += (0.74 + r() * 0.26) / Math.hypot(A * Math.sin(a), B * Math.cos(a))) {
      const x = cx + Math.cos(a) * A, y = cy + Math.sin(a) * B
      if (x < -0.3 || y < -0.3 || x > cols + 0.3 || y > rows + 0.3 || clear(x, y) || onSteps(x, y) || r() < 0.14) continue
      const facing = (Math.atan2(-Math.sin(a) / B, -Math.cos(a) / A) * 360) / TAU + 90 + (r() - 0.5) * 18
      const [sx, sy] = cast(facing, 3.5, 5), wear = pick(r, cloth), hand = pick(r, skin)
      const arms = r() < 0.16 ? `<path d="M-15 -2 V-14 M15 -2 V-14" stroke="#17130f" stroke-width="9" stroke-linecap="round"/><path d="M-15 -2 V-14 M15 -2 V-14" stroke="${wear}" stroke-width="5.5" stroke-linecap="round"/><circle cx="-15" cy="-17" r="4.2" fill="${hand}" stroke="#17130f" stroke-width="1.6"/><circle cx="15" cy="-17" r="4.2" fill="${hand}" stroke="#17130f" stroke-width="1.6"/>` : ''
      crowd += `<g transform="translate(${px(x)} ${px(y)}) rotate(${f(facing)})"><ellipse cx="${sx}" cy="${sy}" rx="19" ry="10.5" fill="#000" opacity=".35"/>${arms}<ellipse rx="19" ry="10.5" fill="${wear}" stroke="#17130f" stroke-width="2.2"/><path d="M-12 -4.5 Q0 -9.5 12 -4.5" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2.2" stroke-linecap="round"/><circle cy="-3" r="8.2" fill="${pick(r, heads)}" stroke="#17130f" stroke-width="1.8"/><path d="M-4.4 -6.6 A6 6 0 0 1 0.8 -9.2" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.8" stroke-linecap="round"/></g>`
    }
  }
  let ways = '', mouths = ''
  for (const [gx, gy, gw, gh] of gates) {
    const left = gx < cx, bars = []
    for (let i = 0; i <= 6; i++) bars.push(gy + 0.12 + ((gh - 0.24) * i) / 6)
    const wallX = left ? gx + gw : gx
    ways += `<rect x="${px(gx)}" y="${px(gy)}" width="${px(gw)}" height="${px(gh)}" fill="#1f1a15"/>
      ${cobbles(gx, gy, gw, gh, r, { size: 0.26, light: 26 })}
      <rect x="${px(gx)}" y="${px(gy)}" width="${px(gw)}" height="${px(gh)}" fill="#000" opacity=".4"/>
      <path d="M${px(gx)} ${px(gy)} H${px(gx + gw)} M${px(gx)} ${px(gy + gh)} H${px(gx + gw)}" stroke="#17130f" stroke-width="12"/><path d="M${px(gx)} ${px(gy)} H${px(gx + gw)} M${px(gx)} ${px(gy + gh)} H${px(gx + gw)}" stroke="#8d8372" stroke-width="6" stroke-dasharray="24 3"/>
`
    mouths += `<rect x="${px(wallX - 0.4)}" y="${px(gy + 0.1)}" width="${px(0.8)}" height="${px(gh - 0.2)}" fill="#54452f"/>
      <rect x="${px(wallX - 0.4)}" y="${px(gy + 0.1)}" width="${px(0.8)}" height="${px(gh - 0.2)}" fill="#000" opacity=".3"/>
      <path d="M${px(wallX)} ${px(gy + 0.1)} V${px(gy + gh - 0.1)}" stroke="#0c0a08" stroke-width="9"/>
      ${bars.map((by) => dot(px(wallX), px(by), 4.4, 'fill="#4a4e58" stroke="#0c0a08" stroke-width="1.6"')).join('')}
      ${[gy - 0.14, gy + gh - 0.16].map((jy) => `<rect x="${px(wallX - 0.42)}" y="${px(jy)}" width="${px(0.84)}" height="${px(0.3)}" rx="3" fill="#a59b88" stroke="#17130f" stroke-width="3"/>`).join('')}`
  }
  let seat = ''
  if (box) {
    const [bx, by, bw, bh] = box
    let stripes = ''
    for (let i = 0; i < 8; i++) stripes += `<rect x="${f(px(bx) + (px(bw) * i) / 8)}" y="${px(by)}" width="${f(px(bw) / 8 + 0.5)}" height="${px(bh)}" fill="${i % 2 ? '#e6dcc4' : '#8a2a22'}"/>`
    seat = `<g>
      <rect x="${px(bx) + 8}" y="${px(by) + 10}" width="${px(bw)}" height="${px(bh)}" rx="4" fill="#000" opacity=".5" filter="url(#soft)"/>
      ${stripes}
      <rect x="${px(bx)}" y="${px(by)}" width="${px(bw)}" height="${px(bh)}" rx="3" fill="none" stroke="#17130f" stroke-width="4"/>
      <path d="M${px(bx)} ${px(by) + 9} H${px(bx + bw)}" stroke="#c9a03a" stroke-width="5"/><path d="M${px(bx)} ${px(by) + 9} H${px(bx + bw)}" stroke="#17130f" stroke-width="1.4" stroke-dasharray="2 12"/>
      ${[0.12, 0.5, 0.88].map((k) => dot(px(bx + bw * k), px(by) + 9, 6, 'fill="#c9a03a" stroke="#17130f" stroke-width="2"')).join('')}
    </g>`
  }
  return `<g>
    <path fill-rule="evenodd" d="${hole}" fill="#4b453d"/>
    <clipPath id="${id}"><path clip-rule="evenodd" d="${hole}"/></clipPath>
    <g clip-path="url(#${id})">
      ${rings}
      <g stroke-linecap="butt">${steps}</g>
      <path d="${hole}" fill-rule="evenodd" filter="url(#grain)" opacity=".45"/>
      ${crowd}
      ${ways}
    </g>
    ${seat}
    ${oval(-0.5, 'fill="none" stroke="#000" stroke-width="46" opacity=".22" filter="url(#soft)"')}
    <g filter="url(#ink)">${oval(0.1, 'fill="none" stroke="#17130f" stroke-width="24"')}${oval(0.1, 'fill="none" stroke="#9a907e" stroke-width="15" stroke-dasharray="30 3"')}${oval(0.03, 'fill="none" stroke="#fff" stroke-width="2" opacity=".25"')}</g>
    ${mouths}
  </g>`
}

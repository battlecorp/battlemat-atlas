import { px, f, TAU, pick, dot, at, cast } from './drawing.mjs'
import { masonry, cobbles } from './terrain.mjs'

// ---- Wooden things --------------------------------------------------------

export const crate = (x, y, size = 0.8, turn = 0) => {
  const s = px(size), h = s / 2, [dx, dy] = cast(turn, 5, 7)
  return at(x + 0.5, y + 0.5, turn, `
    <rect x="${f(-h + +dx)}" y="${f(-h + +dy)}" width="${f(s)}" height="${f(s)}" rx="3" fill="#000" opacity=".45" filter="url(#soft)"/>
    <rect x="${f(-h)}" y="${f(-h)}" width="${f(s)}" height="${f(s)}" rx="3" fill="#8a6236" stroke="#1f140a" stroke-width="3"/>
    <g stroke="#5e4022" stroke-width="1.6">${[1, 2, 3].map((i) => `<path d="M${f(-h + (s * i) / 4)} ${f(-h + 3)} V${f(h - 3)}"/>`).join('')}</g>
    <path d="M${f(-h + 6)} ${f(-h + 6)} L${f(h - 6)} ${f(h - 6)}" stroke="#4d3419" stroke-width="7"/><path d="M${f(-h + 6)} ${f(-h + 6)} L${f(h - 6)} ${f(h - 6)}" stroke="#a37a47" stroke-width="3.5"/>
    <rect x="${f(-h + 3.5)}" y="${f(-h + 3.5)}" width="${f(s - 7)}" height="${f(s - 7)}" fill="none" stroke="#4d3419" stroke-width="7"/>
    <rect x="${f(-h + 3.5)}" y="${f(-h + 3.5)}" width="${f(s - 7)}" height="${f(s - 7)}" fill="none" stroke="#a37a47" stroke-width="3.5"/>
    <g fill="#1f140a">${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => dot(a * (h - 5.5), b * (h - 5.5), 1.7)).join('')}</g>`)
}

// A barrel standing on its end.
export const barrel = (x, y, size = 0.36) => {
  const R = px(size)
  let staves = ''
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; staves += `M${f(Math.cos(a) * R * 0.72)} ${f(Math.sin(a) * R * 0.72)} L${f(Math.cos(a) * R)} ${f(Math.sin(a) * R)}` }
  return at(x + 0.5, y + 0.5, 0, `
    <circle cx="5" cy="7" r="${R}" fill="#000" opacity=".45" filter="url(#soft)"/>
    <circle r="${R}" fill="#7a5228" stroke="#1f140a" stroke-width="3"/>
    <path d="${staves}" stroke="#3b2814" stroke-width="1.5"/>
    <circle r="${f(R * 0.86)}" fill="none" stroke="#26262a" stroke-width="3"/>
    <circle r="${f(R * 0.7)}" fill="#9a6c3a" stroke="#3b2814" stroke-width="2"/>
    <path d="M${f(-R * 0.62)} ${f(-R * 0.26)} H${f(R * 0.62)} M${f(-R * 0.64)} ${f(R * 0.22)} H${f(R * 0.64)}" stroke="#6a4824" stroke-width="1.4"/>
    <circle cx="${f(R * 0.3)}" cy="${f(-R * 0.02)}" r="2.8" fill="#3b2814"/>
    <path d="M${f(-R * 0.5)} ${f(-R * 0.3)} A${f(R * 0.6)} ${f(R * 0.6)} 0 0 1 ${f(-R * 0.1)} ${f(-R * 0.58)}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2.5" stroke-linecap="round"/>`)
}

// A cask on its side, with a tap.
export const keg = (x, y, turn = 0) => {
  const [dx, dy] = cast(turn, 5, 7)
  return at(x + 0.5, y + 0.5, turn, `
    <rect x="${f(-24 + +dx)}" y="${f(-28 + +dy)}" width="48" height="56" rx="13" fill="#000" opacity=".45" filter="url(#soft)"/>
    <rect x="-24" y="-28" width="48" height="56" rx="13" fill="#7a5228" stroke="#1f140a" stroke-width="3"/>
    <path d="M-12 -27 V27 M0 -28 V28 M12 -27 V27" stroke="#4a3018" stroke-width="1.5"/>
    <path d="M-24 -14 H24 M-24 14 H24" stroke="#26262a" stroke-width="4.5"/>
    <path d="M-17 -22 V20" stroke="#fff" stroke-opacity=".2" stroke-width="3" stroke-linecap="round"/>
    <rect x="-3.5" y="26" width="7" height="9" rx="1.5" fill="#c9a03a" stroke="#1f140a" stroke-width="1.5"/>`)
}

export const chest = (x, y, turn = 0, { open = false } = {}) => {
  const [dx, dy] = cast(turn, 6, 8)
  if (open) return at(x + 0.5, y + 0.5, turn, `
    <rect x="${f(-31 + +dx)}" y="${f(-35 + +dy)}" width="62" height="58" rx="7" fill="#000" opacity=".45" filter="url(#soft)"/>
    <rect x="-31" y="-37" width="62" height="16" rx="4" fill="#5a3819" stroke="#150d06" stroke-width="3.5"/>
    <path d="M-15 -37 V-21 M15 -37 V-21" stroke="#c9a03a" stroke-width="5.5"/>
    <rect x="-31" y="-23" width="62" height="46" rx="7" fill="#6a4421" stroke="#150d06" stroke-width="3.5"/>
    <rect x="-24" y="-16" width="48" height="32" rx="3" fill="#1c1209" stroke="#150d06" stroke-width="2"/>
    <g fill="#e7c65a" stroke="#5a4310" stroke-width="1.2">${[[-14, -6], [-4, -9], [7, -5], [15, -8], [-10, 4], [1, 2], [11, 5], [-17, 9], [-2, 10], [16, 11], [6, 9]].map(([cx, cy]) => dot(cx, cy, 5)).join('')}</g>
    <g fill="#fff" opacity=".8">${[[-5, -10], [10, 4], [-11, 3]].map(([cx, cy]) => dot(cx, cy, 1.4)).join('')}</g>
    ${[-15, 15].map((bx) => `<path d="M${bx} 16 V23" stroke="#c9a03a" stroke-width="5.5"/>`).join('')}`)
  return at(x + 0.5, y + 0.5, turn, `
    <rect x="${f(-31 + +dx)}" y="${f(-23 + +dy)}" width="62" height="46" rx="7" fill="#000" opacity=".45" filter="url(#soft)"/>
    <rect x="-31" y="-23" width="62" height="46" rx="7" fill="#6a4421" stroke="#150d06" stroke-width="3.5"/>
    <path d="M-28 -8 H28 M-28 7 H28" stroke="#4a2e14" stroke-width="1.6"/>
    <path d="M-27.5 19 V-19.5 H27" fill="none" stroke="#d2a565" stroke-opacity=".45" stroke-width="2"/>
    <path d="M-15 -23 V23 M15 -23 V23" stroke="#1a1410" stroke-width="9"/><path d="M-15 -21.5 V21.5 M15 -21.5 V21.5" stroke="#c9a03a" stroke-width="5.5"/>
    <g fill="#7a5c14">${[-15, 15].map((bx) => [-14, 0, 14].map((by) => dot(bx, by, 1.5)).join('')).join('')}</g>
    <rect x="-7" y="9" width="14" height="13" rx="2.5" fill="#e7c65a" stroke="#150d06" stroke-width="2"/><circle cy="14.5" r="2.2" fill="#150d06"/>`)
}

export const table = (x, y, w, h, { wood = '#8a5f34' } = {}) => {
  const X = px(x) + 6, Y = px(y) + 6, W = px(w) - 12, H = px(h) - 12, wide = W >= H, n = Math.max(2, Math.round(Math.min(w, h) * 3))
  let seams = ''
  for (let i = 1; i < n; i++) seams += wide ? `M${X + 4} ${f(Y + (H * i) / n)} H${X + W - 4}` : `M${f(X + (W * i) / n)} ${Y + 4} V${Y + H - 4}`
  return `<g>
    <rect x="${X + 7}" y="${Y + 9}" width="${W}" height="${H}" rx="6" fill="#000" opacity=".42" filter="url(#soft)"/>
    <rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="6" fill="${wood}" stroke="#20140a" stroke-width="3.5"/>
    <path d="${seams}" stroke="#5a3c20" stroke-width="1.8" opacity=".8"/>
    <path d="M${X + 3.5} ${Y + H - 5} V${Y + 3.5} H${X + W - 5}" fill="none" stroke="#e2bd85" stroke-opacity=".4" stroke-width="2"/>
  </g>`
}

export const roundTable = (x, y, radius = 0.85, on = '') => {
  const R = px(radius), chord = (k) => f(Math.sqrt(1 - k * k) * R * 0.94)
  return at(x, y, 0, `
    <circle cx="7" cy="10" r="${R}" fill="#000" opacity=".42" filter="url(#soft)"/>
    <circle r="${R}" fill="#8a5f34" stroke="#20140a" stroke-width="4"/>
    <path d="${[-0.6, -0.2, 0.2, 0.6].map((k) => `M${-chord(k)} ${f(k * R)} H${chord(k)}`).join(' ')}" stroke="#5a3c20" stroke-width="1.8" opacity=".75"/>
    <circle r="${f(R - 5)}" fill="none" stroke="#e2bd85" stroke-opacity=".22" stroke-width="2"/>
    ${on}`)
}

export const stool = (x, y) => at(x, y, 0, `
  <circle cx="3" cy="5" r="${px(0.2)}" fill="#000" opacity=".4" filter="url(#blur2)"/>
  <circle r="${px(0.2)}" fill="#7a5630" stroke="#20140a" stroke-width="3"/><circle r="${px(0.11)}" fill="none" stroke="#5a3c20" stroke-width="1.5"/>`)

// A chair whose back is to the north until it is turned.
export const chair = (x, y, turn = 0) => {
  const [dx, dy] = cast(turn, 4, 6)
  return at(x, y, turn, `
    <rect x="${f(-13 + +dx)}" y="${f(-14 + +dy)}" width="26" height="28" rx="4" fill="#000" opacity=".4" filter="url(#blur2)"/>
    <rect x="-13" y="-10" width="26" height="24" rx="4" fill="#80582f" stroke="#20140a" stroke-width="2.5"/>
    <path d="M-9 -1 H9 M-9 6 H9" stroke="#5a3c20" stroke-width="1.3"/>
    <rect x="-14" y="-16" width="28" height="9" rx="3" fill="#5e4022" stroke="#20140a" stroke-width="2.5"/>`)
}

export const bench = (x, y, w, h) => {
  const W = px(w), H = px(h), wide = W >= H
  return `<g transform="translate(${px(x)} ${px(y)})">
    <rect x="5" y="7" width="${W}" height="${H}" rx="3" fill="#000" opacity=".4" filter="url(#soft)"/>
    <rect width="${W}" height="${H}" rx="3" fill="#7a5630" stroke="#20140a" stroke-width="3"/>
    <path d="${wide ? `M4 ${f(H / 2)} H${W - 4}` : `M${f(W / 2)} 4 V${H - 4}`}" stroke="#5a3c20" stroke-width="1.6"/>
  </g>`
}

// A door in a wall: across a vertical wall line at x, or a horizontal one at y.
// One two cells long has two leaves.
export const door = (x, y, vertical, length = 1) => {
  const L = px(length), leaves = length > 1 ? 2 : 1, leaf = (L - 16) / leaves
  let body = `<rect x="3" y="-9" width="${L - 6}" height="18" rx="4" fill="#000" opacity=".5" filter="url(#blur2)"/>`
  for (let i = 0; i < leaves; i++) {
    const lx = 8 + i * leaf, handle = leaves === 2 ? (i ? lx + 9 : lx + leaf - 9) : lx + leaf - 11
    body += `<rect x="${f(lx)}" y="-7" width="${f(leaf)}" height="14" rx="2" fill="#8a5a2c" stroke="#1c120a" stroke-width="2.5"/>
      <path d="M${f(lx + 3)} -2 H${f(lx + leaf - 3)} M${f(lx + 3)} 2.5 H${f(lx + leaf - 3)}" stroke="#5a3c20" stroke-width="1.2"/>
      <path d="M${f(lx + leaf * 0.2)} -7 V7 M${f(lx + leaf * 0.8)} -7 V7" stroke="#1d1a18" stroke-width="3.2"/>
      ${dot(handle, 0, 2.6, 'fill="#c9a03a" stroke="#1c120a" stroke-width="1.2"')}`
  }
  for (const jx of [0, L - 10]) body += `<rect x="${jx}" y="-12" width="10" height="24" rx="2" fill="#6b655d" stroke="#0f0d0b" stroke-width="2.5"/>`
  return `<g transform="translate(${px(x)} ${px(y)})${vertical ? ' rotate(90)' : ''}">${body}</g>`
}

// A secret door in a horizontal wall line at y: a slab of the wall's own stone.
export const secretDoor = (x, y) =>
  `<rect x="${px(x) + 3}" y="${px(y) - 9}" width="${px(1) - 6}" height="18" rx="3" fill="#3b3742" stroke="#08070a" stroke-width="3"/>
   <path d="M${px(x + 0.5)} ${px(y) - 6} V${px(y) + 6}" stroke="#5a5563" stroke-width="2" opacity=".7"/>`

// One leaf of an iron door, hinged at x,y. `along` is the way it lies when
// shut, in degrees (90: down a wall), and `open` how far it has swung.
export const ironDoor = (x, y, along, open, length = 1) => {
  const L = px(length) - 5, [dx, dy] = cast(along + open, 5, 8)
  let rivets = ''
  for (let i = 0; i < Math.round(length * 5); i++) rivets += dot(12 + (i * (L - 24)) / Math.max(1, Math.round(length * 5) - 1), 0, 2.2, 'fill="#8b909b" stroke="#060607" stroke-width="1"')
  return at(x, y, along + open, `
    <rect x="${f(+dx)}" y="${f(-8 + +dy)}" width="${L}" height="16" rx="2" fill="#000" opacity=".5" filter="url(#soft)"/>
    <rect x="0" y="-8" width="${L}" height="16" rx="2" fill="#2b2d33" stroke="#060607" stroke-width="3"/>
    <path d="M4 -4.5 H${L - 4}" stroke="#6a6f7a" stroke-width="1.6" opacity=".8"/>
    <path d="M${f(L * 0.22)} -8 V8 M${f(L * 0.78)} -8 V8" stroke="#060607" stroke-width="3"/>
    ${rivets}
    <circle r="6.5" fill="#3b3e46" stroke="#060607" stroke-width="2.5"/>`)
}

// Steps in a box, climbing towards `up` ('n', 's', 'e' or 'w'): the higher, the lighter.
export const stairs = (x, y, w, h, up = 'n', { hue = 30, sat = 7 } = {}) => {
  const X = px(x), Y = px(y), W = px(w), H = px(h), across = up === 'n' || up === 's', n = Math.round((across ? h : w) * 4)
  let s = ''
  for (let i = 0; i < n; i++) {
    const t = i / n, k = up === 'n' || up === 'w' ? 1 - t : t, fill = `hsl(${hue} ${sat}% ${f(26 + k * 30)}%)`
    s += across
      ? `<rect x="${X}" y="${f(Y + H * t)}" width="${W}" height="${f(H / n + 0.5)}" fill="${fill}"/><path d="M${X} ${f(Y + H * t)} H${X + W}" stroke="#14110e" stroke-width="2" opacity=".75"/>`
      : `<rect x="${f(X + W * t)}" y="${Y}" width="${f(W / n + 0.5)}" height="${H}" fill="${fill}"/><path d="M${f(X + W * t)} ${Y} V${Y + H}" stroke="#14110e" stroke-width="2" opacity=".75"/>`
  }
  return `<g>${s}<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="none" stroke="#14110e" stroke-width="3.5"/></g>`
}

// A bookcase against a wall, from above: the tops of its books.
export const bookshelf = (x, y, w, h, r) => {
  const W = px(w), H = px(h), wide = W >= H, L = wide ? W : H, D = wide ? H : W
  let books = '', t = 5
  while (t < L - 9) {
    const thick = 5 + r() * 8, deep = D - 10 - r() * 8, fill = pick(r, ['#7a2f2a', '#2f4f6b', '#3f6b3a', '#6b5a2a', '#4a2f5a', '#8a6a3a', '#2a2a2a', '#7b6f58'])
    books += wide ? `<rect x="${f(t)}" y="5" width="${f(thick - 1.2)}" height="${f(deep)}" rx="1" fill="${fill}" stroke="#14100c" stroke-width="1"/>` : `<rect x="5" y="${f(t)}" width="${f(deep)}" height="${f(thick - 1.2)}" rx="1" fill="${fill}" stroke="#14100c" stroke-width="1"/>`
    t += thick
  }
  return `<g transform="translate(${px(x)} ${px(y)})">
    <rect x="6" y="8" width="${W}" height="${H}" rx="3" fill="#000" opacity=".45" filter="url(#soft)"/>
    <rect width="${W}" height="${H}" rx="3" fill="#4a3018" stroke="#150d06" stroke-width="3"/>${books}
  </g>`
}

// A shelf of jars, pots and bundles against a wall.
export const shelf = (x, y, w, h, r) => {
  const W = px(w), H = px(h), wide = W >= H, L = wide ? W : H, D = wide ? H : W
  let things = '', t = 12
  while (t < L - 10) {
    const size = Math.min(D / 2 - 4, 6 + r() * 6), fill = pick(r, ['#8a5a3a', '#6b7c8a', '#a8905c', '#5a6b4a', '#7a4a3a', '#c9b98a'])
    const [cx, cy] = wide ? [t, D / 2] : [D / 2, t]
    things += dot(cx, cy, size, `fill="${fill}" stroke="#14100c" stroke-width="1.6"`) + dot(cx, cy, size * 0.5, 'fill="#14100c" opacity=".55"') + dot(cx - size * 0.35, cy - size * 0.35, size * 0.18, 'fill="#fff" opacity=".4"')
    t += size * 2 + 3 + r() * 6
  }
  return `<g transform="translate(${px(x)} ${px(y)})">
    <rect x="6" y="8" width="${W}" height="${H}" rx="3" fill="#000" opacity=".45" filter="url(#soft)"/>
    <rect width="${W}" height="${H}" rx="3" fill="#6a4a2a" stroke="#150d06" stroke-width="3"/>
    <path d="${wide ? `M4 ${f(H / 2)} H${W - 4}` : `M${f(W / 2)} 4 V${H - 4}`}" stroke="#4a3018" stroke-width="1.5"/>${things}
  </g>`
}

// A bale of straw.
export const haybale = (x, y, turn, r, w = 1, h = 0.62) => {
  const W = px(w), H = px(h), [dx, dy] = cast(turn)
  let straw = ''
  for (let i = 0; i < 22; i++) { const sx = -W / 2 + 4 + r() * (W - 14), sy = -H / 2 + 4 + r() * (H - 8); straw += `M${f(sx)} ${f(sy)} l${f(5 + r() * 8)} ${f((r() - 0.5) * 4)}` }
  return at(x, y, turn, `
    <rect x="${f(-W / 2 + +dx)}" y="${f(-H / 2 + +dy)}" width="${W}" height="${H}" rx="6" fill="#000" opacity=".42" filter="url(#soft)"/>
    <rect x="${f(-W / 2)}" y="${f(-H / 2)}" width="${W}" height="${H}" rx="6" fill="#d2b04c" stroke="#5e4a14" stroke-width="3"/>
    <path d="${straw}" stroke="#8a6f1e" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
    <path d="M${f(-W / 4)} ${f(-H / 2)} V${f(H / 2)} M${f(W / 4)} ${f(-H / 2)} V${f(H / 2)}" stroke="#5a3c20" stroke-width="2.5"/>`)
}

// A sack, tied at the neck.
export const sack = (x, y, turn = 0, color = '#b59a6a') => at(x, y, turn, `
  <ellipse cx="4" cy="6" rx="17" ry="13" fill="#000" opacity=".4" filter="url(#blur2)"/>
  <path d="M-15 0 Q-15 -12 0 -12 Q13 -12 14 -3 L20 -6 L21 5 L14 3 Q13 12 0 12 Q-15 12 -15 0 Z" fill="${color}" stroke="#2c2112" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M-9 -5 Q0 -8 8 -4" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/><path d="M14 -4 V4" stroke="#5a3c20" stroke-width="2"/>`)

export const bucket = (x, y) => at(x, y, 0, `
  <circle cx="4" cy="5" r="12" fill="#000" opacity=".4" filter="url(#blur2)"/>
  <circle r="12" fill="#7a5630" stroke="#20140a" stroke-width="2.5"/><circle r="8" fill="#1f4a55"/>
  <path d="M-5 -3 q5 -4 9 0" fill="none" stroke="#bfe2e6" stroke-width="1.6" opacity=".6"/><path d="M-12 0 A12 12 0 0 1 12 0" fill="none" stroke="#26262a" stroke-width="2"/>`)

// A water trough.
export const trough = (x, y, w, h) => {
  const W = px(w), H = px(h)
  return `<g transform="translate(${px(x)} ${px(y)})">
    <rect x="6" y="8" width="${W}" height="${H}" rx="4" fill="#000" opacity=".42" filter="url(#soft)"/>
    <rect width="${W}" height="${H}" rx="4" fill="#6f4a26" stroke="#20140a" stroke-width="3"/>
    <rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="2" fill="#24586a" stroke="#20140a" stroke-width="2"/>
    <path d="M12 ${f(H / 2 - 2)} q10 -5 20 0 M${f(W / 2)} ${f(H / 2 + 3)} q10 -5 22 0" fill="none" stroke="#bfe2e6" stroke-width="1.6" opacity=".55"/>
    <path d="M${f(W / 3)} 0 V${H} M${f((W * 2) / 3)} 0 V${H}" stroke="#26262a" stroke-width="3"/>
  </g>`
}

// A stone well with its windlass and bucket.
export const well = (x, y, r) => {
  let stones = ''
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, sx = f(Math.cos(a) * 30), sy = f(Math.sin(a) * 30)
    stones += `<ellipse cx="${sx}" cy="${sy}" rx="9.5" ry="7.5" transform="rotate(${f((a * 360) / TAU + 90)} ${sx} ${sy})" fill="hsl(30 8% ${f(48 + r() * 16)}%)" stroke="#1d1915" stroke-width="2"/>`
  }
  return at(x, y, 0, `
    <circle cx="9" cy="12" r="40" fill="#000" opacity=".42" filter="url(#soft)"/>
    <circle r="38" fill="#2b2622" stroke="#15120f" stroke-width="3"/>${stones}
    <circle r="21" fill="#0f2a33" stroke="#0b0a09" stroke-width="3"/>
    <path d="M-12 -6 q8 -7 18 -2" fill="none" stroke="#9fd0d6" stroke-width="2" opacity=".5"/>
    <rect x="-43" y="1" width="92" height="10" rx="3" fill="#000" opacity=".35"/>
    <rect x="-46" y="-5" width="92" height="10" rx="3" fill="#7a5630" stroke="#20140a" stroke-width="2.5"/>
    <rect x="-53" y="-10" width="11" height="20" rx="2" fill="#5a3c20" stroke="#20140a" stroke-width="2.5"/><rect x="42" y="-10" width="11" height="20" rx="2" fill="#5a3c20" stroke="#20140a" stroke-width="2.5"/>
    <path d="M7 3 V12" stroke="#d8c9a0" stroke-width="2"/><circle cx="7" cy="17" r="8" fill="#80582f" stroke="#20140a" stroke-width="2.5"/><circle cx="7" cy="17" r="4.2" fill="#1c3b44"/>`)
}

// A handcart with a load of hay and sacks.
export const cart = (x, y, turn, r) => {
  const [dx, dy] = cast(turn, 8, 11)
  let straw = ''
  for (let i = 0; i < 16; i++) straw += `M${f(-40 + r() * 46)} ${f(-18 + r() * 36)} l${f(4 + r() * 7)} ${f((r() - 0.5) * 6)}`
  return at(x, y, turn, `
    <rect x="${f(-58 + +dx)}" y="${f(-38 + +dy)}" width="116" height="76" rx="5" fill="#000" opacity=".42" filter="url(#soft)"/>
    <path d="M-58 -16 H-104 M-58 16 H-104 M-102 -16 V16" fill="none" stroke="#20140a" stroke-width="8" stroke-linecap="round"/>
    <path d="M-58 -16 H-104 M-58 16 H-104 M-102 -16 V16" fill="none" stroke="#7a5630" stroke-width="4" stroke-linecap="round"/>
    <rect x="-26" y="-48" width="52" height="11" rx="5" fill="#3b2814" stroke="#150d06" stroke-width="2.5"/><rect x="-26" y="37" width="52" height="11" rx="5" fill="#3b2814" stroke="#150d06" stroke-width="2.5"/>
    <rect x="-58" y="-36" width="116" height="72" rx="4" fill="#8a6236" stroke="#20140a" stroke-width="3"/>
    <path d="M-54 -18 H54 M-54 0 H54 M-54 18 H54" stroke="#5e4022" stroke-width="1.6"/>
    <rect x="-55" y="-33" width="110" height="66" rx="3" fill="none" stroke="#5e4022" stroke-width="6"/>
    <ellipse cx="-16" cy="0" rx="34" ry="25" fill="#d2b04c" stroke="#5e4a14" stroke-width="2.5"/>
    <path d="${straw}" stroke="#8a6f1e" stroke-width="1.4" stroke-linecap="round"/>
    <g transform="translate(34 -12) rotate(12)"><path d="M-13 0 Q-13 -11 0 -11 Q13 -11 13 0 Q13 11 0 11 Q-13 11 -13 0 Z" fill="#b59a6a" stroke="#2c2112" stroke-width="2.2"/><path d="M-7 -4 Q0 -7 7 -3" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/></g>
    <g transform="translate(36 14) rotate(-8)"><path d="M-13 0 Q-13 -10 0 -10 Q13 -10 13 0 Q13 10 0 10 Q-13 10 -13 0 Z" fill="#a58a5c" stroke="#2c2112" stroke-width="2.2"/></g>`)
}

// A signpost: two boards on a post.
export const signpost = (x, y, turn = 0) => {
  const board = (deg, len) => `<g transform="rotate(${deg})">
    <path d="M-2 -8 H${len} l9 8 l-9 8 H-2 Z" fill="#a9824c" stroke="#20140a" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M6 -2.5 H${len - 6} M8 2.5 H${len - 14}" stroke="#5a3c20" stroke-width="1.5"/></g>`
  return at(x, y, 0, `
    <ellipse cx="14" cy="15" rx="30" ry="9" fill="#000" opacity=".35" filter="url(#soft)"/>
    ${board(turn, 46)}${board(turn + 200, 36)}
    <circle r="6.5" fill="#5a3c20" stroke="#20140a" stroke-width="2.5"/><circle cx="-1.5" cy="-1.5" r="2.2" fill="#a9824c"/>`)
}

// A ring of stones round a fire.
export const campfire = (x, y, r, { lit = false } = {}) => {
  let stones = ''
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + r() * 0.2
    stones += `<ellipse cx="${f(Math.cos(a) * 22)}" cy="${f(Math.sin(a) * 22)}" rx="${f(6 + r() * 2)}" ry="${f(5 + r() * 2)}" fill="hsl(30 7% ${f(46 + r() * 16)}%)" stroke="#1d1915" stroke-width="2"/>`
  }
  return at(x, y, 0, `
    <circle cx="5" cy="7" r="30" fill="#000" opacity=".35" filter="url(#soft)"/>
    <circle r="21" fill="#1c1714"/>${stones}
    <path d="M-13 -9 L13 9 M-12 10 L12 -10" stroke="#20140a" stroke-width="8" stroke-linecap="round"/>
    <path d="M-13 -9 L13 9 M-12 10 L12 -10" stroke="#6a4a2a" stroke-width="4.5" stroke-linecap="round"/>
    ${lit ? '<circle r="12" fill="url(#fire)"/><circle r="5" fill="#fff6c8"/>' : '<circle r="6" fill="#4b3d35"/><circle cx="-2" cy="-1" r="2.6" fill="#d5481b"/><circle cx="3" cy="2" r="1.8" fill="#ffb347"/>'}`)
}

// ---- Arms and practice ----------------------------------------------------

export const shield = (x, y, color = '#8a2a22', size = 0.26) => {
  const R = px(size)
  return at(x, y, 0, `
    <circle cx="4" cy="6" r="${R}" fill="#000" opacity=".4" filter="url(#blur2)"/>
    <circle r="${R}" fill="${color}" stroke="#1a140c" stroke-width="3"/>
    <circle r="${f(R * 0.76)}" fill="none" stroke="#d9c08a" stroke-width="2"/>
    <path d="M0 ${f(-R)} V${R} M${f(-R)} 0 H${R}" stroke="#1a140c" stroke-width="1.4" opacity=".45"/>
    <circle r="${f(R * 0.28)}" fill="#b9b6ae" stroke="#1a140c" stroke-width="2"/><circle cx="-1.5" cy="-1.5" r="${f(R * 0.1)}" fill="#fff" opacity=".7"/>`)
}

export const sword = (x, y, turn = 0, length = 0.8) => {
  const L = px(length), hilt = L * 0.26, [dx, dy] = cast(turn, 3, 5)
  return at(x, y, turn, `
    <path d="M0 0 H${f(L)}" transform="translate(${dx} ${dy})" stroke="#000" opacity=".35" stroke-width="6" stroke-linecap="round" filter="url(#blur2)"/>
    <path d="M${f(hilt)} 0 H${f(L - 4)} l4 0" stroke="#1a140c" stroke-width="7.5" stroke-linecap="round"/><path d="M${f(hilt)} 0 H${f(L - 3)}" stroke="#c9ccd1" stroke-width="4" stroke-linecap="round"/>
    <path d="M${f(hilt + 4)} -0.8 H${f(L - 6)}" stroke="#fff" stroke-width="1" opacity=".7"/>
    <path d="M2 0 H${f(hilt)}" stroke="#1a140c" stroke-width="6.5" stroke-linecap="round"/><path d="M3 0 H${f(hilt - 1)}" stroke="#6f4a26" stroke-width="3"/>
    <path d="M${f(hilt)} -9 V9" stroke="#1a140c" stroke-width="6.5" stroke-linecap="round"/><path d="M${f(hilt)} -8 V8" stroke="#c9a03a" stroke-width="3" stroke-linecap="round"/>
    <circle r="4" fill="#c9a03a" stroke="#1a140c" stroke-width="2"/>`)
}

export const spear = (x, y, turn = 0, length = 1.6) => {
  const L = px(length), [dx, dy] = cast(turn, 3, 5)
  return at(x, y, turn, `
    <path d="M0 0 H${f(L)}" transform="translate(${dx} ${dy})" stroke="#000" opacity=".3" stroke-width="5" stroke-linecap="round" filter="url(#blur2)"/>
    <path d="M0 0 H${f(L - 14)}" stroke="#1a140c" stroke-width="6" stroke-linecap="round"/><path d="M1 0 H${f(L - 14)}" stroke="#7a5630" stroke-width="3"/>
    <path d="M${f(L - 20)} 0 L${f(L - 12)} -6 L${f(L)} 0 L${f(L - 12)} 6 Z" fill="#c9ccd1" stroke="#1a140c" stroke-width="2" stroke-linejoin="round"/>`)
}

export const helmet = (x, y, turn = 0) => at(x, y, turn, `
  <circle cx="3" cy="5" r="12" fill="#000" opacity=".4" filter="url(#blur2)"/>
  <circle r="12" fill="#9a9da3" stroke="#1a140c" stroke-width="2.5"/>
  <path d="M-12 0 H12" stroke="#1a140c" stroke-width="2"/><path d="M0 -12 V12" stroke="#c9a03a" stroke-width="3.5"/>
  <path d="M-8 -5 A10 10 0 0 1 -2 -9" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>`)

// Arms standing in a rack along a wall to the north of it: w cells long.
export const weaponRack = (x, y, w, r) => {
  const W = px(w), n = Math.max(3, Math.round(w * 2.6))
  let arms = ''
  for (let i = 0; i < n; i++) {
    const ax = 13 + (i * (W - 26)) / (n - 1), kind = i % 3, len = kind === 0 ? 52 : 34 + r() * 6
    arms += kind === 0
      ? `<path d="M${f(ax)} 3 V${len}" stroke="#1a140c" stroke-width="5.5" stroke-linecap="round"/><path d="M${f(ax)} 4 V${len}" stroke="#7a5630" stroke-width="2.6"/><path d="M${f(ax)} ${len + 12} l-5 -11 h10 Z" fill="#c9ccd1" stroke="#1a140c" stroke-width="1.6" stroke-linejoin="round"/>`
      : kind === 1
        ? `<path d="M${f(ax)} 12 V${f(len)}" stroke="#1a140c" stroke-width="7" stroke-linecap="round"/><path d="M${f(ax)} 13 V${f(len)}" stroke="#c9ccd1" stroke-width="3.6" stroke-linecap="round"/><path d="M${f(ax - 7)} 12 H${f(ax + 7)}" stroke="#1a140c" stroke-width="5.5" stroke-linecap="round"/><path d="M${f(ax - 6)} 12 H${f(ax + 6)}" stroke="#c9a03a" stroke-width="2.6" stroke-linecap="round"/><path d="M${f(ax)} 4 V11" stroke="#1a140c" stroke-width="5.5" stroke-linecap="round"/><path d="M${f(ax)} 5 V11" stroke="#6f4a26" stroke-width="2.6"/>`
        : `<path d="M${f(ax)} 3 V${f(len)}" stroke="#1a140c" stroke-width="5.5" stroke-linecap="round"/><path d="M${f(ax)} 4 V${f(len)}" stroke="#7a5630" stroke-width="2.6"/><path d="M${f(ax + 1)} ${f(len - 13)} q12 -3 11 9 q-7 2 -11 -2 Z" fill="#b3b6bb" stroke="#1a140c" stroke-width="1.6" stroke-linejoin="round"/>`
  }
  return `<g transform="translate(${px(x)} ${px(y)})">
    <rect x="5" y="8" width="${W}" height="48" rx="4" fill="#000" opacity=".3" filter="url(#soft)"/>
    ${arms}
    <rect width="${W}" height="11" rx="3" fill="#6f4a26" stroke="#20140a" stroke-width="2.5"/>
    <rect x="3" y="24" width="${W - 6}" height="6" rx="2" fill="#6f4a26" stroke="#20140a" stroke-width="2"/>
  </g>`
}

// A straw training dummy on its post, a wooden shield on one arm.
export const dummy = (x, y, turn, r) => {
  const [dx, dy] = cast(turn, 6, 9)
  let straw = ''
  for (let i = 0; i < 12; i++) straw += `M${f(-15 + r() * 26)} ${f(-11 + r() * 22)} l${f(3 + r() * 6)} ${f((r() - 0.5) * 5)}`
  return at(x + 0.5, y + 0.5, turn, `
    <ellipse cx="${dx}" cy="${dy}" rx="36" ry="22" fill="#000" opacity=".4" filter="url(#soft)"/>
    <path d="M-35 0 H35" stroke="#20140a" stroke-width="12" stroke-linecap="round"/><path d="M-35 0 H35" stroke="#6f4a26" stroke-width="7" stroke-linecap="round"/>
    <path d="M-39 -5 l-7 -3 M-39 0 h-8 M-39 5 l-7 3 M39 -5 l7 -3 M39 0 h8 M39 5 l7 3" stroke="#c9a24a" stroke-width="2" stroke-linecap="round"/>
    <ellipse rx="21" ry="17" fill="#d9b55a" stroke="#4a3413" stroke-width="3"/>
    <path d="${straw}" stroke="#9c7a26" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M-20 -4 Q0 2 20 -4" fill="none" stroke="#5a3c20" stroke-width="2.5"/>
    <circle cy="-2" r="10" fill="#cfa650" stroke="#4a3413" stroke-width="2.5"/><path d="M-4 -4 l8 5 M4 -4 l-8 5" stroke="#8a2a22" stroke-width="2" stroke-linecap="round"/>
    <circle cx="-30" cy="0" r="12" fill="#80582f" stroke="#20140a" stroke-width="2.5"/><path d="M-30 -12 V12" stroke="#5a3c20" stroke-width="1.4"/><circle cx="-30" r="3.6" fill="#9a9da3" stroke="#20140a" stroke-width="1.6"/>`)
}

// An archery target on its straw butt, with the arrows that found it.
export const archeryTarget = (x, y, r) => {
  let straw = '', arrows = ''
  for (let i = 0; i < 20; i++) straw += `M${f(-31 + r() * 54)} ${f(-31 + r() * 60)} l${f(4 + r() * 7)} ${f((r() - 0.5) * 4)}`
  for (let i = 0; i < 2 + Math.floor(r() * 2); i++) {
    const a = r() * TAU, d = r() * 15, turn = 150 + r() * 60
    arrows += `<g transform="translate(${f(Math.cos(a) * d)} ${f(Math.sin(a) * d)}) rotate(${f(turn)})"><path d="M0 0 H26" stroke="#1a140c" stroke-width="3.6" stroke-linecap="round"/><path d="M0 0 H25" stroke="#c9a66b" stroke-width="1.6"/><path d="M19 0 l7 -4 M19 0 l7 4 M22 0 l6 -4 M22 0 l6 4" stroke="#b9362c" stroke-width="1.6" stroke-linecap="round"/></g>`
  }
  return at(x + 0.5, y + 0.5, 0, `
    <rect x="-27" y="-25" width="66" height="66" rx="6" fill="#000" opacity=".42" filter="url(#soft)"/>
    <rect x="-33" y="-33" width="66" height="66" rx="6" fill="#d2b04c" stroke="#5e4a14" stroke-width="3"/>
    <path d="${straw}" stroke="#8a6f1e" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>
    <path d="M-33 -11 H33 M-33 11 H33" stroke="#5a3c20" stroke-width="2.2"/>
    <circle r="26" fill="#efe6d2" stroke="#2c2117" stroke-width="3"/><circle r="19" fill="#2f5d8a"/><circle r="12" fill="#b9362c"/><circle r="5" fill="#f0c33c"/>
    <circle r="19" fill="none" stroke="#2c2117" stroke-opacity=".35" stroke-width="1"/><circle r="12" fill="none" stroke="#2c2117" stroke-opacity=".35" stroke-width="1"/>
    ${arrows}`)
}

// A sparring ring: posts and rope round raked sand.
export const ropeRing = (x, y, radius, r) => {
  const R = px(radius), posts = 12
  let stakes = '', scuffs = ''
  for (let i = 0; i < posts; i++) {
    const a = (i / posts) * TAU + TAU / (posts * 2), sx = Math.cos(a) * R, sy = Math.sin(a) * R
    stakes += dot(sx + 4, sy + 6, 9, 'fill="#000" opacity=".45" filter="url(#blur2)"') + dot(sx, sy, 8, 'fill="#6f4a26" stroke="#20140a" stroke-width="2.5"') + dot(sx - 2, sy - 2, 2.6, 'fill="#c9a66b"')
  }
  for (let i = 0; i < 34; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * R * 0.86, turn = r() * 360
    scuffs += `<path d="M-9 0 q9 ${f(-5 + r() * 3)} 18 0" transform="translate(${f(Math.cos(a) * d)} ${f(Math.sin(a) * d)}) rotate(${f(turn)})"/>`
  }
  return at(x, y, 0, `
    <g filter="url(#rough)"><circle r="${f(R * 0.99)}" fill="#c9ae7c" opacity=".62"/></g>
    <circle r="${f(R * 0.7)}" fill="#e6d3a6" opacity=".2" filter="url(#softer)"/>
    <g fill="none" stroke="#6b5636" stroke-width="2.4" stroke-linecap="round" opacity=".45">${scuffs}</g>
    <path d="M-16 0 H16 M0 -16 V16" stroke="#f1e6cc" stroke-width="4.5" stroke-linecap="round" opacity=".6" filter="url(#ink)"/>
    <circle cx="4" cy="6" r="${R}" fill="none" stroke="#000" stroke-width="7" opacity=".3" filter="url(#blur2)"/>
    <circle r="${R}" fill="none" stroke="#3b2814" stroke-width="7.5"/><circle r="${R}" fill="none" stroke="#d2b27a" stroke-width="4" stroke-dasharray="7 3"/>
    ${stakes}`)
}

// ---- Dungeon dressing -----------------------------------------------------

export const brazier = (x, y) => at(x, y, 0, `
  <circle cx="5" cy="7" r="19" fill="#000" opacity=".45" filter="url(#soft)"/>
  <path d="M0 -22 V-14 M19 11 L12 7 M-19 11 L-12 7" stroke="#0f0c09" stroke-width="6.5" stroke-linecap="round"/>
  <circle r="17" fill="#2a221b" stroke="#0f0c09" stroke-width="4"/>
  <circle r="12.5" fill="#6b1d0c"/><circle r="9.5" fill="url(#fire)"/>
  <circle cx="-3" cy="2" r="2.2" fill="#fff6c8"/><circle cx="4" cy="-3" r="1.8" fill="#ffe08a"/><circle cx="3" cy="4" r="1.5" fill="#ffd46a"/>
  <path d="M-13.5 -7 A15 15 0 0 1 -4 -14.5" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.5" stroke-linecap="round"/>`)
export const glow = (x, y, radius = 3) => `<circle cx="${px(x)}" cy="${px(y)}" r="${px(radius)}" fill="url(#warm)"/>`

// A column on its plinth.
export const pillar = (x, y) => at(x, y, 0, `
  <rect x="-23" y="-19" width="64" height="64" rx="6" fill="#000" opacity=".5" filter="url(#soft)"/>
  <rect x="-31" y="-31" width="62" height="62" rx="5" fill="#57514a" stroke="#16130f" stroke-width="3.5"/>
  <path d="M-27.5 27 V-27.5 H27" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2.5"/>
  <circle cx="4" cy="5" r="24" fill="#000" opacity=".35"/>
  <circle r="24" fill="url(#stoneTop)" stroke="#16130f" stroke-width="3.5"/>
  <circle r="15" fill="none" stroke="#3a352e" stroke-width="2" opacity=".6"/>
  <path d="M-16 -9 A18.5 18.5 0 0 1 -5 -17.5" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="3" stroke-linecap="round"/>`)

// A woven rug: a border, a row of medallions, and a fringe at its short ends.
export const rug = (x, y, w, h, color = '#7a2f2a', { trim = '#d9b866', fringe = true } = {}) => {
  const X = px(x) + 8, Y = px(y) + 8, W = px(w) - 16, H = px(h) - 16, tall = H >= W, cx = X + W / 2, cy = Y + H / 2
  let tassels = '', motifs = ''
  if (fringe) for (let i = 0, n = Math.round((tall ? W : H) / 8); i <= n; i++) {
    const t = ((tall ? W : H) * i) / n
    tassels += tall ? `M${f(X + t)} ${Y} v-7 M${f(X + t)} ${Y + H} v7` : `M${X} ${f(Y + t)} h-7 M${X + W} ${f(Y + t)} h7`
  }
  const m = Math.min(W, H) * 0.27, count = Math.max(1, Math.round((tall ? H : W) / (m * 2.6)))
  for (let i = 0; i < count; i++) {
    const o = ((i + 0.5) / count - 0.5) * ((tall ? H : W) - 40), mx = tall ? cx : cx + o, my = tall ? cy + o : cy
    motifs += `<path d="M${f(mx)} ${f(my - m)} L${f(mx + m * 0.78)} ${f(my)} L${f(mx)} ${f(my + m)} L${f(mx - m * 0.78)} ${f(my)} Z" fill="${trim}" fill-opacity=".14" stroke="${trim}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M${f(mx)} ${f(my - m * 0.55)} L${f(mx + m * 0.43)} ${f(my)} L${f(mx)} ${f(my + m * 0.55)} L${f(mx - m * 0.43)} ${f(my)} Z" fill="none" stroke="${trim}" stroke-width="1.5" opacity=".8"/>${dot(mx, my, m * 0.14, `fill="${trim}"`)}`
  }
  return `<g opacity=".94">
    <path d="${tassels}" stroke="${trim}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    <rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="4" fill="${color}" stroke="#1d0d0b" stroke-width="3"/>
    <rect x="${X + 6}" y="${Y + 6}" width="${W - 12}" height="${H - 12}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="9"/>
    <rect x="${X + 11.5}" y="${Y + 11.5}" width="${W - 23}" height="${H - 23}" fill="none" stroke="${trim}" stroke-width="2.5"/>
    <rect x="${X + 18}" y="${Y + 18}" width="${W - 36}" height="${H - 36}" fill="none" stroke="${trim}" stroke-width="1.5" stroke-dasharray="7 5" opacity=".85"/>
    ${motifs}
    <rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="4" fill="url(#weave)"/>
  </g>`
}

// A stone coffin, its lid a little askew if `ajar`.
export const sarcophagus = (x, y, w, h, { ajar = 0 } = {}) => {
  const W = px(w), H = px(h), tall = H >= W, mx = W / 2, my = H / 2
  const cross = tall ? `M${f(mx)} 15 V${H - 15} M${f(mx - 12)} ${f(H * 0.3)} H${f(mx + 12)}` : `M15 ${f(my)} H${W - 15} M${f(W * 0.3)} ${f(my - 12)} V${f(my + 12)}`
  return `<g transform="translate(${px(x)} ${px(y)})">
    <rect x="7" y="10" width="${W}" height="${H}" rx="5" fill="#000" opacity=".5" filter="url(#soft)"/>
    <rect width="${W}" height="${H}" rx="5" fill="#4f4a45" stroke="#14110e" stroke-width="3.5"/>
    <rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="3" fill="#0c0b0a"/>
    <g transform="${ajar ? `translate(${ajar > 0 ? 8 : -8} -3) rotate(${ajar} ${f(mx)} ${f(my)})` : ''}">
      ${ajar ? `<rect x="8" y="9" width="${W - 8}" height="${H - 8}" rx="4" fill="#000" opacity=".45"/>` : ''}
      <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="4" fill="#7b756c" stroke="#14110e" stroke-width="3"/>
      <path d="M7.5 ${H - 8} V7.5 H${W - 8}" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="2.5"/>
      <path d="${cross}" stroke="#57524b" stroke-width="6" stroke-linecap="round"/><path d="${cross}" transform="translate(-1 -1)" stroke="#9b958b" stroke-width="1.5" stroke-linecap="round"/>
    </g>
  </g>`
}

// A statue on its plinth, from above: a robed figure leaning on a sword.
export const statue = (x, y, turn = 0) => {
  const [dx, dy] = cast(turn, 6, 9)
  return at(x, y, turn, `
    <rect x="${f(-26 + +dx)}" y="${f(-26 + +dy)}" width="52" height="52" rx="5" fill="#000" opacity=".5" filter="url(#soft)"/>
    <rect x="-26" y="-26" width="52" height="52" rx="4" fill="#5c564f" stroke="#14110e" stroke-width="3.5"/>
    <rect x="-20" y="-20" width="40" height="40" rx="3" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/>
    <path d="M-14 -6 Q-15 -15 0 -15 Q15 -15 14 -6 L11 14 Q0 19 -11 14 Z" transform="translate(${f(+dx / 2)} ${f(+dy / 2)})" fill="#000" opacity=".4"/>
    <path d="M-14 -6 Q-15 -15 0 -15 Q15 -15 14 -6 L11 14 Q0 19 -11 14 Z" fill="#8d877c" stroke="#14110e" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-7 2 L-9 13 M7 2 L9 13" stroke="#6f6a61" stroke-width="2" stroke-linecap="round"/>
    <path d="M-17 -5 Q0 -12 17 -5 Q14 2 0 1 Q-14 2 -17 -5 Z" fill="#a29c90" stroke="#14110e" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M0 0 V21" stroke="#14110e" stroke-width="5.5" stroke-linecap="round"/><path d="M0 0 V20" stroke="#cfcabd" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-7 3 H7" stroke="#14110e" stroke-width="5" stroke-linecap="round"/><path d="M-6 3 H6" stroke="#cfcabd" stroke-width="2" stroke-linecap="round"/>
    <circle cy="-7" r="6.5" fill="#b9b3a7" stroke="#14110e" stroke-width="2.2"/>
    <path d="M-3.5 -10.5 A5 5 0 0 1 1 -12" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.8" stroke-linecap="round"/>`)
}

// An altar: a stone table under a cloth, with candles and a bowl.
export const altar = (x, y, w, h, cloth = '#6b2a2a') => {
  const W = px(w), H = px(h)
  return `<g transform="translate(${px(x)} ${px(y)})">
    <rect x="7" y="10" width="${W}" height="${H}" rx="4" fill="#000" opacity=".5" filter="url(#soft)"/>
    <rect width="${W}" height="${H}" rx="4" fill="#7b756c" stroke="#14110e" stroke-width="3.5"/>
    <path d="M4 ${H - 5} V4 H${W - 5}" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="2.5"/>
    <rect x="${f(W * 0.3)}" y="-3" width="${f(W * 0.4)}" height="${H + 6}" fill="${cloth}" stroke="#1d0d0b" stroke-width="2.5"/>
    <path d="M${f(W * 0.3 + 5)} 2 V${H - 2} M${f(W * 0.7 - 5)} 2 V${H - 2}" stroke="#d9b866" stroke-width="1.6"/>
    <circle cx="${f(W / 2)}" cy="${f(H / 2)}" r="9" fill="#c9a03a" stroke="#14110e" stroke-width="2"/><circle cx="${f(W / 2)}" cy="${f(H / 2)}" r="5" fill="#3a1410"/>
    ${[0.14, 0.86].map((k) => dot(W * k, H / 2, 5, 'fill="#efe6d2" stroke="#14110e" stroke-width="1.6"') + dot(W * k, H / 2, 2.2, 'fill="#ffd46a"')).join('')}
  </g>`
}

// A round pedestal with a jewel on it.
export const pedestal = (x, y, jewel = '#7fd4ff') => at(x, y, 0, `
  <circle cx="6" cy="8" r="25" fill="#000" opacity=".5" filter="url(#soft)"/>
  <circle r="24" fill="url(#stoneTop)" stroke="#16130f" stroke-width="3.5"/><circle r="16" fill="#2b2622" stroke="#16130f" stroke-width="2"/>
  <circle r="20" fill="${jewel}" opacity=".35" filter="url(#soft)"/>
  <path d="M0 -11 L9 0 L0 11 L-9 0 Z" fill="${jewel}" stroke="#0e2a3a" stroke-width="2" stroke-linejoin="round"/>
  <path d="M0 -11 L3 0 L0 11 M-9 0 H9" fill="none" stroke="#0e2a3a" stroke-width="1" opacity=".6"/><path d="M-5 -1 L-1 -7" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>`)

// A cobweb strung in a corner at x,y, spreading the way sx,sy point (each 1 or -1).
export const cobweb = (x, y, sx, sy, size = 0.9) => {
  const S = px(size), rays = 5, on = (i, k) => { const a = (i / rays) * (Math.PI / 2); return [Math.cos(a) * S * k * sx, Math.sin(a) * S * k * sy] }
  let spokes = '', threads = ''
  for (let i = 0; i <= rays; i++) { const [ex, ey] = on(i, 1); spokes += `M0 0 L${f(ex)} ${f(ey)}` }
  for (const k of [0.3, 0.52, 0.74, 0.94]) for (let i = 0; i < rays; i++) {
    const [ax, ay] = on(i, k), [bx, by] = on(i + 1, k), [mx, my] = on(i + 0.5, k * 0.84)
    threads += `M${f(ax)} ${f(ay)} Q${f(mx)} ${f(my)} ${f(bx)} ${f(by)}`
  }
  return `<g transform="translate(${px(x)} ${px(y)})" fill="none" stroke="#e9e5dd" stroke-linecap="round"><path d="${spokes}" stroke-width="1.3" opacity=".4"/><path d="${threads}" stroke-width="1" opacity=".34"/></g>`
}

// Something a spider has wrapped up for later.
export const cocoon = (x, y, turn = 0, length = 0.7) => {
  const L = px(length) / 2
  let wraps = ''
  for (let i = -3; i <= 3; i++) wraps += `M${f((i * L) / 4 - 4)} -11 Q${f((i * L) / 4 + 5)} 0 ${f((i * L) / 4 - 3)} 11`
  return at(x, y, turn, `
    <ellipse cx="4" cy="6" rx="${f(L)}" ry="13" fill="#000" opacity=".45" filter="url(#blur2)"/>
    <path d="M${f(-L - 16)} -3 L${f(-L + 4)} 0 M${f(L - 4)} 0 L${f(L + 18)} 4 M0 -12 L3 -30" stroke="#e9e5dd" stroke-width="1.3" opacity=".45"/>
    <ellipse rx="${f(L)}" ry="12.5" fill="#d9d5cc" stroke="#3a3632" stroke-width="2"/>
    <path d="${wraps}" fill="none" stroke="#8d887e" stroke-width="1.3"/>
    <ellipse cx="${f(-L * 0.3)}" cy="-5" rx="${f(L * 0.4)}" ry="3" fill="#fff" opacity=".4"/>`)
}

const boneShape = (length) => `<path d="M${f(-length / 2)} 0 H${f(length / 2)}" stroke="#2a2622" stroke-width="6" stroke-linecap="round"/><path d="M${f(-length / 2)} 0 H${f(length / 2)}" stroke="#ded6c2" stroke-width="3.2" stroke-linecap="round"/>
  ${[-1, 1].map((k) => dot((k * length) / 2, -2.4, 2.6, 'fill="#ded6c2" stroke="#2a2622" stroke-width="1.2"') + dot((k * length) / 2, 2.4, 2.6, 'fill="#ded6c2" stroke="#2a2622" stroke-width="1.2"')).join('')}`
export const skull = (x, y, turn = 0) => at(x, y, turn, `
  <ellipse cx="2" cy="3" rx="9" ry="10" fill="#000" opacity=".4"/>
  <rect x="-4.5" y="5" width="9" height="6.5" rx="1.5" fill="#d6cdb8" stroke="#2a2622" stroke-width="1.6"/>
  <ellipse rx="8" ry="8.5" fill="#e4dcc8" stroke="#2a2622" stroke-width="2"/>
  <circle cx="-3" cy="1.5" r="2.3" fill="#2a2622"/><circle cx="3" cy="1.5" r="2.3" fill="#2a2622"/><path d="M0 4.5 v2.5" stroke="#2a2622" stroke-width="1.4"/>`)
// A scatter of bones, with a skull if asked.
export const bones = (x, y, r, n = 4, { head = true, spread = 0.32 } = {}) => {
  let s = ''
  for (let i = 0; i < n; i++) s += `<g transform="translate(${f(px(x) + (r() - 0.5) * 2 * px(spread))} ${f(px(y) + (r() - 0.5) * 2 * px(spread))}) rotate(${f(r() * 180)})">${boneShape(13 + r() * 12)}</g>`
  return `<g>${s}${head ? skull(x + (r() - 0.5) * spread, y + (r() - 0.5) * spread, (r() - 0.5) * 80) : ''}</g>`
}

// A heap of coins.
export const coins = (x, y, radius, r, n = 30) => {
  let s = ''
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * px(radius)
    s += dot(px(x) + Math.cos(a) * d, px(y) + Math.sin(a) * d, 4.2 + r() * 2, `fill="hsl(${f(42 + r() * 8)} ${f(68 + r() * 18)}% ${f(50 + r() * 16)}%)" stroke="#5a4310" stroke-width="1.3"`)
  }
  for (let i = 0; i < n / 6; i++) { const a = r() * TAU, d = Math.sqrt(r()) * px(radius) * 0.8; s += dot(px(x) + Math.cos(a) * d - 1, px(y) + Math.sin(a) * d - 1, 1.3, 'fill="#fff" opacity=".85"') }
  return `<g><ellipse cx="${px(x) + 4}" cy="${px(y) + 6}" rx="${px(radius)}" ry="${f(px(radius) * 0.9)}" fill="#000" opacity=".4" filter="url(#blur2)"/>${s}</g>`
}
export const gem = (x, y, color = '#d2513c', size = 6) => at(x, y, 45, `
  <rect x="${-size}" y="${-size}" width="${size * 2}" height="${size * 2}" rx="1.5" fill="${color}" stroke="#1a140c" stroke-width="1.6"/>
  <path d="M${-size} ${-size} L${size} ${size} M${-size} ${size} L${size} ${-size}" stroke="#fff" stroke-opacity=".4" stroke-width="1"/><rect x="${-size + 2}" y="${-size + 2}" width="${f(size * 0.7)}" height="${f(size * 0.7)}" fill="#fff" opacity=".45"/>`)
// A jar or urn.
export const urn = (x, y, color = '#6b7c8a', size = 15) => at(x, y, 0, `
  <circle cx="4" cy="6" r="${size}" fill="#000" opacity=".42" filter="url(#blur2)"/>
  <circle r="${size}" fill="${color}" stroke="#14110e" stroke-width="2.5"/><circle r="${f(size * 0.62)}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>
  <circle r="${f(size * 0.42)}" fill="#0f0d0c" stroke="#14110e" stroke-width="1.6"/>
  <path d="M${f(-size * 0.7)} ${f(-size * 0.3)} A${f(size * 0.8)} ${f(size * 0.8)} 0 0 1 ${f(-size * 0.2)} ${f(-size * 0.74)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.2" stroke-linecap="round"/>`)

// ---- A tavern's small things ----------------------------------------------

export const mug = (x, y, turn = 0) => at(x, y, turn, `
  <circle cx="2" cy="3" r="7" fill="#000" opacity=".35"/>
  <path d="M6 -3 q7 3 0 6" fill="none" stroke="#20140a" stroke-width="4"/><path d="M6 -3 q7 3 0 6" fill="none" stroke="#a9824c" stroke-width="1.6"/>
  <circle r="7" fill="#a9824c" stroke="#20140a" stroke-width="2"/><circle r="4.4" fill="#f3ead2"/><circle cx="-1" cy="1" r="2" fill="#e8c65a" opacity=".7"/>`)
export const dish = (x, y, food = '#a8743a') => at(x, y, 0, `
  <circle cx="2" cy="3" r="10" fill="#000" opacity=".35"/>
  <circle r="10" fill="#e8dfc8" stroke="#20140a" stroke-width="2"/><circle r="6.5" fill="none" stroke="#b8a98a" stroke-width="1.2"/>
  <ellipse cx="-1" cy="0" rx="4.5" ry="3.5" fill="${food}" stroke="#4a2e14" stroke-width="1"/>`)
export const bottle = (x, y, color = '#3f6b3a') => at(x, y, 0, `
  <circle cx="2" cy="3" r="5.5" fill="#000" opacity=".35"/>
  <circle r="5.5" fill="${color}" stroke="#14110e" stroke-width="1.8"/><circle r="2.2" fill="#14110e"/><circle cx="-2" cy="-2" r="1.2" fill="#fff" opacity=".6"/>`)
// A lit candle (its glow is a light, given to the map).
export const candle = (x, y) => at(x, y, 0, `
  <circle r="6.5" fill="#6b5a3a" stroke="#20140a" stroke-width="1.6"/><circle r="4" fill="#efe6d2" stroke="#20140a" stroke-width="1.2"/><circle r="2" fill="#ffd46a"/><circle r="1" fill="#fff6c8"/>`)
export const cat = (x, y, turn = 0, fur = '#4a4038') => at(x, y, turn, `
  <ellipse cx="3" cy="5" rx="15" ry="11" fill="#000" opacity=".38" filter="url(#blur2)"/>
  <path d="M9 5 q11 6 -1 12 q-11 3 -17 -4" fill="none" stroke="#14110e" stroke-width="7" stroke-linecap="round"/><path d="M9 5 q11 6 -1 12 q-11 3 -17 -4" fill="none" stroke="${fur}" stroke-width="4" stroke-linecap="round"/>
  <ellipse rx="13" ry="9.5" fill="${fur}" stroke="#14110e" stroke-width="2"/>
  <path d="M-15 -8 l-1 -7 l6 4 Z M-7 -11 l3 -6 l3 7 Z" fill="${fur}" stroke="#14110e" stroke-width="1.6" stroke-linejoin="round"/>
  <circle cx="-9.5" cy="-5" r="6.5" fill="${fur}" stroke="#14110e" stroke-width="2"/>
  <path d="M-3 -3 q6 -3 11 1 M-4 3 q7 -2 12 2" fill="none" stroke="#14110e" stroke-opacity=".35" stroke-width="1.6"/>`)

// A hearth in the room's east wall, open to the west: its stack, the fire in
// it, and the stone it stands on.
export const fireplace = (x, y, w, h, r) => {
  const fx = px(x + 0.12), fy = px(y + 0.5), fw = px(w - 0.62), fh = px(h - 1)
  let logs = '', embers = ''
  for (let i = 0; i < 3; i++) logs += `<g transform="translate(${f(fx + fw * 0.5 + (r() - 0.5) * 8)} ${f(fy + fh * (0.22 + i * 0.28))}) rotate(${f(80 + (r() - 0.5) * 30)})"><rect x="-23" y="-7" width="46" height="14" rx="7" fill="#3b2412" stroke="#120a05" stroke-width="2.5"/><ellipse cx="20" rx="3" ry="5" fill="#8a5a2c"/></g>`
  for (let i = 0; i < 16; i++) embers += dot(fx + 8 + r() * (fw - 16), fy + 8 + r() * (fh - 16), 1.4 + r() * 2.4, `fill="${pick(r, ['#ffb347', '#ff7a1a', '#fff1c1', '#d5481b'])}"`)
  return `<g>
    ${cobbles(x - 0.62, y + 0.28, 0.74, h - 0.56, r, { size: 0.24, light: 40 })}
    <rect x="${px(x - 0.62)}" y="${px(y + 0.28)}" width="${px(0.74)}" height="${px(h - 0.56)}" fill="none" stroke="#12100d" stroke-width="3.5"/>
    ${masonry(x, y, w, h, r, { light: 42 })}
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="3" fill="#120c08" stroke="#080604" stroke-width="3.5"/>
    <ellipse cx="${f(fx + fw / 2)}" cy="${f(fy + fh / 2)}" rx="${f(fw * 0.48)}" ry="${f(fh * 0.46)}" fill="#d5481b" opacity=".6" filter="url(#soft)"/>
    ${logs}
    <g filter="url(#blur2)"><ellipse cx="${f(fx + fw / 2)}" cy="${f(fy + fh * 0.42)}" rx="${f(fw * 0.26)}" ry="${f(fh * 0.24)}" fill="#ffb347"/><ellipse cx="${f(fx + fw / 2 - 2)}" cy="${f(fy + fh * 0.6)}" rx="${f(fw * 0.2)}" ry="${f(fh * 0.16)}" fill="#ffd46a"/><ellipse cx="${f(fx + fw / 2)}" cy="${f(fy + fh * 0.5)}" rx="${f(fw * 0.1)}" ry="${f(fh * 0.12)}" fill="#fff6c8"/></g>
    ${embers}
  </g>`
}

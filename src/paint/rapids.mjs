// Water on the move: rapids, falls and shallows, and ways across. They are made to
// go with a `stream` or a `water` of terrain.mjs, and are drawn over it. Sizes are in
// cells, and r is a seeded generator.
import { px, f, TAU, dot, at, curve, inPx, whole } from './drawing.mjs'
import { boulder } from './terrain.mjs'
import { idOf } from '../core/random.mjs'
import { smooth, course, scatter } from '../core/geometry.mjs'

const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${f(px(x))} ${f(px(y))}`).join('')
// A place so far along a way, and so far to the right of it.
const off = (way, s, out) => { const [x, y, a] = way.at(s); return [x - Math.sin(a) * out, y + Math.cos(a) * out] }

// White water along part of a `stream`, to be drawn over it at the same width, the
// way it runs. white is how much of it breaks, and rocks how many stand in every
// cell of its length.
export function rapids(points, width = 1, r, { white = 0.6, rocks = 0.7 } = {}) {
  const way = course(smooth(points)), W = px(width), half = width * 0.46, threads = ['', '', ''], n = Math.round(way.length * (9 + width * 16) * white)
  const on = (s, side) => off(way, Math.max(0, Math.min(way.length, s)), Math.max(-half, Math.min(half, side)))
  // Foam runs with the water, and faster in the middle.
  for (let i = 0; i < n; i++) {
    const side = (r() - 0.5) * 0.9, long = (0.25 + r() * 0.7) * (1.2 - Math.abs(side)), s = r() * (way.length + 0.3) - 0.3, wave = (r() - 0.5) * 0.14 * width
    threads[i % 3] += line([0, 0.25, 0.5, 0.75, 1].map((t) => on(s + long * t, side * width + Math.sin(t * Math.PI * 1.5) * wave)))
  }
  // Where it stands up in waves across the way, hollow side upstream.
  let crests = '', churn = '', stones = ''
  for (let s = 0.2; s < way.length; s += (0.32 + r() * 0.5) / (0.4 + white)) {
    const arc = width * (0.12 + r() * 0.22), side = (r() - 0.5) * (width - arc * 2) * 0.9
    crests += line([-1, -0.6, 0, 0.6, 1].map((t) => on(s + (1 - t * t) * arc * 0.5, side + t * arc)))
    for (let k = 0; k < 5 * white; k++) { const [x, y] = on(s + r() * 0.2, side + (r() - 0.5) * 2 * arc); churn += dot(px(x), px(y), 1.6 + r() * 3.4) }
  }
  for (let i = 0; i < Math.round(way.length * rocks); i++) {
    const s = ((i + 0.2 + r() * 0.6) / (way.length * rocks)) * way.length, side = (r() - 0.5) * width * 0.8, size = Math.min(0.34, width * 0.16) * (0.6 + r() * 0.7), [x, y] = on(s, side)
    // The water piles up before a rock, and parts round it.
    for (const k of [-1, 1]) crests += line([[-size * 1.35, 0], [-size * 0.7, k * size * 0.95], [size * 0.6, k * size * 1.3], [size * 2.4, k * size * 1.5]].map(([a, b]) => on(s + a, side + b)))
    for (let k = 0; k < 6; k++) { const [u, v] = on(s + size * (1 + r() * 2.6), side + (r() - 0.5) * size * 1.8); churn += dot(px(u), px(v), 2 + r() * 3.6) }
    stones += boulder(x, y, size, r, { hue: 200, sat: 6, light: 42 })
  }
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g filter="url(#soft)" opacity=".6">${whole}<path d="${line(way.every(0.2))}" stroke="#58acb2" stroke-width="${f(W * 0.62)}"/></g>
    <path d="${threads[0]}" stroke="#1c586a" stroke-width="3.4" opacity=".6"/><path d="${threads[1]}" stroke="#a9dadd" stroke-width="3" opacity=".7"/><path d="${threads[2]}" stroke="#f4fbfa" stroke-width="2.4" opacity=".85"/>
    <path d="${crests}" stroke="#0f4452" stroke-width="5" opacity=".3" transform="translate(1.5 3)"/><path d="${crests}" stroke="#fff" stroke-width="3.6" opacity=".9"/>
    <g fill="#fff" opacity=".85">${churn}</g>${stones}
  </g>`
}

// Water going over an edge at x, y, seen from above: the lip, the fall, and the
// foam at its foot. It falls down the sheet, or the way `turn` says, and height is
// how much of the sheet the fall takes. A stream runs up to it from behind.
export function waterfall(x, y, turn = 0, width = 1.6, r, { height = 1.2, mist = 1, rocks = true } = {}) {
  const W = px(width), H = px(height), half = W / 2, wide = (t) => half * (1 + t * 0.16), edge = (k) => [0, 0.3, 0.65, 1].map((t) => [k * (wide(t) + (r() - 0.5) * 7), H * t])
  const left = edge(-1), right = edge(1), face = `M${left.map((p) => p.map(f).join(' ')).join('L')}L${right.reverse().map((p) => p.map(f).join(' ')).join('L')}Z`
  const threads = ['', '', '', '']
  for (let i = 0; i < W / 2.6; i++) {
    const u = (r() - 0.5) * 1.9, from = r() < 0.55 ? 0 : r() * 0.6, to = Math.min(1.04, from + 0.35 + r() * 0.75), at = (t) => `${f(u * wide(t) * 0.98)} ${f(H * t)}`
    threads[i % 4] += `M${at(from)}Q${f(u * wide(0.5) + (r() - 0.5) * 8)} ${f((H * (from + to)) / 2)} ${at(to)}`
  }
  // It breaks over the lip where stones stand in it, and boils at the foot.
  let foam = '', under = '', spray = '', rings = ''
  for (let i = 0; i < 30 + W * 0.7; i++) { const u = (r() - 0.5) * 2.16, far = r() ** 1.7, x = u * half, y = H - 6 + far * (40 - Math.abs(u) * 12), size = 2.6 + (1 - far) * (2 + r() * 5); under += dot(x + 1.5, y + 3.5, size + 1.2); foam += dot(x, y, size, `opacity="${f(0.6 + (1 - far) * 0.4)}"`) }
  for (let i = 0; i < 10 + W / 6; i++) spray += dot((r() - 0.5) * W * 1.25, H + 12 + r() * 52, 1.4 + r() * 2.4)
  for (let i = 1; i < 5; i++) { const k = half * (0.85 + i * 0.17), drop = H + i * 13; rings += `M${f(-k)} ${f(drop - 8)}Q${f(-k * 0.5)} ${f(drop + 16)} 0 ${f(drop + 17)}T${f(k)} ${f(drop - 8)}` }
  const stones = !rocks ? '' : [-1, 1].flatMap((k) => [[k * (width / 2 + 0.12), -0.04, 0.26], [k * (width / 2 + 0.24), height * 0.5, 0.3], [k * (width / 2 + 0.26), height + 0.05, 0.24], [k * (width / 2 + 0.05), height + 0.32, 0.16]]).map(([u, v, s]) => boulder(u + (r() - 0.5) * 0.1, v + (r() - 0.5) * 0.1, s * (0.8 + r() * 0.4), r)).join('')
  return at(x, y, turn, `
    <path d="M${f(-half - 4)} ${f(H)}Q0 ${f(H + 46)} ${f(half + 4)} ${f(H)}Z" fill="#0b2f38" opacity=".45" filter="url(#soft)"/>
    <path d="${rings}" fill="none" stroke="#e3f4f2" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>
    <path d="${face}" fill="#4d9fa9" stroke="#1c4a55" stroke-width="3" stroke-linejoin="round"/>
    <g fill="none" stroke-linecap="round"><path d="${threads[0]}" stroke="#2f7f88" stroke-width="5" opacity=".7"/><path d="${threads[1]}" stroke="#9fd3d8" stroke-width="5" opacity=".8"/><path d="${threads[2]}" stroke="#d9f0f0" stroke-width="3.6" opacity=".9"/><path d="${threads[3]}" stroke="#fff" stroke-width="2.6"/></g>
    <path d="M${f(-half)} 0Q0 ${f(9)} ${f(half)} 0" fill="none" stroke="#12404c" stroke-width="7" opacity=".5"/><path d="M${f(-half + 3)} -2Q0 ${f(5)} ${f(half - 3)} -2" fill="none" stroke="#e9f7f6" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>
    ${stones}<g fill="#8fc4cb" opacity=".6">${under}</g><g fill="#fff">${foam}</g><g fill="#fff" opacity=".8">${spray}</g>
    ${mist ? `<ellipse cx="0" cy="${f(H + 14)}" rx="${f(half * 1.5)}" ry="${f(34 + H * 0.16)}" fill="#fff" opacity="${f(0.34 * mist)}" filter="url(#softer)"/>` : ''}`)
}

// Water that can be waded: a ford across a stream, or the margin of a pool. Its bed
// shows through it. It has no bank of its own unless one is given.
export function shallows(points, r, { bed = '#b3a57f', bank } = {}) {
  const d = curve(inPx(points), true), id = idOf('shallows', d), seed = Math.floor(r() * 1e9)
  const stones = ['', '', ''], net = []
  scatter(points, 0.17, { seed }).forEach(([x, y], i) => { const s = 1.6 + r() * 4.2; stones[i % 3] += `M${f(px(x) - s)} ${f(px(y))}a${f(s)} ${f(s * 0.72)} 0 1 0 ${f(s * 2)} 0a${f(s)} ${f(s * 0.72)} 0 1 0 ${f(-s * 2)} 0` })
  for (const [x, y] of scatter(points, 0.42, { seed: seed + 1 })) net.push(`M${f(px(x) - 13)} ${f(px(y))}q${f(5 + r() * 4)} ${f(-5 - r() * 4)} 13 0t${f(11 + r() * 5)} ${f((r() - 0.5) * 6)}`)
  return `<g>
    <clipPath id="${id}"><path d="${d}"/></clipPath>
    ${bank ? `<path d="${d}" fill="none" stroke="#2c2618" stroke-width="30" opacity=".3" filter="url(#soft)"/><g filter="url(#ink)"><path d="${d}" fill="${bed}" stroke="${bank}" stroke-width="11" stroke-linejoin="round"/></g>` : ''}
    <path d="${d}" fill="${bed}" opacity=".62" filter="url(#blur2)"/>
    <g clip-path="url(#${id})">
      <path d="${stones[0]}" fill="#6f6a58" opacity=".55"/><path d="${stones[1]}" fill="#d3c8a4" opacity=".6"/><path d="${stones[2]}" fill="#97907a" opacity=".6"/>
      <path d="${d}" fill="#58a8a4" opacity=".46"/>
      <rect width="100%" height="100%" filter="url(#glints)" opacity=".5"/>
      <path d="${net.join('')}" fill="none" stroke="#f2fbf7" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    </g>
    <path d="${d}" fill="none" stroke="#f2fbf7" stroke-width="2" stroke-dasharray="9 15 3 11" stroke-linecap="round" opacity=".4"/>
  </g>`
}

// Stones to step across on, `gap` apart along a line, each with the water round it
// unless they are not wet.
export function steppingStones(points, r, { size = 0.3, gap = 0.72, light = 56, wet = true } = {}) {
  return course(points).every(gap).map(([x, y, turn]) => {
    const n = 7 + Math.floor(r() * 3), s = px(size), ring = (k, shift = 0) => `M${stone.map(([u, v]) => `${f(u * k + shift)} ${f(v * k + shift)}`).join('L')}Z`
    const stone = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, d = s * (0.84 + r() * 0.3); return [Math.cos(a) * d * 1.08, Math.sin(a) * d * 0.86] }), h = 34 + r() * 14, l = light + (r() - 0.5) * 9
    return at(x + (r() - 0.5) * size * 0.4, y + (r() - 0.5) * size * 0.4, f((turn * 180) / Math.PI + 90 + (r() - 0.5) * 50), `
      <path d="${ring(1.16, 5)}" fill="${wet ? '#0b2f38' : '#000'}" opacity=".5" filter="url(#blur2)"/>${wet ? `<path d="${ring(1.2)}" fill="none" stroke="#eaf7f5" stroke-width="1.8" stroke-dasharray="11 9" stroke-linecap="round" opacity=".5"/>` : ''}
      <path d="${ring(1.04)}" fill="hsl(${f(h)} 9% ${f(l - 27)}%)" stroke="#191814" stroke-width="2.4" stroke-linejoin="round"/><path d="${ring(0.86, -2)}" fill="hsl(${f(h)} 9% ${f(l)}%)"/><path d="${ring(0.52, -4)}" fill="hsl(${f(h)} 10% ${f(l + 8)}%)" opacity=".7"/>`)
  }).join('')
}

// A bridge of planks from one place to another, on two beams or slung on ropes.
export function footbridge([ax, ay], [bx, by], r, { width = 1, ropes = false, missing = 0 } = {}) {
  const L = px(Math.hypot(bx - ax, by - ay)), W = px(width), turn = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI, a = (-turn * Math.PI) / 180, fall = ropes ? [16, 24] : [8, 12], shift = `${f(fall[0] * Math.cos(a) - fall[1] * Math.sin(a))} ${f(fall[0] * Math.sin(a) + fall[1] * Math.cos(a))}`
  const sag = ropes ? W * 0.12 : 0, n = Math.max(2, Math.round(L / 13)), step = L / n, at2 = (u) => sag * Math.sin((u / L) * Math.PI)
  let planks = '', shades = '', nails = ''
  for (let i = 0; i < n; i++) {
    if (r() < missing) continue
    const u = i * step, h = W - at2(u) * 1.6 + (r() - 0.5) * 5, skew = (r() - 0.5) * 3, box = `M${f(u + 1)} ${f(-h / 2 + skew)}L${f(u + step - 1.4)} ${f(-h / 2 - skew)}L${f(u + step - 1.4)} ${f(h / 2 - skew)}L${f(u + 1)} ${f(h / 2 + skew)}Z`
    shades += box
    planks += `<path d="${box}" fill="hsl(${f(27 + r() * 9)} ${f(26 + r() * 12)}% ${f(33 + r() * 13)}%)"/><path d="M${f(u + step * 0.45)} ${f(-h / 2 + 5)}v${f(h - 10)}" stroke="#2a1a0c" stroke-width="1" opacity=".4"/>`
    nails += dot(u + step / 2, -h / 2 + 6, 1.2) + dot(u + step / 2, h / 2 - 6, 1.2)
  }
  const rail = (k) => `M0 ${f((k * W) / 2)}Q${f(L / 2)} ${f(k * (W / 2 - sag * 2))} ${f(L)} ${f((k * W) / 2)}`, post = (u, k) => dot(u, (k * W) / 2, ropes ? 6.5 : 5, 'fill="#5a3e22" stroke="#1a1008" stroke-width="2.4"') + dot(u - 1.4, (k * W) / 2 - 1.6, 2, 'fill="#a9845a"')
  const knots = Math.round(L / 34), ties = ropes ? Array.from({ length: knots }, (_, i) => { const u = ((i + 0.5) / knots) * L; return [-1, 1].map((k) => `M${f(u)} ${f(k * (W / 2 - at2(u)))}l${f((r() - 0.5) * 4)} ${f(-k * 9)}`).join('') }).join('') : ''
  return at(ax, ay, f(turn), `<path d="${shades}" transform="translate(${shift})" fill="#000" opacity="${ropes ? 0.35 : 0.45}" filter="url(#${ropes ? 'soft' : 'blur2'})"/>
    ${ropes ? '' : `<path d="M-6 ${f(-W * 0.32)}H${f(L + 6)}M-6 ${f(W * 0.32)}H${f(L + 6)}" stroke="#2a1a0c" stroke-width="11"/>`}
    <g stroke="#1a1008" stroke-width="1.8" stroke-linejoin="round">${planks}</g><g fill="#120b05" opacity=".7">${nails}</g>
    ${ropes ? `<path d="${ties}" stroke="#8d7446" stroke-width="2.4"/>` : ''}
    <g fill="none" stroke-linecap="round"><path d="${rail(-1)}${rail(1)}" stroke="#1a1008" stroke-width="${ropes ? 6 : 8}"/><path d="${rail(-1)}${rail(1)}" stroke="${ropes ? '#b79b62' : '#8a6440'}" stroke-width="${ropes ? 3.2 : 4.6}" ${ropes ? 'stroke-dasharray="5 2.4"' : ''}/></g>
    ${[-1, 1].map((k) => post(0, k) + post(L, k)).join('')}`)
}

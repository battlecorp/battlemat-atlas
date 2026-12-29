// What people set up out of doors: tents and bedding, stakes and lookouts, lights,
// and the stalls and fountains of a market. A thing with a front has it down the page
// at turn 0. Sizes are in cells, and r is a seeded generator.
import { px, f, TAU, at, cast, curve, pick, whole } from './drawing.mjs'
import { course } from '../core/geometry.mjs'
import { blend } from '../core/color.mjs'
import { idOf } from '../core/random.mjs'

const INK = '#1a120a', named = (kind, all, what) => { if (!all.includes(kind)) throw new Error(`there is no such ${what} as ${kind}: choose from ${all.join(', ')}`) }
// A colour in more or less light, from -1 to 1.
const lit = (color, k) => (k > 0 ? blend(color, '#fff6dc', Math.min(0.9, k)) : blend(color, '#0f0904', Math.min(0.9, -k)))
// How far something turned by so many degrees, that faces [nx, ny] before it is, looks
// towards the light at the top left.
const facing = (nx, ny, turn) => { const a = (turn * Math.PI) / 180; return -(nx * Math.cos(a) - ny * Math.sin(a) + nx * Math.sin(a) + ny * Math.cos(a)) / 1.4142 }
const go = (points, closed) => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${closed ? 'Z' : ''}`

// ---- Tents and beds ----------------------------------------------------------
const TENTS = ['ridge', 'bell', 'lean']
// A tent with its door to the front: a ridge tent, a bell tent about one pole, or a
// sheet leaning on two. worn is how patched it is, from 0 to 1, and one that is down
// lies over its poles.
export function tent(x, y, turn = 0, r, { kind = 'ridge', w = 1.9, d = 2.5, color = '#b7a37a', trim, worn = 0, down = false } = {}) {
  named(kind, TENTS, 'tent')
  const W = px(w) / 2, D = px(d) / 2, [sx, sy] = cast(turn, 12, 16), rope = (a, b) => { ropes += `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`; pegs += `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="3" fill="#5a4026" stroke="${INK}" stroke-width="1.4"/>` }
  let ropes = '', pegs = '', body = '', shape = ''
  if (down) {
    // Cloth in a heap, with folds running out from where it snagged.
    const n = 17, tops = [[-W * (0.2 + r() * 0.3), -D * (0.2 + r() * 0.2)], [W * (0.1 + r() * 0.3), D * (0.15 + r() * 0.25)]], rim = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, k = 0.78 + r() * 0.34; return [Math.cos(a) * W * k, Math.sin(a) * D * k * 0.86] })
    shape = curve(rim, true)
    for (let i = 0; i < n; i++) { const a = rim[i], b = rim[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], long = Math.hypot(...m) || 1, top = tops[Math.hypot(m[0] - tops[0][0], m[1] - tops[0][1]) < Math.hypot(m[0] - tops[1][0], m[1] - tops[1][1]) ? 0 : 1]; body += `<path d="${go([tops[0], tops[1], a, b], true)}" fill="${lit(color, -0.2)}"/><path d="${go([top, a, b], true)}" fill="${lit(color, facing(m[0] / long, m[1] / long, turn) * 0.24 + (i % 2 ? -0.18 : 0.08) + (r() - 0.5) * 0.12)}"/>` }
    const poles = [[-W * 0.9, -D * 0.5, W * 0.5, D * 0.95], [-W * 0.5, D * 0.8, W * 1.05, -D * 0.3]].map(([a, b, c, e]) => `M${f(a)} ${f(b)}L${f(c)} ${f(e)}`).join('')
    return at(x, y, turn, `<path d="${shape}" transform="translate(${f(sx * 0.5)} ${f(sy * 0.5)})" opacity=".45" filter="url(#soft)"/><path d="${poles}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="${poles}" stroke="#7d5c38" stroke-width="5" stroke-linecap="round"/><clipPath id="${idOf('tent', shape)}"><path d="${shape}"/></clipPath><g clip-path="url(#${idOf('tent', shape)})"><path d="${shape}" fill="${lit(color, -0.24)}"/>${body}</g><path d="${shape}" fill="none" stroke="${INK}" stroke-width="3"/>`)
  }
  if (kind === 'bell') {
    const n = 12, rim = Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * TAU + Math.PI / 2; return [Math.cos(a) * W, Math.sin(a) * D] })
    shape = go(rim, true)
    rim.forEach((a, i) => { const b = rim[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], long = Math.hypot(...m); body += `<path d="${go([[0, 0], a, b], true)}" fill="${lit(trim && i % 2 ? trim : color, facing(m[0] / long, m[1] / long, turn) * 0.34 + (r() - 0.5) * 0.05)}" stroke="${INK}" stroke-opacity=".25" stroke-width="1.2"/>`; rope(a, [a[0] * 1.24, a[1] * 1.24]) })
    const [a, b] = [rim[n - 1], rim[0]]
    body += `<path d="${go([[0, D * 0.36], [a[0] * 0.8, D * 0.97], [b[0] * 0.8, D * 0.97]], true)}" fill="#150e08"/><path d="${go([[0, D * 0.36], [a[0] * 0.8, D * 0.97], a], true)}" fill="${lit(color, 0.22)}" stroke="${INK}" stroke-width="1.4"/><path d="${go([[0, D * 0.36], [b[0] * 0.8, D * 0.97], b], true)}" fill="${lit(color, 0.12)}" stroke="${INK}" stroke-width="1.4"/><circle r="6" fill="#7d5c38" stroke="${INK}" stroke-width="2.4"/><circle cx="-1.6" cy="-1.6" r="2" fill="#d8b98a"/>`
  } else {
    const sag = 0.07, ridge = kind === 'ridge', side = (k) => `M0 ${f(-D)}L${f(k * W)} ${f(-D)}Q${f(k * W * (1 - sag * 1.6))} 0 ${f(k * W)} ${f(D)}L0 ${f(D)}Z`
    shape = `M${f(-W)} ${f(-D)}L${f(W)} ${f(-D)}Q${f(W * (1 - sag * 1.6))} 0 ${f(W)} ${f(D)}L${f(-W)} ${f(D)}Q${f(-W * (1 - sag * 1.6))} 0 ${f(-W)} ${f(-D)}Z`
    if (ridge) {
      let folds = ''
      for (const k of [-1, 1]) { body += `<path d="${side(k)}" fill="${lit(color, facing(k, 0, turn) * 0.36)}"/>`; for (let i = 1; i < 5; i++) { const v = -D + (i / 5) * 2 * D + (r() - 0.5) * 12; folds += `M${f(k * 3)} ${f(v)}Q${f(k * W * 0.5)} ${f(v + (r() - 0.5) * 10)} ${f(k * W * 0.96)} ${f(v + (r() - 0.5) * 22)}` } if (trim) body += `<path d="M${f(k * W * 0.8)} ${f(-D)}L${f(k * W)} ${f(-D)}Q${f(k * W * (1 - sag * 1.6))} 0 ${f(k * W)} ${f(D)}L${f(k * W * 0.8)} ${f(D)}Q${f(k * W * 0.72)} 0 ${f(k * W * 0.8)} ${f(-D)}Z" fill="${lit(trim, facing(k, 0, turn) * 0.3)}"/>` }
      body += `<path d="${folds}" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".22"/><path d="M0 ${f(D * 0.44)}L${f(-W * 0.36)} ${f(D)}L${f(W * 0.36)} ${f(D)}Z" fill="#150e08"/><path d="M0 ${f(D * 0.44)}L${f(-W * 0.36)} ${f(D)}L${f(-W * 0.58)} ${f(D * 0.93)}Z" fill="${lit(color, 0.26)}" stroke="${INK}" stroke-width="1.4"/><path d="M0 ${f(D * 0.44)}L${f(W * 0.36)} ${f(D)}L${f(W * 0.58)} ${f(D * 0.93)}Z" fill="${lit(color, 0.1)}" stroke="${INK}" stroke-width="1.4"/><path d="M0 ${f(-D - 7)}L0 ${f(D + 8)}" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/><path d="M0 ${f(-D - 7)}L0 ${f(D * 0.46)}" stroke="${lit(color, 0.42)}" stroke-width="3" stroke-linecap="round"/><path d="M0 ${f(D * 0.46)}L0 ${f(D + 8)}" stroke="#7d5c38" stroke-width="3" stroke-linecap="round"/>`
      for (const k of [-1, 1]) for (const v of [-1, 0, 1]) rope([k * W * (v ? 1 : 0.92), v * D], [k * (W + 20), v * (D + 7)])
    } else {
      // It is highest at the front, so its back lies towards the ground.
      body = `<path d="${shape}" fill="${lit(color, facing(0, -1, turn) * 0.3)}"/><path d="${[0.25, 0.5, 0.75].map((t) => { const u = -W + t * 2 * W; return `M${f(u)} ${f(-D)}Q${f(u + (r() - 0.5) * 16)} 0 ${f(u + (r() - 0.5) * 10)} ${f(D)}` }).join('')}" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".24"/><path d="M${f(-W)} ${f(D)}L${f(W)} ${f(D)}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M${f(-W)} ${f(D)}L${f(W)} ${f(D)}" stroke="#7d5c38" stroke-width="3.6" stroke-linecap="round"/>${[-1, 1].map((k) => `<circle cx="${f(k * W * 0.96)}" cy="${f(D)}" r="5" fill="#7d5c38" stroke="${INK}" stroke-width="2"/>`).join('')}`
      for (const k of [-1, 1]) { rope([k * W, D], [k * (W + 6), D + 24]); rope([k * W, -D], [k * (W + 8), -D - 8]) }
    }
  }
  for (let i = 0; i < Math.round(worn * 5); i++) { const u = (r() - 0.5) * W * 1.5, v = (r() - 0.6) * D * 1.3, s = 7 + r() * 7, a = Math.floor(r() * 40); body += `<g transform="translate(${f(u)} ${f(v)}) rotate(${a})"><rect x="${f(-s)}" y="${f(-s)}" width="${f(s * 2)}" height="${f(s * 1.7)}" fill="${lit(color, (r() - 0.6) * 0.5)}" stroke="${INK}" stroke-width="1.3" stroke-dasharray="4 2.6"/></g>` }
  return at(x, y, turn, `<path d="${shape}" transform="translate(${f(sx)} ${f(sy)})" opacity=".5" filter="url(#soft)"/><path d="${ropes}" stroke="#d9cba6" stroke-width="1.7"/>${pegs}${body}<path d="${shape}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`)
}
// Blankets laid out to sleep in, with the head up the page at turn 0.
export function bedroll(x, y, turn = 0, r, { color = pick(r, ['#7a4a3a', '#4f6272', '#6b6a3f', '#8a6a42']) } = {}) {
  const [sx, sy] = cast(turn, 4, 6)
  return at(x, y, turn, `<rect x="-24" y="-56" width="48" height="112" rx="9" transform="translate(${f(sx)} ${f(sy)})" opacity=".4" filter="url(#blur2)"/><rect x="-24" y="-56" width="48" height="112" rx="9" fill="#cbb98f" stroke="${INK}" stroke-width="2.6"/><rect x="-17" y="-50" width="34" height="19" rx="8" fill="#e6dcc0" stroke="${INK}" stroke-width="1.6"/><path d="M-24 -24L24 -28L24 48Q24 56 15 56L-15 56Q-24 56 -24 48Z" fill="${color}" stroke="${INK}" stroke-width="2"/><path d="M-24 -24L24 -28L24 -15L-24 -10Z" fill="${lit(color, 0.3)}" stroke="${INK}" stroke-width="1.4"/><path d="M-10 0Q-14 24 -8 48M8 -4Q13 20 7 50" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".3"/>`)
}

// ---- Stakes and lookouts -------------------------------------------------------
// A wall of sharpened stakes along a line. gone is the share of them that is missing.
export function palisade(points, r, { post = 0.24, gone = 0, color = '#7d5a36' } = {}) {
  const way = course(points), n = Math.max(2, Math.round(way.length / post)), s = px(post) * 0.5
  let shade = '', stakes = ''
  for (let i = 0; i <= n; i++) {
    const [x, y] = way.at((i / n) * way.length), cx = px(x) + (r() - 0.5) * 3, cy = px(y) + (r() - 0.5) * 3, k = s * (0.92 + r() * 0.2), hue = lit(color, (r() - 0.5) * 0.3), turn = r() * 60, lost = r() < gone
    if (lost) continue
    shade += `M${f(cx - k)} ${f(cy)}l${f(k * 2)} 0l14 19l${f(-k * 2)} 0Z`
    // The point is cut with six strokes of an axe, and three of them face the light.
    stakes += `<g transform="translate(${f(cx)} ${f(cy)})"><circle r="${f(k)}" fill="${lit(hue, -0.3)}" stroke="${INK}" stroke-width="2.2"/>${Array.from({ length: 6 }, (_, j) => { const a = ((turn + j * 60) * Math.PI) / 180, b = a + TAU / 6, m = a + TAU / 12; return `<path d="M0 0L${f(Math.cos(a) * k * 0.8)} ${f(Math.sin(a) * k * 0.8)}L${f(Math.cos(b) * k * 0.8)} ${f(Math.sin(b) * k * 0.8)}Z" fill="${lit('#c9a26a', -(Math.cos(m) + Math.sin(m)) * 0.3)}"/>` }).join('')}</g>`
  }
  return `<g><g filter="url(#soft)" opacity=".45">${whole}<path d="${shade}"/></g>${stakes}</g>`
}
// A lookout on four legs, seen from over it, with a ladder down its front.
export function lookout(x, y, turn = 0, r, { size = 1.7, flag } = {}) {
  const s = px(size) / 2, [sx, sy] = cast(turn, 22, 30), planks = Array.from({ length: 6 }, (_, i) => `<rect x="${f(-s + 5)}" y="${f(-s + 5 + (i * (s * 2 - 10)) / 6)}" width="${f(s * 2 - 10)}" height="${f((s * 2 - 10) / 6 - 1.5)}" fill="${lit('#8d6a42', (r() - 0.5) * 0.36)}"/>`).join('')
  const rails = `M${f(-s)} ${f(-s)}H${f(s)}V${f(s)}H16M-16 ${f(s)}H${f(-s)}Z`, rungs = Array.from({ length: 5 }, (_, i) => `M-13 ${f(s + 2 + i * 9)}H13`).join('')
  return at(x, y, turn, `<rect x="${f(-s)}" y="${f(-s)}" width="${f(s * 2)}" height="${f(s * 2)}" transform="translate(${f(sx)} ${f(sy)})" opacity=".5" filter="url(#soft)"/><path d="M-13 ${f(s - 4)}V${f(s + 46)}M13 ${f(s - 4)}V${f(s + 46)}${rungs}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M-13 ${f(s - 4)}V${f(s + 46)}M13 ${f(s - 4)}V${f(s + 46)}${rungs}" stroke="#8d6a42" stroke-width="3.6" stroke-linecap="round"/><rect x="${f(-s)}" y="${f(-s)}" width="${f(s * 2)}" height="${f(s * 2)}" fill="#2a1c10"/>${planks}<path d="${rails}" fill="none" stroke="${INK}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><path d="${rails}" fill="none" stroke="#a07b4e" stroke-width="5.6" stroke-linejoin="round" stroke-linecap="round"/>${[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => `<circle cx="${f(i * s)}" cy="${f(j * s)}" r="7.5" fill="#8d6a42" stroke="${INK}" stroke-width="2.4"/><circle cx="${f(i * s - 1.6)}" cy="${f(j * s - 1.6)}" r="2.6" fill="#d2b083"/>`).join('')}${flag ? `<g transform="translate(${f(s * 0.35)} ${f(-s * 0.35)}) rotate(${-turn + 14})"><path d="M0 -8Q16 -14 30 -7T54 -3L46 1L54 6Q34 3 24 8T0 8Z" fill="${flag}" stroke="${INK}" stroke-width="2"/><circle r="4.6" fill="#3b2814" stroke="${INK}" stroke-width="2"/></g>` : ''}`)
}
// A torch on a stake, with the light it throws if it is lit.
export const torch = (x, y, { lit: burning = true, reach = 1.6 } = {}) => at(x, y, 0, `${burning ? `<circle r="${px(reach)}" fill="url(#warm)" opacity=".75"/>` : ''}<ellipse cx="6" cy="8" rx="9" ry="7" opacity=".4" filter="url(#blur2)"/><circle r="6.6" fill="#4b331c" stroke="${INK}" stroke-width="2.4"/>${burning ? '<circle r="8" fill="#ff8a24" opacity=".9"/><path d="M-5 3Q-8 -5 -1 -11Q1 -5 5 -6Q8 1 3 5Q-1 8 -5 3Z" fill="#ffd34d"/><circle cx="-.6" cy="-.6" r="2.7" fill="#fff6d2"/>' : '<circle r="3.4" fill="#16100a"/>'}`)

// ---- Markets -------------------------------------------------------------------
const CLOTHS = [['#a8402e', '#ece0c4'], ['#3f6a7d', '#ece0c4'], ['#6e7f3c', '#ece0c4'], ['#b98a2e', '#f0e4c6'], ['#7a4a72', '#e8dcc4'], ['#4a4f63', '#c9a45a']]
const some = (r, n, w, d, draw) => { let s = ''; for (let i = 0; i < n; i++) s += draw((r() - 0.5) * w, (r() - 0.5) * d); return s }
const heap = (r, w, d, colors, size = 4.4) => some(r, Math.round((w * d) / 46), w - size * 2, d - size * 2, (u, v) => `<circle cx="${f(u)}" cy="${f(v)}" r="${f(size * (0.85 + r() * 0.3))}" fill="${pick(r, colors)}" stroke="${INK}" stroke-width="1.1"/>`)
// What is laid out on a counter w by d pixels, about its middle.
const GOODS = {
  fruit: (r, w, d) => { const n = Math.max(2, Math.round(w / 34)), one = w / n; return Array.from({ length: n }, (_, i) => `<g transform="translate(${f(-w / 2 + (i + 0.5) * one)} 0)"><rect x="${f(-one / 2 + 2)}" y="${f(-d / 2 + 3)}" width="${f(one - 4)}" height="${f(d - 6)}" rx="3" fill="#8a6437" stroke="${INK}" stroke-width="1.5"/>${heap(r, one - 6, d - 10, [['#c23b2a', '#d9573a'], ['#8fae3a', '#b2c653'], ['#e0952c', '#efb245'], ['#7a3f6c', '#94588a']][Math.floor(r() * 4)])}</g>`).join('') },
  bread: (r, w, d) => Array.from({ length: Math.round(w / 15) }, (_, i) => `<g transform="translate(${f(-w / 2 + 9 + i * 15)} ${f((i % 2 ? 1 : -1) * d * 0.17)}) rotate(${f(70 + r() * 40)})"><ellipse rx="9.5" ry="5.6" fill="${pick(r, ['#c98f4c', '#b67a3a', '#d9a764'])}" stroke="${INK}" stroke-width="1.4"/><path d="M-4 -3l3 6M1 -4l3 6" stroke="#f0d3a0" stroke-width="1.4"/></g>`).join(''),
  fish: (r, w, d) => Array.from({ length: Math.round(w / 12) }, (_, i) => `<g transform="translate(${f(-w / 2 + 8 + i * 12)} ${f((r() - 0.5) * d * 0.2)}) rotate(${f(84 + r() * 14)})"><path d="M-12 0Q-3 -6 9 0Q-3 6 -12 0ZM8 0l6 -4.4v8.8Z" fill="${pick(r, ['#b9c6cc', '#9aaeb8', '#d3d9d6'])}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/><circle cx="-8" cy="-.8" r="1"/></g>`).join(''),
  cloth: (r, w, d) => Array.from({ length: Math.round(w / 14) }, (_, i) => { const c = pick(r, ['#9c3540', '#35607a', '#c79a3a', '#5a7040', '#77497a', '#d8ccb0']); return `<rect x="${f(-w / 2 + 3 + i * 14)}" y="${f(-d * 0.4 + r() * 3)}" width="11" height="${f(d * 0.78)}" rx="4.5" fill="${c}" stroke="${INK}" stroke-width="1.4"/><path d="M${f(-w / 2 + 6 + i * 14)} ${f(-d * 0.34)}v${f(d * 0.62)}" stroke="${lit(c, 0.4)}" stroke-width="1.8"/>` }).join(''),
  pots: (r, w, d) => Array.from({ length: Math.round(w / 19) }, (_, i) => { const c = pick(r, ['#a8623a', '#8a4e30', '#6b7c8a', '#c08a58']), k = 6.4 + r() * 2.4; return `<g transform="translate(${f(-w / 2 + 11 + i * 19)} ${f((r() - 0.5) * (d - 22))})"><circle r="${f(k)}" fill="${c}" stroke="${INK}" stroke-width="1.6"/><circle r="${f(k * 0.46)}" fill="#1c120a"/><path d="M${f(-k * 0.7)} ${f(-k * 0.1)}A${f(k * 0.7)} ${f(k * 0.7)} 0 0 1 ${f(-k * 0.1)} ${f(-k * 0.7)}" fill="none" stroke="${lit(c, 0.6)}" stroke-width="1.6"/></g>` }).join(''),
  arms: (r, w, d) => Array.from({ length: Math.round(w / 17) }, (_, i) => `<g transform="translate(${f(-w / 2 + 10 + i * 17)} 0) rotate(${f(-6 + r() * 12)})">${i % 3 === 1 ? `<circle r="8.4" fill="${pick(r, ['#8a2a22', '#33506e', '#4e6638'])}" stroke="${INK}" stroke-width="1.7"/><circle r="2.8" fill="#c9ccd0" stroke="${INK}" stroke-width="1"/>` : `<path d="M0 ${f(-d * 0.4)}V${f(d * 0.22)}" stroke="${INK}" stroke-width="5.4"/><path d="M0 ${f(-d * 0.4)}V${f(d * 0.22)}" stroke="#c9ced3" stroke-width="3"/><path d="M-6 ${f(d * 0.2)}H6M0 ${f(d * 0.2)}V${f(d * 0.4)}" stroke="#7a5528" stroke-width="3.2" stroke-linecap="round"/>`}</g>`).join(''),
  potions: (r, w, d) => some(r, Math.round(w / 9), w - 12, d - 12, (u, v) => { const c = pick(r, ['#4f9a6a', '#8a4fb0', '#c9503f', '#4a86c4', '#d9b13f']); return `<g transform="translate(${f(u)} ${f(v)})"><circle r="4.8" fill="${c}" stroke="${INK}" stroke-width="1.3"/><circle r="1.9" fill="#d8c8a0" stroke="${INK}" stroke-width=".8"/><circle cx="-2" cy="-2.2" r="1.1" fill="#fff" opacity=".75"/></g>` }),
}
export const WARES = Object.keys(GOODS)
// A market stall with its counter to the front and an awning over the rest. goods is
// what it sells.
export function stall(x, y, turn = 0, r, { w = 2, d = 1.35, goods = 'fruit', colors = pick(r, CLOTHS), awning = true } = {}) {
  named(goods, WARES, 'goods')
  const W = px(w), D = px(d), deep = Math.min(px(0.62), D * 0.5), [sx, sy] = cast(turn, 9, 13), n = Math.max(4, Math.round(w / 0.24)), one = W / n, back = awning ? D - deep * 0.62 : 0
  const counter = `<g transform="translate(0 ${f(D / 2 - deep / 2)})"><rect x="${f(-W / 2)}" y="${f(-deep / 2)}" width="${f(W)}" height="${f(deep)}" rx="3" fill="#8d6538" stroke="${INK}" stroke-width="3"/><path d="M${f(-W / 2 + 4)} ${f(-deep / 6)}H${f(W / 2 - 4)}M${f(-W / 2 + 4)} ${f(deep / 6)}H${f(W / 2 - 4)}" stroke="${INK}" stroke-width="1.2" opacity=".35"/><g transform="translate(0 ${f(deep * (awning ? 0.14 : 0))})">${GOODS[goods](r, W - 12, deep * (awning ? 0.72 : 0.92))}</g></g>`
  let cloth = '', hem = `M${f(-W / 2 - 4)} ${f(-D / 2)}V${f(-D / 2 + back)}`
  if (awning) {
    for (let i = 0; i < n; i++) { const u = -W / 2 - 4 + (i * (W + 8)) / n, wide = (W + 8) / n; cloth += `<path d="M${f(u)} ${f(-D / 2)}h${f(wide)}v${f(back)}q${f(-wide / 2)} 9 ${f(-wide)} 0Z" fill="${lit(colors[i % 2], facing(0, 1, turn) * 0.2 + 0.04)}"/>`; hem += `q${f(wide / 2)} 9 ${f(wide)} 0` }
    cloth = `<path d="${hem}V${f(-D / 2)}Z" transform="translate(${f(sx * 0.7)} ${f(sy * 0.7)})" opacity=".45" filter="url(#blur2)"/>${cloth}<path d="M${f(-W / 2 - 4)} ${f(-D / 2 + back * 0.36)}H${f(W / 2 + 4)}M${f(-W / 2 - 4)} ${f(-D / 2 + back * 0.7)}H${f(W / 2 + 4)}" stroke="#000" stroke-width="7" opacity=".08"/><path d="${hem}V${f(-D / 2)}Z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${[-1, 1].map((k) => `<circle cx="${f(k * (W / 2))}" cy="${f(-D / 2 + 3)}" r="4.4" fill="#8d6538" stroke="${INK}" stroke-width="1.8"/>`).join('')}`
  }
  return at(x, y, turn, `<rect x="${f(-W / 2)}" y="${f(awning ? -D / 2 : D / 2 - deep)}" width="${f(W)}" height="${f(awning ? D : deep)}" transform="translate(${f(sx)} ${f(sy)})" opacity=".45" filter="url(#soft)"/>${counter}${cloth}`)
}
// Goods set out on a cloth on the ground.
export function blanket(x, y, turn = 0, r, { w = 1.3, d = 0.95, goods = 'pots', color = pick(r, CLOTHS)[0] } = {}) {
  named(goods, WARES, 'goods')
  const W = px(w), D = px(d)
  return at(x, y, turn, `<rect x="${f(-W / 2)}" y="${f(-D / 2)}" width="${f(W)}" height="${f(D)}" transform="translate(2 4)" opacity=".35" filter="url(#blur2)"/><rect x="${f(-W / 2)}" y="${f(-D / 2)}" width="${f(W)}" height="${f(D)}" rx="4" fill="${color}" stroke="${INK}" stroke-width="2.2"/><rect x="${f(-W / 2 + 6)}" y="${f(-D / 2 + 6)}" width="${f(W - 12)}" height="${f(D - 12)}" fill="none" stroke="${lit(color, 0.5)}" stroke-width="2" stroke-dasharray="6 4"/>${GOODS[goods](r, W - 22, D - 22)}`)
}
// A stone basin with a spout in the middle of it.
export function fountain(x, y, radius = 1, r, { hue = 32, light = 58 } = {}) {
  const R = px(radius), n = Math.max(10, Math.round(radius * 14)), ring = (a, b, l) => Array.from({ length: n }, (_, i) => { const p = (i / n) * TAU, q = ((i + 1) / n) * TAU, m = (p + q) / 2, on = (k, t) => `${f(Math.cos(t) * k)} ${f(Math.sin(t) * k)}`; return `<path d="M${on(a, p)}A${f(a)} ${f(a)} 0 0 1 ${on(a, q)}L${on(b, q)}A${f(b)} ${f(b)} 0 0 0 ${on(b, p)}Z" fill="hsl(${hue} 9% ${f(l - (Math.cos(m) + Math.sin(m)) * 8 + (r() - 0.5) * 6)}%)" stroke="#221c16" stroke-width="1.6"/>` }).join('')
  return at(x, y, 0, `<circle r="${f(R)}" transform="translate(9 13)" opacity=".45" filter="url(#soft)"/>${ring(R, R * 0.8, light)}<circle r="${f(R * 0.8)}" fill="#1f6a78" stroke="#1b1611" stroke-width="3"/><circle r="${f(R * 0.7)}" fill="#3a93a1"/><path d="M${f(-R * 0.76)} ${f(-R * 0.1)}A${f(R * 0.77)} ${f(R * 0.77)} 0 0 1 ${f(R * 0.2)} ${f(-R * 0.74)}" fill="none" stroke="#0d3a44" stroke-width="${f(R * 0.1)}" opacity=".5"/>${[0.36, 0.5, 0.63].map((k, i) => `<circle r="${f(R * k)}" fill="none" stroke="#e6f7f6" stroke-width="1.8" stroke-dasharray="${f(R * (0.2 + i * 0.08))} ${f(R * 0.16)}" opacity="${0.7 - i * 0.17}"/>`).join('')}<circle cx="4" cy="6" r="${f(R * 0.24)}" opacity=".35" filter="url(#blur2)"/>${ring(R * 0.23, R * 0.1, light + 8)}<circle r="${f(R * 0.12)}" fill="#dff5f5" stroke="#5e8f98" stroke-width="1.4"/><circle cx="${f(-R * 0.03)}" cy="${f(-R * 0.03)}" r="${f(R * 0.05)}" fill="#fff"/>`)
}

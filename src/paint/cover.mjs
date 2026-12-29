// What lies on open ground: leaf litter, moss, brambles, mud and tracks. Each covers
// an area (an outline of points in cells) and thins out towards its edge. Where a
// leaf lies depends on the ground under it, so an outline can be redrawn without
// disturbing what is left in it. r is a seeded generator, used once for all of it.
import { px, f, dot, curve, inPx, whole } from './drawing.mjs'
import { boulder } from './terrain.mjs'
import { rng, noise, seedAt } from '../core/random.mjs'
import { smooth, course, scatter } from '../core/geometry.mjs'
import { offEdge } from '../core/polygon.mjs'

const tone = (h, s, l) => `hsl(${f(h)} ${f(s)}% ${f(l)}%)`
const once = (r) => Math.floor(r() * 1e6)
// Places over an area with a luck of their own, fewer of them near its edge and where
// the ground happens to be bare.
const strewn = (area, gap, seed, { edge = 0.5, bare = 0.5 } = {}) => scatter(area, gap, { seed, stray: 0.95 }).flatMap(([x, y]) => {
  const luck = rng(seedAt(x, y, seed)), full = Math.min(1, (offEdge(area, [x, y]) + 0.05) / edge) * Math.min(1, noise(x * 0.9, y * 0.9, seed) * 2 + 1 - bare * 2)
  return luck() < full ? [[x, y, luck]] : []
})

// Fallen leaves. hues are the ends of the range of their colours.
export function leaves(area, r, { density = 1, hues = [16, 50], size = 0.075 } = {}) {
  const seed = once(r), tones = Array.from({ length: 6 }, () => ''), n = tones.length
  let shade = '', ribs = ''
  for (const [x, y, luck] of strewn(area, 0.17 / Math.sqrt(density), seed)) {
    const a = luck() * 6.283, s = px(size) * (0.7 + luck() * 0.7), c = Math.cos(a) * s, d = Math.sin(a) * s, w = 0.42 + luck() * 0.3, [u, v] = [px(x), px(y)]
    const leaf = `M${f(u - c)} ${f(v - d)}Q${f(u - d * w)} ${f(v + c * w)} ${f(u + c)} ${f(v + d)}Q${f(u + d * w)} ${f(v - c * w)} ${f(u - c)} ${f(v - d)}Z`
    tones[Math.floor(luck() * n)] += leaf
    if (luck() < 0.4) shade += `M${f(u - c + 1.5)} ${f(v - d + 2.5)}L${f(u + c + 1.5)} ${f(v + d + 2.5)}`
    if (luck() < 0.5) ribs += `M${f(u - c * 0.8)} ${f(v - d * 0.8)}L${f(u + c * 1.25)} ${f(v + d * 1.25)}`
  }
  return `<g><path d="${curve(inPx(area), true)}" fill="${tone(hues[0] + 8, 38, 20)}" opacity="${f(0.26 * Math.min(1.6, density))}" filter="url(#softer)"/><path d="${shade}" stroke="#000" stroke-width="5" stroke-linecap="round" opacity=".26"/>
    ${tones.map((d, i) => `<path d="${d}" fill="${tone(hues[0] + ((hues[1] - hues[0]) * i) / (n - 1), 46 + (i % 3) * 8, 27 + ((i * 7) % n) * 4.4)}" stroke="#1f1208" stroke-width=".9" stroke-opacity=".6"/>`).join('')}<path d="${ribs}" stroke="#1f1208" stroke-width=".9" opacity=".45"/></g>`
}

// Moss, in cushions that run together.
export function moss(area, r, { density = 1, hue = 82 } = {}) {
  const seed = once(r), cushions = strewn(area, 0.24 / Math.sqrt(density), seed, { edge: 0.35, bare: 0.72 })
  const layer = (dx, dy, k, share = 1) => cushions.map(([x, y], i) => { const luck = rng(seedAt(x, y, seed + 5)), s = px(0.09 + luck() * 0.13) * k; return (i % 7) / 7 < share ? `M${f(px(x) + dx * s - s)} ${f(px(y) + dy * s)}a${f(s)} ${f(s * 0.86)} 0 1 0 ${f(s * 2)} 0a${f(s)} ${f(s * 0.86)} 0 1 0 ${f(-s * 2)} 0` : '' }).join('')
  let tufts = ''
  for (const [x, y] of cushions) { const luck = rng(seedAt(x, y, seed + 9)); for (let k = 0; k < 4; k++) tufts += `M${f(px(x + (luck() - 0.5) * 0.24))} ${f(px(y + (luck() - 0.5) * 0.2))}h0` }
  return `<g><path d="${layer(0.1, 0.16, 1.25)}" fill="#0e1a06" opacity=".32" filter="url(#blur2)"/><path d="${layer(0, 0, 1)}" fill="${tone(hue + 10, 36, 23)}"/><path d="${layer(-0.14, -0.16, 0.74)}" fill="${tone(hue, 42, 31)}"/><path d="${layer(-0.3, -0.34, 0.4, 0.8)}" fill="${tone(hue - 8, 48, 42)}" opacity=".8"/><path d="${tufts}" stroke="${tone(hue - 12, 56, 58)}" stroke-width="2.2" stroke-linecap="round" opacity=".5"/></g>`
}

// Brambles: canes that arch over one another, with their thorns and leaves.
export function brambles(area, r, { density = 1, berries = true, hue = 104 } = {}) {
  const seed = once(r), canes = strewn(area, 0.42 / Math.sqrt(density), seed, { edge: 0.3, bare: 0.3 })
  const layers = canes.map(([x, y, luck]) => {
    const a = luck() * 6.283, long = 0.55 + luck() * 0.65, bow = (luck() < 0.5 ? -1 : 1) * (0.2 + luck() * 0.3), on = (t) => [x + Math.cos(a) * (t - 0.5) * long - Math.sin(a) * bow * Math.sin(t * Math.PI) * long, y + Math.sin(a) * (t - 0.5) * long + Math.cos(a) * bow * Math.sin(t * Math.PI) * long]
    let thorns = '', leafs = '', fruit = ''
    for (let i = 1; i < 9; i++) { const [u, v] = on(i / 9), [p, q] = on(i / 9 + 0.05), h = Math.atan2(q - v, p - u) + (i % 2 ? 1.2 : -1.2); thorns += `M${f(px(u))} ${f(px(v))}l${f(Math.cos(h) * 6)} ${f(Math.sin(h) * 6)}` }
    for (let i = 0; i < 5; i++) { const [u, v] = on(0.1 + luck() * 0.8), h = luck() * 6.283; for (const k of [-0.9, 0, 0.9]) { const s = 8.5 + luck() * 4, c = Math.cos(h + k), d = Math.sin(h + k); leafs += `<path d="M${f(px(u))} ${f(px(v))}q${f(c * s * 0.5 - d * s * 0.5)} ${f(d * s * 0.5 + c * s * 0.5)} ${f(c * s * 1.3)} ${f(d * s * 1.3)}q${f(-c * s * 0.8 + d * s * 0.5)} ${f(-d * s * 0.8 - c * s * 0.5)} ${f(-c * s * 1.3)} ${f(-d * s * 1.3)}Z" fill="${tone(hue + (luck() - 0.5) * 24, 34, 20 + luck() * 15)}"/>` } }
    if (berries && luck() < 0.5) { const [u, v] = on(0.3 + luck() * 0.4); for (let k = 0; k < 4; k++) fruit += dot(px(u) + (luck() - 0.5) * 12, px(v) + (luck() - 0.5) * 12, 2.9, `fill="${luck() < 0.7 ? '#241528' : '#8c2233'}" stroke="#0e0710" stroke-width=".8"`) }
    return { cane: curve(inPx([0, 0.25, 0.5, 0.75, 1].map(on))), thorns, leafs, fruit }
  }), all = (key) => layers.map((one) => one[key]).join('')
  return `<g stroke-linecap="round" stroke-linejoin="round"><g transform="translate(6 9)" fill="none" stroke="#000" stroke-width="8" opacity=".35" filter="url(#blur2)"><path d="${all('cane')}"/></g>
    ${layers.map((one) => `<path d="${one.cane}" fill="none" stroke="#1d110d" stroke-width="5.6"/><path d="${one.thorns}" stroke="#1d110d" stroke-width="2"/><path d="${one.cane}" fill="none" stroke="#6e4034" stroke-width="3"/><g stroke="#0f1a0a" stroke-width="1">${one.leafs}</g>${one.fruit}`).join('')}</g>`
}

// Mud, with water standing in it where it is wet: from 0, drying and cracked, to 1.
export function mud(area, r, { wet = 0.5, color = '#54402b' } = {}) {
  const seed = once(r), d = curve(inPx(area), true), blot = (x, y, s, luck, k = 1) => curve(inPx(Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283, j = s * k * (0.82 + luck() * 0.36); return [x + Math.cos(a) * j * 1.4, y + Math.sin(a) * j * 0.8] })), true)
  let puddles = '', shine = '', deep = '', dry = '', churned = '', cracks = ''
  for (const [x, y, luck] of strewn(area, 0.8, seed, { edge: 0.9, bare: 0.3 })) { const s = 0.1 + wet * (0.16 + luck() * 0.24); if (luck() < wet * 1.1) { puddles += blot(x, y, s, luck); shine += `M${f(px(x - s * 0.8))} ${f(px(y - s * 0.24))}q${f(px(s * 0.5))} ${f(-px(s * 0.34))} ${f(px(s * 1.1))} ${f(-px(s * 0.1))}` } }
  for (const [x, y, luck] of strewn(area, 0.7, seed + 7, { edge: 0.6, bare: 0.2 })) { const one = blot(x, y, 0.2 + luck() * 0.26, luck); if (luck() < 0.35 + wet * 0.4) deep += one; else dry += one }
  for (const [x, y, luck] of strewn(area, 0.2, seed + 3, { bare: 0.4 })) {
    const a = luck() * 6.283, s = 3 + luck() * 5
    if (luck() > wet * 1.6) { let [u, v, h] = [px(x), px(y), a]; cracks += `M${f(u)} ${f(v)}`; for (let k = 0; k < 4; k++) { h += (luck() - 0.5) * 2; u += Math.cos(h) * 9; v += Math.sin(h) * 9; cracks += `L${f(u)} ${f(v)}` } } else churned += `M${f(px(x))} ${f(px(y))}a${f(s)} ${f(s * 0.7)} ${f(a * 57)} 0 1 ${f(s * 1.5)} ${f(s * 0.3)}`
  }
  return `<g><path d="${d}" fill="${color}" opacity=".55" filter="url(#soft)"/><g filter="url(#rough)"><path d="${d}" fill="${color}" opacity=".85"/></g>
    <g filter="url(#blur2)"><path d="${dry}" fill="#8a6d4a" opacity=".4"/><path d="${deep}" fill="#2c1f12" opacity=".5"/></g>
    <path d="${cracks}" fill="none" stroke="#2a1d11" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="${churned}" fill="none" stroke="#2a1d11" stroke-width="3.6" stroke-linecap="round" opacity=".5"/><path d="${churned}" transform="translate(-1.3 -2)" fill="none" stroke="#a88a63" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>
    <g filter="url(#ink)"><path d="${puddles}" fill="#2a1d11" stroke="#2a1d11" stroke-width="7" opacity=".6"/><path d="${puddles}" fill="#5c6f70"/><path d="${puddles}" transform="translate(2 3)" fill="#8aa3a4" opacity=".35"/></g><path d="${shine}" fill="none" stroke="#eef6f4" stroke-width="2" stroke-linecap="round" opacity=".55"/></g>`
}

// Tracks that something has left along a line, the way it is drawn: boots, hooves,
// paws, claws, or wheels. stride is how far apart they are.
const PRINTS = {
  boots: { stride: 0.42, out: 0.12, print: '<ellipse cx="4" rx="7.5" ry="4.6"/><ellipse cx="-7" rx="4" ry="3.7"/>' },
  hooves: { stride: 0.5, out: 0.15, print: '<path d="M-6 -5.5Q9 -8 9 0Q9 8 -6 5.5L-3 2.4Q4 3.6 4 0Q4 -3.6 -3 -2.4Z"/>' },
  paws: { stride: 0.36, out: 0.1, print: '<ellipse cx="-2" rx="4.6" ry="5.2"/><circle cx="5" cy="-4.8" r="2.1"/><circle cx="7" cy="-1.6" r="2.2"/><circle cx="7" cy="1.7" r="2.2"/><circle cx="5" cy="4.9" r="2.1"/>' },
  claws: { stride: 0.62, out: 0.17, print: '<path d="M-9 0L11 0M-7 0L6 -9M-7 0L6 9M-9 0L-15 0" fill="none" stroke-width="3.6" stroke-linecap="round"/>' },
}
export function tracks(points, r, { kind = 'boots', stride, color = '#1c130b', opacity = 0.5, scale = 1 } = {}) {
  const way = course(smooth(points))
  if (kind === 'wheels') {
    const rut = (k) => way.every(0.3).map(([x, y, a], i) => `${i ? 'L' : 'M'}${f(px(x - Math.sin(a) * k))} ${f(px(y + Math.cos(a) * k))}`).join(''), d = rut(-0.42 * scale) + rut(0.42 * scale)
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#blur2)" opacity="${opacity}">${whole}<path d="${d}" stroke="${color}" stroke-width="8"/></g><path d="${d}" stroke="${color}" stroke-width="5" stroke-dasharray="7 4" opacity="${f(opacity * 0.6)}"/><path d="${d}" transform="translate(4 5)" stroke="#fff" stroke-width="1.6" opacity=".14"/></g>`
  }
  const set = PRINTS[kind]
  if (!set) throw new Error(`there are no such tracks as ${kind}: choose from ${Object.keys(PRINTS).join(', ')}, wheels`)
  const prints = way.every((stride ?? set.stride) * scale).map(([x, y, a], i) => { const k = (i % 2 ? 1 : -1) * set.out * scale, turn = (a * 180) / Math.PI + (r() - 0.5) * 16 + (i % 2 ? 6 : -6); return `<g transform="translate(${f(px(x - Math.sin(a) * k + (r() - 0.5) * 0.04))} ${f(px(y + Math.cos(a) * k + (r() - 0.5) * 0.04))}) rotate(${f(turn)}) scale(${f(scale * 10) / 10})">${set.print}</g>` }).join('')
  return `<g><g transform="translate(1.4 1.9)" fill="#fff" stroke="#fff" opacity=".13">${prints}</g><g fill="${color}" stroke="${color}" stroke-width="0" opacity="${opacity}">${prints}</g></g>`
}

// Fire that has run down the ground and is still hot: a stream along a line, or with
// `pool` an area, where cooled crust floats on it.
export function lava(points, width = 1, r, { pool = false, crust = 0.55 } = {}) {
  const seed = once(r), way = pool ? null : course(smooth(points)), d = pool ? curve(inPx(points), true) : curve(inPx(points)), W = px(width), set = pool ? '' : 'fill="none"', stroke = (color, k, more = '') => (pool ? `<path d="${d}" fill="${color}" stroke="${color}" stroke-width="${f(k)}" ${more}/>` : `<path d="${d}" stroke="${color}" stroke-width="${f(W + k)}" ${more}/>`)
  const area = pool ? points : [...way.every(0.4).map(([x, y, a]) => [x + Math.sin(a) * width * 0.42, y - Math.cos(a) * width * 0.42]), ...way.every(0.4).reverse().map(([x, y, a]) => [x - Math.sin(a) * width * 0.42, y + Math.cos(a) * width * 0.42])]
  let plates = '', hot = ''
  for (const [x, y, luck] of strewn(area, 0.42, seed, { edge: 0.05, bare: 0.2 })) { if (luck() > crust * 1.4) continue; const s = 0.1 + luck() * 0.15, n = 5 + Math.floor(luck() * 3), turn = luck() * 6; plates += `M${Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * 6.283, k = s * (0.75 + luck() * 0.5); return `${f(px(x + Math.cos(a) * k * 1.3))} ${f(px(y + Math.sin(a) * k))}` }).join('L')}Z` }
  for (const [x, y, luck] of strewn(area, 0.3, seed + 1, { edge: 0.2, bare: 0.4 })) hot += `M${f(px(x))} ${f(px(y))}q${f(6 + luck() * 8)} ${f((luck() - 0.5) * 12)} ${f(14 + luck() * 14)} ${f((luck() - 0.5) * 8)}`
  return `<g ${set} stroke-linecap="round" stroke-linejoin="round"><g filter="url(#softer)" opacity=".5">${whole}${stroke('#ff6a14', 70)}</g><g filter="url(#ink)">${whole}${stroke('#1d1211', 20)}${stroke('#a3260a', 6)}${stroke('#f0641a', pool ? -8 : -W * 0.2)}</g>${pool ? '' : `<path d="${d}" stroke="#ffb23c" stroke-width="${f(W * 0.36)}" opacity=".8" filter="url(#blur2)"/>`}
    <path d="${hot}" fill="none" stroke="#ffe48a" stroke-width="2.6" opacity=".85"/><path d="${plates}" fill="#2a1a17" stroke="#6a1a08" stroke-width="2.4"/></g>`
}

// Stones and small growth along the edge of water or of a wood, for a line that looks
// too clean.
export function verge(points, r, { gap = 0.5, stones = 0.4, hue = 96 } = {}) {
  let s = ''
  for (const [x, y] of course(smooth(points)).every(gap)) {
    const luck = rng(seedAt(x, y, 3)), u = x + (luck() - 0.5) * 0.3, v = y + (luck() - 0.5) * 0.3
    if (luck() < stones) s += boulder(u, v, 0.07 + luck() * 0.12, r)
    else for (let k = -2; k <= 2; k++) s += `<path d="M${f(px(u) + k * 2)} ${f(px(v))}l${f(k * 3 + (luck() - 0.5) * 3)} ${f(-8 - luck() * 9)}" stroke="${tone(hue + luck() * 20, 38, 22 + luck() * 16)}" stroke-width="2" stroke-linecap="round"/>`
  }
  return `<g>${s}</g>`
}

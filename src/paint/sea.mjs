// The sea and what is in it: waves, reefs, a whirlpool, the wake of a ship and what floats
// after a wreck. They are made to go on the `sea` ground of `fieldMap`, or in any other deep
// water, and under the ships. Sizes are in cells, and r is a seeded generator.
import { px, f, TAU, dot, at, curve, inPx, whole } from './drawing.mjs'
import { boulder } from './terrain.mjs'
import { spar } from './ships.mjs'
import { scatter, course, inside, bounds } from '../core/geometry.mjs'
import { centre } from '../core/polygon.mjs'
import { idOf } from '../core/random.mjs'
import { CORALS } from '../core/sea.mjs'

const INK = '#1a120a', line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${f(px(x))} ${f(px(y))}`).join('')
const known = (name, all, what) => { if (!all.includes(name)) throw new Error(`there is no such ${what} as ${name}: choose from ${all.join(', ')}`) }

// Specks of foam (in pixels, each [x, y, size]) as a few paths of round dots.
const specks = (all, color = '#f3fbfa', opacity = 0.9) => { const sizes = [2, 3.4, 5, 7.4], paths = sizes.map(() => ''); for (const [x, y, size] of all) { const k = size < 2.7 ? 0 : size < 4.2 ? 1 : size < 6.2 ? 2 : 3; paths[k] += `M${f(x)} ${f(y)}h0` } return `<g fill="none" stroke="${color}" stroke-linecap="round" opacity="${opacity}">${paths.map((d, i) => (d ? `<path d="${d}" stroke-width="${sizes[i]}"/>` : '')).join('')}</g>` }
// Waves over an area, which run the way `heading` says, clockwise from the east in degrees.
// height is how high they stand, from 0 to 1, and past a half they break. density is how
// close they come one after another.
export function waves(area, r, { heading = 90, height = 0.5, density = 1 } = {}) {
  const breaking = Math.max(0, height - 0.4) / 0.6, foam = [], crests = ['', '', '']
  let backs = '', streaks = ''
  for (const [x, y] of scatter(area, 1.25 / Math.sqrt(density), { seed: Math.floor(r() * 1e9) })) {
    // Each goes its own way a little, bows forward in the middle, and is thin at its ends.
    const a = ((heading + (r() - 0.5) * 34) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), on = (u, v) => [x + u * c - v * s, y + u * s + v * c], wide = (0.35 + r() ** 1.6 * 1.25) * (0.6 + height * 0.7), bow = wide * (0.05 + r() * 0.2), kink = (r() - 0.5) * 0.1, thick = (0.022 + height * 0.05) * (0.6 + r() * 0.8)
    const arc = (by, k = 1) => [-1, -0.8, -0.55, -0.28, 0, 0.28, 0.55, 0.8, 1].map((t) => on(by * (1 - t * t) - t * t * bow + Math.sin(t * 3.6) * kink, t * wide * k))
    if (![-1, 0, 1].every((t) => inside(area, ...on(0, t * wide * 0.9)))) continue
    crests[Math.floor(r() * 3)] += `${line([...arc(thick), ...arc(-thick).reverse().slice(1, -1)])}Z`; backs += `${line([...arc(thick), ...arc(0.16 + height * 0.26).reverse()])}Z`
    if (r() < breaking * 0.8 + 0.03) {
      const mid = (r() - 0.5) * 0.7, half = 0.25 + r() * 0.4
      for (let i = 0; i < 12 + wide * breaking * 34; i++) { const t = (r() + r() + r()) / 1.5 - 1, v = Math.max(-1, Math.min(1, mid + t * half)), back = r() ** 2 * (0.08 + breaking * 0.3), p = on(-v * v * bow + Math.sin(v * 3.6) * kink - back, v * wide); foam.push([px(p[0]), px(p[1]), (1.4 + r() * 6.6 * (1 - Math.abs(t))) * (1 - back * 1.6)]) }
      for (let i = 0; i < 2 + breaking * 4; i++) { const v = mid + (r() - 0.5) * half * 1.6, from = -0.08 - r() * 0.16; streaks += line([on(from, v * wide), on(from - 0.14 - r() * 0.3, v * wide + (r() - 0.5) * 0.1)]) }
    }
  }
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#blur2)">${whole}<path d="${backs}" fill="#082a3a" opacity=".38"/></g>${crests.map((d, i) => `<path d="${d}" fill="${['#5fb0bb', '#86c5cd', '#b5dfe1'][i]}" opacity="${[0.4, 0.5, 0.55][i]}"/>`).join('')}<path d="${streaks}" stroke="#d8eeee" stroke-width="1.8" opacity=".45"/>${specks(foam)}</g>`
}
// Where the bottom comes near enough to be seen.
export function shoal(area, r, { color = '#7cc4b4', depth = 0.5 } = {}) {
  const d = curve(inPx(area), true), [cx, cy] = centre(area), near = (k) => curve(inPx(area.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k])), true), [l, t, k, b] = bounds(area)
  let ripples = ''
  for (let i = 0; i < (k - l) * (b - t) * 2.4; i++) { const x = l + r() * (k - l), y = t + r() * (b - t); if (inside(area, cx + (x - cx) * 1.2, cy + (y - cy) * 1.2)) ripples += `M${f(px(x) - 9)} ${f(px(y))}q5 -4 9 0t9 0` }
  return `<g opacity="${f(1.15 - depth * 0.7)}"><path d="${d}" fill="${color}" opacity=".42" filter="url(#softer)"/><path d="${near(0.74)}" fill="${color}" opacity=".5" filter="url(#soft)"/><path d="${near(0.42)}" fill="#c9dcae" opacity=".42" filter="url(#soft)"/><path d="${ripples}" fill="none" stroke="#2c7a80" stroke-width="2" stroke-linecap="round" opacity=".5"/></g>`
}
// White water round something that stands in the sea, thickest where the sea comes from.
const surf = (R, r, strength = 1) => {
  const from = Math.PI * (1.1 + r() * 0.3), pale = curve(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU, by = R * (1.3 + (r() - 0.5) * 0.24); return [Math.cos(a) * by, Math.sin(a) * by * 0.95] }), true), foam = []
  for (let i = 0; i < 16 + R * 1.5; i++) { const a = r() * TAU, thick = 0.35 + 0.65 * Math.max(0, Math.cos(a - from)); if (r() < thick) { const by = R * (1.02 + r() ** 1.7 * 0.42 * thick); foam.push([Math.cos(a) * by, Math.sin(a) * by, (1.6 + r() * 5.4 * thick) * Math.min(1, 0.6 + R / 60)]) } }
  return `<path d="${pale}" fill="#8fd0d0" opacity="${f(0.42 * strength)}" filter="url(#blur2)"/>${specks(foam, '#f3fbfa', f(0.92 * strength))}`
}
// A rock that breaks the water, or with awash one that the sea runs over.
export function seaRock(x, y, radius = 0.4, r, { awash = false, light = 34 } = {}) {
  const R = px(radius), stone = boulder(x, y, radius * (awash ? 1 : 0.94), r, { hue: 196, sat: awash ? 26 : 9, light: awash ? 24 : light })
  if (!awash) return `<g>${at(x, y, 0, surf(R, r))}${stone}</g>`
  // The sea runs over it in a broken line.
  const over = Array.from({ length: Math.round(10 + R * 0.5) }, () => { const t = r() * 2 - 1; return [t * R * 1.05, -R * 0.12 + Math.sin(t * 4) * R * 0.14 + (r() - 0.5) * R * 0.3, 1.6 + r() * 4.6 * (1.1 - Math.abs(t))] })
  return `<g><g opacity=".6">${stone}</g>${at(x, y, 0, `<circle r="${f(R * 1.06)}" fill="#1d6377" opacity=".34"/>${surf(R * 0.96, r, 0.8)}${specks(over)}`)}</g>`
}
// A head of coral under the water. form is one of CORALS, tint from 0 to 1 picks its colour,
// turn is the way a fan faces, and awash brings it up to where the sea breaks over it.
export function coral(x, y, radius = 0.36, r, { form = CORALS[Math.floor(r() * CORALS.length)], tint = r(), turn = r() * 360, awash = false } = {}) {
  known(form, CORALS, 'coral')
  const R = px(radius), color = ['#e8674a', '#e0a13c', '#cc5a93', '#8dbb58', '#ecb08c'][Math.min(4, Math.floor(tint * 5))]
  let body = ''
  if (form === 'brain') {
    const rim = curve(Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU, k = R * (0.86 + r() * 0.24); return [Math.cos(a) * k, Math.sin(a) * k] }), true)
    body = `<path d="${rim}" fill="${color}" stroke="#123c44" stroke-width="2.4"/><path d="${[0.24, 0.48, 0.72].map((k) => Array.from({ length: 3 }, (_, i) => { const a = (i / 3) * TAU + k * 4; return `M${f(Math.cos(a) * R * k)} ${f(Math.sin(a) * R * k)}Q${f(Math.cos(a + 0.6) * R * k * 1.36)} ${f(Math.sin(a + 0.6) * R * k * 1.36)} ${f(Math.cos(a + 1.2) * R * k)} ${f(Math.sin(a + 1.2) * R * k)}T${f(Math.cos(a + 1.9) * R * k)} ${f(Math.sin(a + 1.9) * R * k)}` }).join('')).join('')}" fill="none" stroke="#123c44" stroke-width="2" stroke-linecap="round" opacity=".55"/>`
  } else {
    let boughs = '', tips = ''
    const fan = form === 'fan', n = fan ? 7 : 11, spread = fan ? 2.4 : TAU, from = ((turn + 90) / 360) * TAU - (fan ? (spread * (n - 1)) / n / 2 : 0)
    for (let i = 0; i < n; i++) { const a = from + (i / n) * spread, l = R * (0.8 + r() * 0.35), k = [Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.55]; boughs += `M0 0L${k.map(f).join(' ')}`; for (const b of [-0.4, 0.34]) { const p = [k[0] + Math.cos(a + b) * l * 0.5, k[1] + Math.sin(a + b) * l * 0.5]; boughs += `M${k.map(f).join(' ')}L${p.map(f).join(' ')}`; tips += dot(...p, 2.6) } }
    body = `<path d="${boughs}" stroke="#123c44" stroke-width="7.6" stroke-linecap="round"/><path d="${boughs}" stroke="${color}" stroke-width="4.6" stroke-linecap="round"/><g fill="#fff2dc" opacity=".8">${tips}</g>`
  }
  return at(x, y, 0, `<circle cx="7" cy="10" r="${f(R * 0.9)}" fill="#06303c" opacity=".5" filter="url(#soft)"/><g opacity="${awash ? 0.96 : 0.86}">${body}</g>${awash ? surf(R * 0.86, r, 0.5) : `<circle r="${f(R * 1.15)}" fill="#1d6377" opacity=".2"/>`}`)
}
// A whirlpool, as deep as `depth` says from 0 to 1, that turns with the clock or with spin
// of -1 against it.
export function whirlpool(x, y, radius = 3, r, { depth = 0.8, spin = 1 } = {}) {
  const R = px(radius), id = idOf('whirl', `${x},${y},${radius},${depth},${spin}`), arms = ['', '', '', ''], foam = []
  // Each streak winds in as it goes, and faster the nearer it is to the middle.
  const place = (t, a) => { const far = R * (1 - t) ** 1.25, turned = a + spin * (t * 2.2 + t ** 3 * 5.2); return [Math.cos(turned) * far, Math.sin(turned) * far * 0.97] }
  for (let i = 0; i < 26 + radius * 13; i++) {
    const a = r() * TAU, from = r() ** 1.3 * 0.72, long = 0.1 + r() * 0.22, points = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => place(Math.min(0.93, from + long * t), a))
    arms[i % 4] += `M${points.map((p) => p.map(f).join(' ')).join('L')}`
    if (i % 3 === 0) for (let k = 0; k < 5; k++) { const [u, v] = place(Math.min(0.94, from + long * r()), a + (r() - 0.5) * 0.12); foam.push(dot(u, v, 1.2 + r() * 2.8 * (1 - from))) }
  }
  const lip = curve(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU, k = R * (0.98 + (r() - 0.5) * 0.12); return [Math.cos(a) * k, Math.sin(a) * k] }), true)
  return at(x, y, 0, `<radialGradient id="${id}"><stop offset="0" stop-color="#01070b"/><stop offset="${f(0.08 + depth * 0.14)}" stop-color="#03141c"/><stop offset="${(0.3 + depth * 0.15).toFixed(2)}" stop-color="#0a3242" stop-opacity=".92"/><stop offset=".72" stop-color="#17566b" stop-opacity=".72"/><stop offset="1" stop-color="#2f8d97" stop-opacity="0"/></radialGradient><circle r="${f(R * 1.12)}" fill="url(#${id})"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${lip}" stroke="#9ad2d8" stroke-width="5" opacity=".35" filter="url(#blur2)"/><path d="${arms[0]}" stroke="#062531" stroke-width="7" opacity=".5"/><path d="${arms[1]}" stroke="#3b93a3" stroke-width="5" opacity=".6"/><path d="${arms[2]}" stroke="#a9dadd" stroke-width="3" opacity=".72"/><path d="${arms[3]}" stroke="#f3fbfa" stroke-width="2.6" opacity=".85"/></g><g fill="#f3fbfa" opacity=".88">${foam.join('')}</g><circle r="${f(R * 0.1 * (0.5 + depth))}" fill="#010406" filter="url(#blur2)"/>`)
}
// The foam that a ship under way leaves: along her sides, from `bow`, and behind her along
// a line that ends at her stern. width is how broad she is, and speed goes from 0 to 1.
export function wake(points, width = 3, r, { speed = 0.6, outline, bow } = {}) {
  const way = course(points), n = way.length, off = (s, by) => { const [x, y, a] = way.at(Math.max(0, Math.min(n, s))); return [x - Math.sin(a) * by, y + Math.cos(a) * by] }, wide = (s) => width * (0.34 + ((n - s) / Math.max(1, n)) * (0.5 + speed * 0.5)), old = (s) => s / n
  const foam = []
  let calm = ''
  for (const k of [-1, 1]) for (let s = n; s > 0.3; s -= 0.42) for (let i = 0; i < 5; i++) { if (r() > 0.25 + old(s) * 0.75) continue; const [u, v] = off(s - r() * 0.42, k * wide(s) * (0.93 + r() ** 2 * 0.16)); foam.push([px(u), px(v), 1.4 + r() * 5 * old(s)]) }
  for (let i = 0; i < n * (9 + speed * 14); i++) { const s = n * r() ** 0.6, by = (r() - 0.5) * width * 0.62 * (1.1 - old(s) * 0.3), [u, v] = off(s, by); if (r() < old(s) ** 1.6) foam.push([px(u), px(v), 1.6 + r() * 7 * old(s)]) }
  for (let i = 1; i <= 6; i++) calm += `<path d="${line([0.02 + i * 0.13, 0.5 + i * 0.075, 1].map((t) => way.at(n * t)))}" stroke-width="${f(px(width) * (0.3 + i * 0.05))}"/>`
  // At her sides it is whitest by the bow, where she cuts the water.
  if (outline) { const ring = course([...outline, outline[0]]), far = bow ? Math.max(...outline.map(([x, y]) => Math.hypot(x - bow[0], y - bow[1]))) : 1; for (const [x, y, a] of ring.every(0.16)) { const near = bow ? 1 - Math.hypot(x - bow[0], y - bow[1]) / far : 0.5, big = (0.05 + near ** 2 * 0.17 * (0.4 + speed)) * (0.6 + r() * 0.8); for (let k = 0; k < 2; k++) { const by = big * (0.3 + r() * 1.8); foam.push([px(x + Math.sin(a) * by), px(y - Math.cos(a) * by), 1.6 + px(big) * 0.7 * r()]) } } }
  return `<g fill="none" stroke-linejoin="round"><g filter="url(#soft)">${whole}<g stroke="#7fc3cb" stroke-opacity=".085">${calm}</g></g>${outline ? `<path d="M${inPx(outline).map((p) => p.map(f).join(' ')).join('L')}Z" stroke="#bfe3e2" stroke-width="15" opacity=".4" filter="url(#blur2)"/>` : ''}${specks(foam, '#f3fbfa', 0.86)}</g>`
}
const DRIFT = ['plank', 'barrel', 'crate', 'spar', 'cloth']
// Something afloat after a wreck, half under the water: a plank, barrel, crate, spar or cloth.
export function flotsam(x, y, turn = 0, r, { what = 'plank', size = 0.4 } = {}) {
  known(what, DRIFT, 'flotsam')
  const S = px(size), ripple = `<g fill="none" stroke="#cfeaea" stroke-linecap="round"><ellipse rx="${f(S * 1.25)}" ry="${f(S * (what === 'plank' || what === 'spar' ? 0.42 : 1.05))}" stroke-width="2.2" stroke-dasharray="${f(S * 0.8)} ${f(S * 0.3)}" opacity=".6"/><ellipse rx="${f(S * 1.55)}" ry="${f(S * (what === 'plank' || what === 'spar' ? 0.66 : 1.36))}" stroke-width="1.6" stroke-dasharray="${f(S * 0.5)} ${f(S * 0.55)}" opacity=".35"/></g>`
  let body = ''
  if (what === 'plank') { const W = 7 + r() * 4, jag = (k) => [0, 0.33, 0.67, 1].map((t) => [k * S * (0.86 + r() * 0.2), k * (-W + 2 * W * t)]), rim = [...jag(1), ...jag(-1)]; body = `<path d="M${rim.map((p) => p.map(f).join(' ')).join('L')}Z" fill="hsl(${f(28 + r() * 8)} 40% ${f(38 + r() * 14)}%)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M${f(-S * 0.7)} ${f(-W * 0.2)}H${f(S * 0.5)}M${f(-S * 0.3)} ${f(W * 0.4)}H${f(S * 0.8)}" stroke="#3f2a16" stroke-width="1.5" opacity=".7"/>` } else if (what === 'barrel') body = `<path d="M${f(-S * 0.9)} ${f(-S * 0.5)}Q0 ${f(-S * 0.84)} ${f(S * 0.9)} ${f(-S * 0.5)}V${f(S * 0.5)}Q0 ${f(S * 0.84)} ${f(-S * 0.9)} ${f(S * 0.5)}Z" fill="#7a5228" stroke="${INK}" stroke-width="3"/><path d="M${f(-S * 0.5)} ${f(-S * 0.66)}V${f(S * 0.66)}M${f(S * 0.5)} ${f(-S * 0.66)}V${f(S * 0.66)}" stroke="#26262a" stroke-width="4.4"/><path d="M${f(-S * 0.8)} ${f(-S * 0.2)}Q0 ${f(-S * 0.36)} ${f(S * 0.8)} ${f(-S * 0.2)}M${f(-S * 0.8)} ${f(S * 0.16)}Q0 ${f(S * 0.24)} ${f(S * 0.8)} ${f(S * 0.16)}" fill="none" stroke="#3b2814" stroke-width="1.6"/>`
  else if (what === 'crate') body = `<rect x="${f(-S * 0.8)}" y="${f(-S * 0.8)}" width="${f(S * 1.6)}" height="${f(S * 1.6)}" rx="3" fill="#8a6236" stroke="${INK}" stroke-width="3"/><path d="M${f(-S * 0.27)} ${f(-S * 0.8)}V${f(S * 0.8)}M${f(S * 0.27)} ${f(-S * 0.8)}V${f(S * 0.8)}" stroke="#4d3419" stroke-width="2"/><path d="M${f(-S * 0.7)} ${f(-S * 0.7)}L${f(S * 0.7)} ${f(S * 0.7)}" stroke="#a37a47" stroke-width="5"/>`
  else if (what === 'spar') body = spar([[-size, 0], [size, 0]], 0.13, r, { broken: true })
  else { const rim = curve(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU, k = S * (0.72 + r() * 0.5); return [Math.cos(a) * k, Math.sin(a) * k * 0.76] }), true); body = `<path d="${rim}" fill="#e2d8bb" stroke="${INK}" stroke-width="2.4" opacity=".92"/><path d="M${f(-S * 0.5)} ${f(-S * 0.1)}q${f(S * 0.4)} ${f(-S * 0.3)} ${f(S)} ${f(S * 0.06)}M${f(-S * 0.4)} ${f(S * 0.26)}q${f(S * 0.4)} ${f(-S * 0.2)} ${f(S * 0.7)} 0" fill="none" stroke="#8d7f5c" stroke-width="2.6" stroke-linecap="round"/>` }
  // What is lowest in the water has the colour of it.
  return at(x, y, turn, `<ellipse cx="4" cy="6" rx="${f(S)}" ry="${f(S * (what === 'plank' || what === 'spar' ? 0.3 : 0.8))}" fill="#04212b" opacity=".5" filter="url(#blur2)"/>${ripple}${body}<path d="M${f(-S * 1.02)} ${f(S * 0.08)}q${f(S * 0.34)} ${f(-S * 0.12)} ${f(S * 0.68)} 0t${f(S * 0.68)} 0t${f(S * 0.68)} 0V${f(S * 0.72)}H${f(-S * 1.02)}Z" fill="#1f6478" opacity="${what === 'plank' || what === 'spar' ? 0 : 0.42}"/>`)
}

// Open ground: its colours, and the small things that lie about on it.
import { f, TAU, dot, curve } from './drawing.mjs'
import { flowerPatch } from './terrain.mjs'

// Blotches of light and dark, `share` of them to a cell.
const cloud = ({ per, spot, r }, share, light, dark, strength = 0.12) => { let s = ''; for (let i = 0; i < per(share); i++) { const [x, y] = spot(); s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(50 + r() * 100)}" ry="${f(34 + r() * 60)}" fill="${r() < 0.5 ? light : dark}" opacity="${f(0.1 + r() * strength)}"/>` } return s }
// Blades that spread from one foot, as in a tussock.
const tussock = (x, y, r, n, long, color, wide = 1.7) => { let d = ''; for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k / (n - 1) - 0.5) * 2 + (r() - 0.5) * 0.3, l = long * (0.7 + r() * 0.5); d += `M${f(x)} ${f(y)}q${f(Math.cos(a) * l * 0.4)} ${f(Math.sin(a) * l * 0.7)} ${f(Math.cos(a) * l)} ${f(Math.sin(a) * l * 0.8)}` } return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${wide}" stroke-linecap="round"/>` }
// A pool or a patch with a wandering edge.
const patch = (x, y, w, h, r) => { const pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU, k = 0.78 + r() * 0.36; return [x + Math.cos(a) * w * k, y + Math.sin(a) * h * k] }); return curve(pts, true) }
const speckle = (x, y, r, n, spread, color, size = 3) => { let d = ''; for (let k = 0; k < n; k++) d += `M${f(x + (r() - 0.5) * spread)} ${f(y + (r() - 0.5) * spread * 0.8)}h0`; return `<path d="${d}" stroke="${color}" stroke-width="${f(size)}" stroke-linecap="round"/>` }

// Every kind of ground. base is the colour under everything, noise the matrix that
// turns cloudy noise into the colours over it, and tuft the hues, colour and lightness
// of its blades, if there are any. litter gives what lies about on it: what is to be blurred, and what is
// not. It is handed `per`, how many of a thing there are at so many to a cell, `spot`, a
// place for one in pixels, and `pebble`, which draws one. A ground of your own can be
// given to fieldMap in the same form.
export const GROUNDS = {
  grass: {
    base: '#5b7a3a', noise: '0.16 0 0 0 0.20  0.30 0 0 0 0.30  0.10 0 0 0 0.10  0 0 0 0 1', tuft: [88, 122, 40, 26],
    litter({ per, spot, pebble, r }) {
      let soft = '', s = ''
      for (let i = 0; i < per(0.07); i++) { const [x, y] = spot(); soft += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(50 + r() * 90)}" ry="${f(36 + r() * 60)}" fill="${r() < 0.5 ? '#b4d064' : '#14300e'}" opacity="${f(0.1 + r() * 0.12)}"/>` }
      for (let i = 0; i < per(4.5); i++) { const [x, y] = spot(); s += `<path d="M${f(x)} ${f(y)} l${f((r() - 0.5) * 6)} ${f(-4 - r() * 7)}" stroke="hsl(${f(80 + r() * 36)} ${f(42 + r() * 16)}% ${f(30 + r() * 20)}%)" stroke-width="${f(1.3 + r() * 1.2)}" stroke-linecap="round" opacity=".75"/>` }
      for (let i = 0; i < per(0.42); i++) {
        const [x, y] = spot(), tone = `hsl(${f(104 + r() * 16)} 40% ${f(15 + r() * 8)}%)`
        for (let k = -2; k <= 2; k++) s += `<path d="M${f(x + k * 1.5)} ${f(y)} l${f(k * 2.6 + (r() - 0.5) * 2)} ${f(-7 - r() * 7)}" stroke="${tone}" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>`
      }
      for (let i = 0; i < per(0.07); i++) { const [x, y] = spot(); s += flowerPatch(x, y, 14 + r() * 16, r) }
      for (let i = 0; i < per(0.07); i++) { const [x, y] = spot(); s += pebble(x, y, 2.5 + r() * 3.5) }
      return [soft, s]
    },
  },
  earth: {
    base: '#8a7355', noise: '0.26 0 0 0 0.40  0.22 0 0 0 0.32  0.16 0 0 0 0.20  0 0 0 0 1', tuft: [28, 40, 22, 40],
    litter({ per, spot, pebble, r }) {
      let soft = '', s = ''
      for (let i = 0; i < per(0.07); i++) { const [x, y] = spot(); soft += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(50 + r() * 100)}" ry="${f(36 + r() * 60)}" fill="${r() < 0.5 ? '#c4aa80' : '#3a2c1c'}" opacity="${f(0.1 + r() * 0.12)}"/>` }
      for (let i = 0; i < per(0.5); i++) { const [x, y] = spot(); s += pebble(x, y, 1.6 + r() * 3.2) }
      for (let i = 0; i < per(1.1); i++) { const [x, y] = spot(), a = r() * TAU, len = 5 + r() * 9; s += `<path d="M${f(x)} ${f(y)} l${f(Math.cos(a) * len)} ${f(Math.sin(a) * len)}" stroke="hsl(${f(44 + r() * 8)} ${f(50 + r() * 20)}% ${f(56 + r() * 16)}%)" stroke-width="1.3" stroke-linecap="round" opacity=".6"/>` }
      for (let i = 0; i < per(0.2); i++) { const [x, y] = spot(), turn = r() * 360; s += `<path d="M-8 0 q8 -4 16 0" transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})" fill="none" stroke="#4a3a26" stroke-width="2" stroke-linecap="round" opacity=".35"/>` }
      return [soft, s]
    },
  },
  sand: {
    base: '#cdb27c', noise: '0.22 0 0 0 0.68  0.20 0 0 0 0.58  0.14 0 0 0 0.38  0 0 0 0 1', tuft: [34, 44, 30, 62],
    litter({ per, spot, pebble, r }) {
      let soft = '', s = ''
      for (let i = 0; i < per(0.05); i++) { const [x, y] = spot(); soft += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(60 + r() * 110)}" ry="${f(40 + r() * 60)}" fill="${r() < 0.5 ? '#ecd9a6' : '#6b5632'}" opacity="${f(0.1 + r() * 0.1)}"/>` }
      for (let i = 0; i < per(0.9); i++) { const [x, y] = spot(), turn = (r() - 0.5) * 50; s += `<path d="M-10 0 q5 -4 10 0 t10 0" transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})" fill="none" stroke="#8f7646" stroke-width="1.6" stroke-linecap="round" opacity=".32"/>` }
      for (let i = 0; i < per(0.12); i++) { const [x, y] = spot(); s += pebble(x, y, 1.6 + r() * 2.6, 36) }
      return [soft, s]
    },
  },
  crag: {
    base: '#77716a', noise: '0.26 0 0 0 0.34  0.25 0 0 0 0.32  0.26 0 0 0 0.30  0 0 0 0 1', tuft: [30, 40, 6, 44],
    litter({ per, spot, pebble, r }) {
      let soft = '', s = ''
      for (let i = 0; i < per(0.07); i++) { const [x, y] = spot(); soft += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(50 + r() * 100)}" ry="${f(36 + r() * 60)}" fill="${r() < 0.5 ? '#c9c4bb' : '#2a2724'}" opacity="${f(0.1 + r() * 0.12)}"/>` }
      for (let i = 0; i < per(0.2); i++) {
        let [x, y] = spot(), d = `M${f(x)} ${f(y)}`
        const heading = r() * TAU
        for (let k = 0; k < 4 + r() * 6; k++) { x += Math.cos(heading + (r() - 0.5) * 1.3) * (14 + r() * 18); y += Math.sin(heading + (r() - 0.5) * 1.3) * (14 + r() * 18); d += ` L${f(x)} ${f(y)}` }
        s += `<path d="${d}" transform="translate(-1.5 -1.5)" fill="none" stroke="#d6d0c6" stroke-width="1.2" opacity=".3" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#2c2926" stroke-width="${f(1.4 + r() * 1.8)}" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`
      }
      for (let i = 0; i < per(0.9); i++) { const [x, y] = spot(); s += pebble(x, y, 1.5 + r() * 3.4, 30) }
      for (let i = 0; i < per(0.16); i++) {
        const [x, y] = spot(), tone = r() < 0.6 ? `hsl(${f(70 + r() * 30)} 34% 44%)` : 'hsl(32 60% 50%)'
        for (let k = 0; k < 5 + r() * 6; k++) s += dot(x + (r() - 0.5) * 26, y + (r() - 0.5) * 20, 1.6 + r() * 3.6, `fill="${tone}" opacity="${f(0.3 + r() * 0.3)}"`)
      }
      return [soft, s]
    },
  },
  // Lichen and low heath between stones, with the snow not quite gone.
  tundra: {
    base: '#8b8a72', noise: '0.24 0 0 0 0.40  0.24 0 0 0 0.39  0.20 0 0 0 0.33  0 0 0 0 1', tuft: [42, 66, 20, 46],
    litter(on) {
      const { per, spot, pebble, r } = on
      let s = ''
      for (let i = 0; i < per(0.55); i++) { const [x, y] = spot(), pick = r(); s += speckle(x, y, r, 7 + r() * 8, 34, pick < 0.4 ? `hsl(${f(60 + r() * 24)} 26% ${f(36 + r() * 12)}%)` : pick < 0.7 ? `hsl(${f(4 + r() * 16)} 42% ${f(32 + r() * 9)}%)` : 'hsl(48 22% 66%)', 3 + r() * 2.4) }
      for (let i = 0; i < per(0.5); i++) { const [x, y] = spot(); s += tussock(x, y, r, 5, 9, `hsl(${f(44 + r() * 14)} 30% ${f(34 + r() * 18)}%)`) }
      for (let i = 0; i < per(0.8); i++) { const [x, y] = spot(); s += pebble(x, y, 1.6 + r() * 4, 40) }
      for (let i = 0; i < per(0.05); i++) { const [x, y] = spot(), w = 14 + r() * 26; const d = patch(x, y, w, w * 0.55, r); s += `<path d="${d}" transform="translate(2 3)" fill="#3c4758" opacity=".35"/><path d="${d}" fill="#e6ebf1"/>` }
      return [cloud(on, 0.08, '#c9c6a8', '#3e3b2c'), s]
    },
  },
  // Fallen leaves, seedlings and creepers in deep shade.
  jungle: {
    base: '#3b5a2c', noise: '0.14 0 0 0 0.11  0.28 0 0 0 0.20  0.08 0 0 0 0.07  0 0 0 0 1', tuft: [96, 130, 44, 20],
    litter(on) {
      const { per, spot, r } = on
      let s = ''
      for (let i = 0; i < per(1.5); i++) { const [x, y] = spot(), a = r() * TAU, l = 6 + r() * 8, tone = r() < 0.4 ? `hsl(${f(28 + r() * 16)} 42% ${f(22 + r() * 14)}%)` : `hsl(${f(96 + r() * 30)} 42% ${f(17 + r() * 15)}%)`; s += `<path d="M0 0Q${f(l * 0.5)} ${f(-l * 0.42)} ${f(l)} 0Q${f(l * 0.5)} ${f(l * 0.42)} 0 0Z" transform="translate(${f(x)} ${f(y)}) rotate(${f((a * 180) / Math.PI)})" fill="${tone}" opacity=".85"/>` }
      for (let i = 0; i < per(0.4); i++) { const [x, y] = spot(); s += tussock(x, y, r, 6, 13, `hsl(${f(104 + r() * 22)} 46% ${f(24 + r() * 14)}%)`, 2.6) }
      for (let i = 0; i < per(0.12); i++) { let [x, y] = spot(), d = `M${f(x)} ${f(y)}`, a = r() * TAU; for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 1.4; x += Math.cos(a) * 17; y += Math.sin(a) * 17; d += `L${f(x)} ${f(y)}` } s += `<path d="${d}" fill="none" stroke="#1c2d12" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/><path d="${d}" fill="none" stroke="#5e7f38" stroke-width="1.4" stroke-linejoin="round" opacity=".7"/>` }
      for (let i = 0; i < per(0.05); i++) { const [x, y] = spot(); s += flowerPatch(x, y, 12, r, r() < 0.5 ? '#e0523a' : '#e08ad0') }
      return [cloud(on, 0.1, '#7fa348', '#0c1c08', 0.18), s]
    },
  },
  // Sedge and duckweed, and water standing wherever it can.
  swamp: {
    base: '#525a37', noise: '0.18 0 0 0 0.20  0.20 0 0 0 0.23  0.12 0 0 0 0.12  0 0 0 0 1', tuft: [60, 88, 30, 25],
    litter(on) {
      const { per, spot, r } = on
      let s = ''
      for (let i = 0; i < per(0.16); i++) { const [x, y] = spot(), w = 16 + r() * 34, h = w * (0.4 + r() * 0.16); const d = patch(x, y, w, h, r); s += `<path d="${d}" fill="#33483f" stroke="#22260f" stroke-width="6" stroke-opacity=".5" paint-order="stroke" opacity=".9"/><path d="M${f(x - w * 0.6)} ${f(y - h * 0.3)}q${f(w * 0.4)} ${f(-h * 0.4)} ${f(w * 0.9)} 0" fill="none" stroke="#b9ccb8" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>${speckle(x, y, r, 8, w * 1.5, '#7d9a3e', 3.2)}` }
      for (let i = 0; i < per(0.8); i++) { const [x, y] = spot(); s += tussock(x, y, r, 6, 12, `hsl(${f(58 + r() * 26)} 34% ${f(24 + r() * 18)}%)`, 2) }
      for (let i = 0; i < per(0.3); i++) { const [x, y] = spot(); s += speckle(x, y, r, 8, 30, `hsl(${f(74 + r() * 18)} 40% ${f(28 + r() * 12)}%)`, 3.6) }
      return [cloud(on, 0.1, '#8d9a56', '#141a0a', 0.18), s]
    },
  },
  // Dry grass in tussocks, with bare earth between.
  savanna: {
    base: '#b39a52', noise: '0.22 0 0 0 0.54  0.20 0 0 0 0.44  0.12 0 0 0 0.20  0 0 0 0 1', tuft: [38, 52, 46, 48],
    litter(on) {
      const { per, spot, pebble, r } = on
      let s = ''
      for (let i = 0; i < per(2.2); i++) { const [x, y] = spot(); s += tussock(x, y, r, 5, 9 + r() * 7, `hsl(${f(40 + r() * 12)} ${f(44 + r() * 14)}% ${f(40 + r() * 26)}%)`, 1.5) }
      for (let i = 0; i < per(0.24); i++) { const [x, y] = spot(); s += tussock(x, y, r, 9, 20, `hsl(${f(42 + r() * 8)} 48% ${f(34 + r() * 14)}%)`, 2) }
      for (let i = 0; i < per(0.25); i++) { const [x, y] = spot(); s += pebble(x, y, 1.6 + r() * 3, 30) }
      return [cloud(on, 0.1, '#e2c97c', '#7a4f2a', 0.16), s]
    },
  },
  // Open water, with long swells on it and light on their tops. Nothing grows here.
  sea: {
    base: '#1d5b70', noise: '0.10 0 0 0 0.05  0.24 0 0 0 0.22  0.22 0 0 0 0.31  0 0 0 0 1',
    litter(on) {
      const { per, spot, r } = on
      let long = '', short = '', glints = ''
      for (let i = 0; i < per(0.2); i++) { const [x, y] = spot(), w = 60 + r() * 130; long += `M${f(x)} ${f(y)}q${f(w * 0.25)} ${f(-w * 0.12)} ${f(w * 0.5)} 0t${f(w * 0.5)} ${f((r() - 0.5) * 12)}` }
      for (let i = 0; i < per(1.1); i++) { const [x, y] = spot(), w = 14 + r() * 22; short += `M${f(x)} ${f(y)}q${f(w * 0.5)} ${f(-w * 0.32)} ${f(w)} 0` }
      for (let i = 0; i < per(0.7); i++) { const [x, y] = spot(); glints += `M${f(x)} ${f(y)}h${f(3 + r() * 8)}` }
      return [cloud(on, 0.1, '#5fb0ba', '#04202c', 0.2), `<g fill="none" stroke-linecap="round"><path d="${long}" stroke="#0c3c50" stroke-width="7" opacity=".3" transform="translate(0 6)"/><path d="${long}" stroke="#63aebb" stroke-width="4" opacity=".28"/><path d="${short}" stroke="#7fc3cc" stroke-width="2" opacity=".42"/><path d="${glints}" stroke="#e8f8f6" stroke-width="1.8" opacity=".5"/></g>`]
    },
  },
  // Clinker and ash, split by the heat under it.
  volcanic: {
    base: '#3c3533', noise: '0.18 0 0 0 0.13  0.15 0 0 0 0.11  0.15 0 0 0 0.11  0 0 0 0 1', tuft: [10, 24, 8, 26],
    litter(on) {
      const { per, spot, r } = on
      let s = ''
      for (let i = 0; i < per(0.3); i++) { let [x, y] = spot(), d = `M${f(x)} ${f(y)}`, a = r() * TAU; for (let k = 0; k < 4 + r() * 5; k++) { a += (r() - 0.5) * 1.5; x += Math.cos(a) * 18; y += Math.sin(a) * 18; d += `L${f(x)} ${f(y)}` } const hot = r() < 0.12; s += `<path d="${d}" fill="none" stroke="${hot ? '#7a1f08' : '#0e0b0b'}" stroke-width="${f(1.6 + r() * 2.4)}" stroke-linejoin="round" stroke-linecap="round" opacity=".8"/>${hot ? `<path d="${d}" fill="none" stroke="#ff8a2a" stroke-width="1.3" stroke-linejoin="round" opacity=".8"/>` : ''}` }
      for (let i = 0; i < per(1.5); i++) { const [x, y] = spot(), n = 1.4 + r() * 3.8; s += `<path d="M${f(x - n)} ${f(y + n * 0.4)}L${f(x - n * 0.3)} ${f(y - n * 0.8)}L${f(x + n)} ${f(y - n * 0.2)}L${f(x + n * 0.5)} ${f(y + n * 0.8)}Z" fill="hsl(${f(8 + r() * 20)} 7% ${f(15 + r() * 20)}%)" stroke="#0b0908" stroke-width="1"/>` }
      for (let i = 0; i < per(0.4); i++) { const [x, y] = spot(); s += speckle(x, y, r, 9, 44, '#9a918c', 1.5) }
      return [cloud(on, 0.1, '#857b77', '#0a0808', 0.2), s]
    },
  },
}

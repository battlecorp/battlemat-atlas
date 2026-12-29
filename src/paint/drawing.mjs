// Shared SVG primitives, filters and labels. Coordinates are in grid cells.

export const CELL = 70

export const px = (cells) => +(cells * CELL).toFixed(1)
export const FONT = `'DejaVu Serif', Georgia, 'Times New Roman', serif`

export const DEFS = `
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="softer" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="20"/></filter>
  <filter id="wobble" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="11" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="4" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" seed="3" stitchTiles="stitch"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.9 0.9 0.9 0 -0.95"/>
  </filter>
  <filter id="mottle" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.008" numOctaves="4" seed="21"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 1.5 0 0 -1.25"/>
  </filter>
  <filter id="light" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="3" seed="33"/>
    <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 .85  1.6 1.2 0 0 -1.35"/>
  </filter>
  <filter id="rock" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.014 0.022" numOctaves="5" seed="8"/>
    <feColorMatrix type="matrix" values="0.20 0 0 0 0.03  0.19 0 0 0 0.028  0.25 0 0 0 0.04  0 0 0 0 1"/>
  </filter>
  <filter id="glints" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.018 0.05" numOctaves="3" seed="9"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0.8  0 0 0 0 0.95  0 0 0 0 0.95  2.6 2.6 0 0 -2.75"/>
  </filter>
  <radialGradient id="warm"><stop offset="0" stop-color="#ffb04a" stop-opacity=".55"/><stop offset=".35" stop-color="#ff8a2a" stop-opacity=".22"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>
  <radialGradient id="stoneTop"><stop offset="0" stop-color="#8f8778"/><stop offset=".7" stop-color="#625c50"/><stop offset="1" stop-color="#3b362e"/></radialGradient>
  <radialGradient id="canopy"><stop offset="0" stop-color="#5f8f3a"/><stop offset=".65" stop-color="#3f6f2b"/><stop offset="1" stop-color="#264a1e"/></radialGradient>
  <radialGradient id="vignette" cx="50%" cy="50%" r="75%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>`

// What only the maps use: finer blurs and line work, fire, cloth, depth and daylight.
const MAP_DEFS = `
  <filter id="blur2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>
  <filter id="ink" x="-12%" y="-12%" width="124%" height="124%">
    <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="17" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <pattern id="weave" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 1.5 H6 M0 4.5 H6" stroke="#000" stroke-width="1" opacity=".14"/><path d="M1.5 0 V6 M4.5 0 V6" stroke="#fff" stroke-width=".8" opacity=".07"/></pattern>
  <radialGradient id="fire"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffb347"/><stop offset=".8" stop-color="#e8591a"/><stop offset="1" stop-color="#8a2408"/></radialGradient>
  <linearGradient id="abyss" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a3442"/><stop offset=".8" stop-color="#3d5068"/><stop offset="1" stop-color="#6f8aa6"/></linearGradient>
  <linearGradient id="daylight" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c0" stop-opacity=".42"/><stop offset="1" stop-color="#fff0c0" stop-opacity="0"/></linearGradient>`

export const svg = (cols, rows, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * CELL}" height="${rows * CELL}" viewBox="0 0 ${cols * CELL} ${rows * CELL}">
<defs>${DEFS}${MAP_DEFS}</defs>
${body}
</svg>`

// ---- Things drawn on maps -------------------------------------------------
// Light falls from the top left: shadows lie down and to the right, and what
// faces up and left is the lighter side.

export const f = (n) => +n.toFixed(1)
export const TAU = Math.PI * 2
export const pick = (r, list) => list[Math.floor(r() * list.length)]
export const dot = (x, y, radius, attrs = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(radius)}" ${attrs}/>`
// A piece drawn about its own middle, set down at a place (in cells) and turned.
export const at = (x, y, turn, body) => `<g transform="translate(${px(x)} ${px(y)})${turn ? ` rotate(${turn})` : ''}">${body}</g>`
// Where a shadow falls for a piece that has been turned.
export const cast = (turn = 0, dx = 6, dy = 8) => {
  const a = (-turn * Math.PI) / 180
  return [f(dx * Math.cos(a) - dy * Math.sin(a)), f(dx * Math.sin(a) + dy * Math.cos(a))]
}
// A smooth line through points in pixels (closed: a smooth outline).
export const curve = (pts, closed = false) => {
  const n = pts.length, p = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))])
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2)
    d += ` C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`
  }
  return d + (closed ? ' Z' : '')
}
export const inPx = (pts) => pts.map(([x, y]) => [px(x), px(y)])
// Places every `step` cells along a line of points (in cells), with the line's heading there.
export const along = (pts, step = 0.25) => {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay), heading = Math.atan2(by - ay, bx - ax)
    for (let d = 0; d < len; d += step) out.push([ax + ((bx - ax) * d) / len, ay + ((by - ay) * d) / len, heading])
  }
  return out
}

// A filter works within the box of what it is given, and a line's box leaves
// out its thickness. Putting this beside the line makes the box the whole map.
export const whole = '<rect width="100%" height="100%" fill="none"/>'

// The disc a numbered lesson pin stands on.
export const plate = (x, y) => `<g>
  <circle cx="${px(x + 0.5) + 3}" cy="${px(y + 0.5) + 5}" r="${px(0.47)}" fill="#000" opacity=".35" filter="url(#soft)"/>
  <circle cx="${px(x + 0.5)}" cy="${px(y + 0.5)}" r="${px(0.46)}" fill="#eadfc6" stroke="#3a2d1c" stroke-width="3"/>
  <circle cx="${px(x + 0.5)}" cy="${px(y + 0.5)}" r="${px(0.37)}" fill="none" stroke="#a8906a" stroke-width="2" stroke-dasharray="5 4"/>
</g>`

// Words on the ground, as if painted or carved there.
export const label = (x, y, text, { size = 0.42, color = '#f1e6cc', opacity = 0.8, rotate = 0, anchor = 'middle', spacing = 2 } = {}) =>
  `<text x="${px(x)}" y="${px(y)}" transform="rotate(${rotate} ${px(x)} ${px(y)})" text-anchor="${anchor}" font-family="${FONT}" font-size="${px(size)}" font-weight="700" letter-spacing="${spacing}" fill="${color}" opacity="${opacity}" stroke="#000" stroke-opacity=".35" stroke-width="1" paint-order="stroke">${text}</text>`

// The lesson's name on a ribbon in a corner of its map.
export const banner = (text, cols) => {
  const w = px(Math.max(6, text.length * 0.3 + 1.2)), h = px(0.9), x = px(cols) - w - px(0.45), y = px(0.35)
  return `<g>
    <rect x="${x + 4}" y="${y + 6}" width="${w}" height="${h}" rx="8" fill="#000" opacity=".4" filter="url(#soft)"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#2a2018" stroke="#c9a657" stroke-width="3" opacity=".94"/>
    <text x="${x + w / 2}" y="${y + h * 0.68}" text-anchor="middle" font-family="${FONT}" font-size="${px(0.44)}" font-weight="700" letter-spacing="2" fill="#f0dfb4">${text}</text>
  </g>`
}

// A box chalked on the ground.
export const outline = (x, y, w, h, { color = '#f1e6cc', dash = '14 9', opacity = 0.75 } = {}) =>
  `<g filter="url(#ink)"><rect x="${px(x) + 4}" y="${px(y) + 4}" width="${px(w) - 8}" height="${px(h) - 8}" rx="8" fill="${color}" fill-opacity=".07" stroke="${color}" stroke-width="4" stroke-dasharray="${dash}" opacity="${opacity}"/></g>`

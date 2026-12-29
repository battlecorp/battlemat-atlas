const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
// A colour part of the way from one to another, each as #rrggbb.
export const blend = (a, b, t) => { const to = rgb(b); return `#${rgb(a).map((v, i) => Math.round(Math.max(0, Math.min(255, v + (to[i] - v) * t))).toString(16).padStart(2, '0')).join('')}` }

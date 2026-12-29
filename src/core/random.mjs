// A small seeded generator, so that whatever is drawn or scattered with it
// comes out the same every time.
export const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// An id for something in a drawing, from the text of it. A browser takes an id
// to mean the first thing in the picture that has it, so a fixed one would cut
// the second cliff on a map to the shape of the first.
export const idOf = (kind, text) => {
  let h = 0
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return `${kind}-${(h >>> 0).toString(36)}`
}

// ---- Chance by place ------------------------------------------------------
// What is left to chance can depend on where a thing stands instead of on what
// was drawn before it, so that one thing more leaves the rest as it was.
//
// A number from 0 to 1 for a point of the integer lattice.
export const hash = (x, y, s = 0) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const ease = (t) => t * t * (3 - 2 * t)
// Smooth noise from 0 to 1.
export const noise = (x, y, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = ease(x - xi), v = ease(y - yi)
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
// A seed for what stands at a place.
export const seedAt = (x, y, seed = 1) => Math.floor(hash(Math.round(x * 100), Math.round(y * 100), seed) * 1e9)

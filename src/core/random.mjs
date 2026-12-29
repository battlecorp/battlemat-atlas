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

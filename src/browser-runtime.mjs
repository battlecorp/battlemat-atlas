// A worker runs one synchronous drawing callback at a time. Save the enclosing
// counter even when a nested drawing throws. Outside a sheet, IDs keep advancing.
let clips = 0
export const nextClip = () => ++clips
export function withSheet(draw) {
  const previous = clips
  clips = 0
  try {
    return draw()
  } finally {
    clips = previous
  }
}

// Register the trusted data from browserFonts() once in each drawing worker.
// Unlabelled sheets need neither the font files nor the advance tables.
const fonts = new Map()
export function registerFonts(data) {
  for (const [name, { base64, widths }] of Object.entries(data)) {
    fonts.set(name, {
      base64,
      width: letter => widths[letter.codePointAt(0)] ?? 0.5,
      get bytes() { return Uint8Array.from(atob(base64), c => c.charCodeAt(0)) },
    })
  }
}

export function getFont(name) {
  if (!fonts.has(name)) throw new Error(`Missing font ${name}. Call registerFonts() before drawing labels.`)
  return fonts.get(name)
}

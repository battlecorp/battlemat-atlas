import { AsyncLocalStorage } from 'node:async_hooks'
import { readFileSync } from 'node:fs'
import { brotliDecompressSync } from 'node:zlib'

const sheets = new AsyncLocalStorage()
const standalone = { clips: 0 }
export const withSheet = (draw) => sheets.run({ clips: 0 }, draw)
export const nextClip = () => ++(sheets.getStore() ?? standalone).clips

// A WOFF2 file is a list of its tables, then all of them in one brotli stream.
// Those wanted here are known by number: cmap (which glyph a letter is), head
// (the size of the em), hhea and hmtx (how far each glyph moves the pen).
const CMAP = 0, HEAD = 1, HHEA = 2, HMTX = 3, GLYF = 10, LOCA = 11, NAMED = 63

function readWidths(file) {
  let p = 48, offset = 0
  const number = () => { let n = 0, byte; do { byte = file[p++]; n = n * 128 + (byte & 127) } while (byte & 128); return n }
  const at = {}
  for (let i = 0, count = file.readUInt16BE(12); i < count; i++) {
    const flags = file[p++], table = flags & 63, form = flags >> 6
    if (table === NAMED) p += 4
    const size = number()
    // Outlines are repacked unless their form is 3, other tables if it is not 0.
    const repacked = table === GLYF || table === LOCA ? form !== 3 : form !== 0
    at[table] = offset
    offset += repacked ? number() : size
  }
  const data = brotliDecompressSync(file.subarray(p, p + file.readUInt32BE(20)))
  const u16 = (n) => data.readUInt16BE(n)

  const em = u16(at[HEAD] + 18), wide = u16(at[HHEA] + 34)
  let map
  for (let i = 0, count = u16(at[CMAP] + 2); i < count; i++) {
    const start = at[CMAP] + data.readUInt32BE(at[CMAP] + 4 + i * 8 + 4)
    if (u16(start) === 4) map = start
  }
  if (map === undefined) throw new Error('the font has no table of letters that can be read')
  // Format 4: runs of codes, each with an end, a start, a shift and a way to
  // a list of glyphs if the shift will not do.
  const runs = u16(map + 6) / 2, ends = map + 14, starts = ends + 2 * runs + 2, shifts = starts + 2 * runs, lists = shifts + 2 * runs
  return (letter) => {
    const code = letter.codePointAt(0)
    for (let i = 0; i < runs; i++) {
      if (code > u16(ends + 2 * i)) continue
      const start = u16(starts + 2 * i), list = u16(lists + 2 * i)
      if (code < start) break
      const listed = list ? u16(lists + 2 * i + list + 2 * (code - start)) : code
      const glyph = listed ? (listed + u16(shifts + 2 * i)) & 0xffff : 0
      if (glyph) return u16(at[HMTX] + 4 * Math.min(glyph, wide - 1)) / em
      break
    }
    return 0.5
  }
}

const fonts = new Map()
export function getFont(name) {
  if (!fonts.has(name)) {
    const bytes = readFileSync(new URL(`../fonts/${name}.woff2`, import.meta.url))
    const base64 = bytes.toString('base64')
    const width = readWidths(bytes)
    fonts.set(name, { base64, width, get bytes() { return Buffer.from(bytes) } })
  }
  return fonts.get(name)
}

// Widths in ems from the same WOFF2 metrics on both platforms.
import { getFont } from '#ink-runtime'
import { filename } from '../faces.mjs'

const NAMES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
// Words as their letters, each { letter, width } with its width in ems. The
// words are SVG, in which '&amp;' is one letter.
export function letters(words, { font = 'fell', italic = false } = {}) {
  const { width } = getFont(filename(font, italic))
  return (words.match(/&#?\w+;|[^]/gu) ?? []).map((letter) => {
    const code = /^&#(x?)(\w+);$/i.exec(letter)
    const plain = code ? String.fromCodePoint(parseInt(code[2], code[1] ? 16 : 10)) : NAMES[letter.slice(1, -1)] ?? letter
    return { letter, width: width(plain) }
  })
}
// How wide words are, in cells, lettered as `text` letters them.
export const measure = (words, { size = 0.6, spacing = 0, ...face } = {}) => letters(words, face).reduce((sum, { width }) => sum + width * size + spacing, -spacing)

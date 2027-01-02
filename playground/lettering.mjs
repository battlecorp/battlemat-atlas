// Names, titles, compasses and scales for towns and regional maps, in Atlas's hands.
import * as atlas from '@battlecorp/battlemat-atlas/atlas'

// Words are text, and never markup.
export const plain = words => String(words ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
export function lettered(one, step, said, { cartouche, HANDS, label, rose, scaleBar } = atlas) {
  const { kind, x, y } = one
  if (kind === 'label') {
    if (!one.text?.trim()) return
    const hand = HANDS[one.hand] ? one.hand : 'town', { size, spacing = 0 } = HANDS[hand], k = one.scale ?? 1
    return label(plain(one.text), one.line ?? [x, y], { kind: hand, size: size * k, spacing: spacing * k, ...(one.line ? { at: one.at ?? 0.5 } : { turn: one.turn ?? 0 }) })
  }
  if (kind === 'title') return cartouche(x, y, [plain(one.text) || ' ', plain(one.note)].filter(Boolean), { kind: one.of })
  if (kind === 'rose') return rose(x, y, one.r, { north: one.north ?? 0 })
  if (kind === 'scale') return scaleBar(x - 3, y, { every: 2, count: 3, step: one.step ?? step, words: plain(one.said || said), size: 0.34 })
}

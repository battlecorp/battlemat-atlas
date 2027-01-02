// Countries from the pieces that one draws: land, mountains, rivers, woods, roads and
// places. Atlas roughens the shores and strews the peaks and trees, and keeps them off
// whatever else is there. The `library` can be one that keeps an account of it.
import * as atlas from '@battlecorp/battlemat-atlas/atlas'
import * as core from '@battlecorp/battlemat-atlas/core'
import { lettered, plain } from './lettering.mjs'
import { crossing, meetings, middleOf } from './shapes.mjs'
import { real } from './edit.mjs'

const symbols = ['city', 'town', 'village', 'keep', 'tower', 'ruin', 'stones', 'barrow', 'cave', 'camp', 'mill', 'beacon']
const beasts = ['ship', 'serpent', 'whale', 'dragon']

export function regionOf(placed, { seed = 1, cols, rows, library = { atlas, core } } = {}) {
  const { atlas, core } = library, { coast, sea, lake, river, road, border, rampart, range, hills, forest, marsh, dunes, grass, waste, fields, scarp, mountain, volcano, tree, bridge, wash, waves, place } = atlas
  const grounds = { hills, marsh, dunes, grass, waste, fields }
  const pieces = placed.map(one => ({ ...real(one, core.smooth), seed: (one.seed ?? 1) % 9973 + (one.fixed ?? seed) })), parts = [], failed = [], lands = [], rivers = [], roads = []
  const make = (one, build) => { try { const made = build(); if (made) parts.push(made) } catch { failed.push(one) } }
  const name = (one, where, hand, more) => one.name && parts.push(atlas.label(plain(one.name), where, { kind: hand, ...more }))
  for (const one of pieces) if (one.kind === 'land') make(one, () => { lands.push(coast(one.area, { rough: one.rough, seed: one.seed })) })
  if (lands.length) parts.push(sea(lands), waves([[0, 0], [cols, 0], [cols, rows], [0, rows]], { seed }))
  for (const one of pieces) {
    const { kind, seed, x, y, size } = one
    if (kind === 'land') name(one, middleOf(one.area), 'region')
    if (kind === 'lake') make(one, () => { const shore = coast(one.area, { rough: one.rough, seed }); name(one, middleOf(one.area), 'water', { size: 0.36 }); return lake(shore, { seed }) })
    if (kind === 'river') make(one, () => { const made = river(one.line, { width: [Math.max(1, one.width * 0.3), one.width], seed }); rivers.push(made); name(one, made.course, 'water', { at: 0.5 }); return made })
    if (kind === 'road') make(one, () => { const made = road(one.line, { kind: one.of, seed }); roads.push(made); name(one, made.course, 'note', { lift: 0.4 }); return made })
    if (kind === 'border') make(one, () => border(one.line, { kind: one.of, seed }))
    if (kind === 'rampart') make(one, () => { name(one, one.line, 'note', { lift: 1.2 }); return rampart(one.line) })
    if (kind === 'scarp') make(one, () => scarp(one.line, { side: +one.side, seed }))
    if (kind === 'range') make(one, () => { name(one, one.line, 'range', { spread: 0.9 }); return range(one.line, { height: one.height, breadth: one.breadth, shade: one.shade, seed }) })
    if (grounds[kind]) make(one, () => { name(one, middleOf(one.area), 'wood'); return grounds[kind](one.area, { seed }) })
    if (kind === 'forest') make(one, () => { name(one, middleOf(one.area), 'wood'); return forest(one.area, { kind: one.trees, seed, ...(one.tint && { tint: one.tint }) }) })
    if (kind === 'wash') make(one, () => { name(one, middleOf(one.area), 'realm', { size: 0.7, spacing: 0.3 }); return wash(one.area, one.color, { seed, ...(one.banded && { band: 0.6 }) }) })
    if (kind === 'mountain') make(one, () => place((x, y) => mountain(x, y, size * 1.1, size, { seed: one.seed, shade: one.shade }), x, y, plain(one.name), { side: 's', kind: 'note' }))
    if (kind === 'volcano') make(one, () => place((x, y) => volcano(x, y, size * 1.3, size, { seed: one.seed }), x, y, plain(one.name), { side: 's', kind: 'note' }))
    if (kind === 'tree') make(one, () => tree(x, y, size, { kind: one.trees, seed }))
    if (symbols.includes(kind)) make(one, () => place((x, y) => atlas[kind](x, y, size, { seed: one.seed }), x, y, plain(one.name), { side: one.side, kind: kind === 'city' ? 'city' : ['town', 'keep', 'village'].includes(kind) ? 'town' : 'note' }))
    if (beasts.includes(kind)) make(one, () => place((x, y) => atlas[kind](x, y, size, { flip: !!one.flip, ...(kind === 'dragon' && { fill: lands.length ? atlas.LAND : undefined }) }), x, y, plain(one.name), { side: 's', kind: 'note' }))
    if (['label', 'title', 'rose', 'scale'].includes(kind)) make(one, () => lettered(one, 10, 'Miles', atlas))
  }
  for (const one of roads) for (const other of rivers) for (const at of meetings(one.course, other.course)) parts.push(bridge(...crossing(one.course, other.course, at)))
  return { parts, failed: failed.length }
}

// Maps are kept in the browser, each under a key of its own, and can be written to a file
// and read back. Whatever comes out of a file is only data, and is looked through before
// any of it reaches a drawing: known kinds and settings, finite numbers and short words.
import { bases, defaults, own, span } from './catalog.mjs'
import { untouched } from './edit.mjs'
import { mediumOf, toolOf } from './kits.mjs'
import { biomes, grows, starts } from './starters.mjs'

const app = 'atlas-playground', prefix = 'atlas/'
export const limit = 5e6

// ---- Looking through ---------------------------------------------------------
const spoken = ['name', 'text', 'note', 'said'], color = /^#[\da-f]{3,8}$/i, word = /^[\w-]{0,24}$/
const words = (value, most = 80) => String(value).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, most)
const within = (n, low, high) => Math.min(high, Math.max(low, n))
// Anything drawn can be this far off the sheet, and this large.
const far = 200, large = { r: 12, w: 20, d: 20, size: 12, width: 20, length: 30, height: 6, breadth: 12, drop: 6, scale: 4, n: 60, steps: 40, sat: 12 }

function checked(value, key = '', depth = 0) {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number' && Number.isFinite(value)) return key === 'seed' || key === 'fixed' ? within(Math.round(value), 0, 2e9) : large[key] ? within(value, 0, large[key]) : within(value, -1e4, 1e4)
  if (typeof value === 'string') return spoken.includes(key) ? words(value) : word.test(value) || color.test(value) ? value : undefined
  if (!value || depth > 3) return
  if (Array.isArray(value)) {
    if (value.length > 2000) return
    const list = value.map(one => checked(one, '', depth + 1))
    return list.includes(undefined) ? undefined : list
  }
  if (typeof value !== 'object') return
  return Object.fromEntries(Object.entries(value).slice(0, 40).filter(([name]) => /^[a-z]\w{0,20}$/i.test(name) && name !== 'svg' && name !== 'layer')
    .map(([name, one]) => [name, checked(one, name, depth + 1)]).filter(([, one]) => one !== undefined))
}
const isPoint = p => Array.isArray(p) && p.length === 2 && p.every(n => typeof n === 'number' && Math.abs(n) <= far)
const isCells = c => Array.isArray(c) && c.length === 4 && c.every(Number.isInteger) && Math.abs(c[0]) <= far && Math.abs(c[1]) <= far && c[2] > 0 && c[3] > 0 && c[2] <= 100 && c[3] <= 100
const isRing = (ring, least) => Array.isArray(ring) && ring.length >= least && ring.every(isPoint)

// One thing of one's own, or nothing if there is no such thing.
export const kinds = ('pool mud snow bare fissure scree leaves needles moss roots tracks road stream ravine ledge shading contour snowfield bridge brambles fallen boulder rubble stump log cave fern reeds flowers '
  + 'tussock heath bush trodden paving podium dais fire tent bedroll palisade lookout torch crate barrel sack chest cart rack well fountain stall blanket boards wall column statue altar brazier waves shoal whirlpool '
  + 'wake flotsam coral rock hull castle hole hatch ladder steps mast post spar cannon helm capstan anchor coil skiff gangplank grapnel lantern bulkhead bars panes door bunk hammock stove table stool yard rigging tree').split(' ')
function thing(raw, medium) {
  const one = raw && typeof raw === 'object' && !Array.isArray(raw) && checked(raw)
  if (!one || (one.tool !== undefined && typeof one.tool !== 'string')) return
  const tool = one.tool === undefined ? undefined : toolOf(medium, one.tool)
  // Without a tool it was generated, and only scenes generate things.
  if (tool ? !tool.thing : one.tool !== undefined || medium !== 'field' || !kinds.includes(one.kind)) return
  // Only the tool determines which geometry the editor may use for hit testing.
  const shape = tool?.shape ?? 'point'
  if (shape === 'brush' || (one.cells !== undefined && shape !== 'cells') ||
      (one.link !== undefined && shape !== 'link') || (one.points !== undefined && !['area', 'line'].includes(shape))) return
  if (one.plan !== undefined && !tool?.thing.plan) return
  if (one.foot !== undefined && !isPoint(one.foot)) return
  if (spoken.some(key => one[key] !== undefined && typeof one[key] !== 'string')) return
  for (const key of ['outline', 'area', 'line']) if (one[key] !== undefined && !isRing(one[key], key === 'line' ? 2 : 3)) return
  if (tool) {
    const same = tool.fields.some(({ key }) => key === 'kind')
    Object.assign(one, { ...(!same && tool.thing.kind && { kind: tool.thing.kind }), ...(tool.thing.plan && { plan: tool.thing.plan }) })
    for (const { key, values, min, max } of tool.fields) {
      if (one[key] === undefined) continue
      if (values && (!['string', 'number'].includes(typeof one[key]) || !Object.hasOwn(values, one[key]))) {
        if (tool.thing[key] === undefined) delete one[key]
        else one[key] = tool.thing[key]
      }
      if (max !== undefined) one[key] = typeof one[key] === 'number' ? within(one[key], min, max) : tool.thing[key] ?? min
    }
  }
  if (shape === 'line' || shape === 'area') return isRing(one.points, shape === 'area' ? 3 : 2) ? { ...one, shape } : undefined
  if (shape === 'cells') return isCells(one.cells) ? one : undefined
  if (shape === 'link') {
    const { o, x, y, len } = one.link ?? {}
    // A corridor can open along the full width of a large room.
    return ['v', 'h'].includes(o) && [x, y, len].every(Number.isInteger) && len > 0 && len <= span[1] ? one : undefined
  }
  if (one.x === undefined) return !tool && (one.line || one.area) ? one : undefined
  return isPoint([one.x, one.y]) ? one : undefined
}
const list = (value, most, check) => (Array.isArray(value) ? value.slice(0, most) : []).map(check).filter(one => one !== undefined)

const options = {
  style: (v, base) => base.dual && ['paint', 'ink'].includes(v) ? v : base.style,
  seed: (v, base) => base.seed === null ? null : Number.isInteger(v) ? within(v, 1, 99999) : base.seed,
  camp: ['bandits', 'soldiers', 'travellers'], wealth: ['poor', 'modest', 'rich'],
  density: v => Number.isFinite(v) ? within(v, 10, 100) : undefined,
  light: ['original', 'day', 'dusk', 'night', 'indoors', 'dark'], frame: ['original', 'none', 'plain', 'ruled', 'scaled'],
  ground: ['original', 'meadow', 'heath', 'earth', 'snow', 'parchment'], biome: Object.keys(biomes), growth: Object.keys(starts.field),
  cols: v => Number.isInteger(v) ? within(v, ...span) : undefined, rows: v => Number.isInteger(v) ? within(v, ...span) : undefined,
}
// A map as it is kept, { name, base, options }, out of anything at all.
export function read(raw) {
  const base = bases.find(({ id }) => id === raw?.base)
  if (!base) return
  const start = defaults(base), given = raw.options && typeof raw.options === 'object' ? raw.options : {}, medium = mediumOf(base), safe = { ...start }
  for (const [key, value] of Object.entries(given)) {
    if (!Object.hasOwn(start, key) || key === 'edits') continue
    const rule = options[key], now = typeof rule === 'function' ? rule(value, base) : rule ? (rule.includes(value) ? value : undefined) : typeof value === 'boolean' ? value : undefined
    if (now !== undefined) safe[key] = now
  }
  if (base.kind === 'field' && !grows(safe.biome)) safe.growth = 'none'
  const edits = given.edits ?? {}
  safe.edits = {
    ...untouched(),
    keep: list(edits.keep, 5000, ring => isRing(ring, 3) && ring.length <= 2000 ? ring : undefined),
    removed: list(edits.removed, 20000, n => Number.isInteger(n) && n >= 0 ? n : undefined),
    placed: list(edits.placed, 5000, one => thing(one, medium)),
    lots: list(edits.lots, 2000, one => one && isPoint(one.at) ? {
      at: one.at, ...(typeof one.kind === 'string' && Object.hasOwn(lots, one.kind) && { kind: one.kind }), ...(typeof one.cover === 'string' && Object.hasOwn(roofs, one.cover) && { cover: one.cover }),
      ...(typeof one.name === 'string' && { name: words(one.name) }), ...(one.empty === true && { empty: true }),
    } : undefined),
  }
  return { name: words(raw.name || base.name, 60).trim() || base.name, base: base.id, options: safe }
}
const lots = { house: 1, shop: 1, tavern: 1, warehouse: 1, guildhall: 1, temple: 1, townHall: 1, barn: 1, shed: 1 }, roofs = { terracotta: 1, slate: 1, thatch: 1, shingle: 1, lead: 1, copper: 1 }

// ---- Files -------------------------------------------------------------------
export const written = ({ name, base, options }) => JSON.stringify({ app, version: 1, name, base, options })
export function opened(text) {
  if (text.length > limit) throw new Error('This file is too large to be a map.')
  let raw
  try { raw = JSON.parse(text) } catch { throw new Error('This is not a map file.') }
  if (raw?.app !== app) throw new Error('This is not a map from Battlemat Atlas.')
  if (raw.version > 1) throw new Error('This map was saved by a newer version of Battlemat Atlas.')
  const map = read(raw)
  if (!map) throw new Error('This map has no base that the playground knows.')
  return map
}

// ---- In the browser ----------------------------------------------------------
// Storage can be missing, turned off or full. Maps then last until the page is closed.
function attempt(action) {
  try { return action(localStorage) ?? true } catch { return false }
}
// The maps of one's own, the last changed first, and the changes to the examples by their ids.
export function kept() {
  const found = attempt(storage => Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(key => key.startsWith(prefix)).map(key => {
    try { const raw = JSON.parse(storage.getItem(key)), map = read(raw); return map && { ...map, id: key.slice(prefix.length), at: +raw.at || 0, thumb: /^data:image\/(jpeg|webp|png);base64,[\w+/=]+$/.test(raw.thumb) ? raw.thumb : undefined } } catch { /* One that cannot be read is left where it is. */ }
  }).filter(Boolean)) || []
  return found.sort((a, b) => b.at - a.at)
}
// Whether it could be saved.
export const keep = (id, map, thumb) => attempt(storage => storage.setItem(prefix + id, JSON.stringify({ app, version: 1, ...map, thumb, at: Date.now() })))
export const forget = id => attempt(storage => storage.removeItem(prefix + id))
// Small choices about the page itself, such as whether the pane is folded away.
export const recall = key => attempt(storage => storage.getItem('atlas-' + key) ?? false)
export const remember = (key, value) => attempt(storage => storage.setItem('atlas-' + key, value))
export const mine = id => id.startsWith('my-')
export const newId = () => 'my-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36)
export const itemOf = ({ id, name, base }) => own(bases.find(one => one.id === base), id, name)

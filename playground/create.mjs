// The dialog for a new map: its kind, size and what it begins with.
import { bases, defaults, sizes, span } from './catalog.mjs'
import { biomes, grows, started, starts } from './starters.mjs'
import { $, button, choices, count, field, make, select, words } from './ui.mjs'

const dialog = $('#create')
const kinds = { field: 'Battle map', plan: 'Dungeon', town: 'Town', chart: 'Region' }
const told = {
  field: 'Trees, tents, roads, rivers and walls. Shown in Paint or Ink.', plan: 'Rooms, corridors, caves and doors, in Ink.',
  town: 'Districts, streets, walls, rivers and single buildings.', chart: 'Land, mountains, rivers, forests and places.',
}
// done is given { name, base, options }.
export function newMap(done) {
  const map = { kind: 'field', name: '', biome: 'woodland', start: 'none', cols: sizes.field[0], rows: sizes.field[1] }
  const form = make('form'), body = make('div')
  form.method = 'dialog'
  const name = words('', value => { map.name = value })
  name.placeholder = 'Untitled map'
  function fill() {
    body.replaceChildren(make('p', 'told', told[map.kind]))
    field('Name', name, body)
    const size = make('div', 'row size')
    size.append(count(map.cols, span, n => { map.cols = n }), make('span', '', '×'), count(map.rows, span, n => { map.rows = n }), make('span', '', 'cells'))
    size.children[0].setAttribute('aria-label', 'Cells across')
    size.children[2].setAttribute('aria-label', 'Cells down')
    const line = make('div', 'row', 'Size')
    line.append(size)
    body.append(line)
    if (map.kind === 'field') field('Ground', select(biomes, map.biome, value => { map.biome = value; fill() }), body)
    const ways = map.kind === 'field' && !grows(map.biome) ? { none: starts.field.none } : starts[map.kind]
    if (!ways[map.start]) map.start = 'none'
    field('Start with', select(ways, map.start, value => { map.start = value }), body)
  }
  const tabs = choices(kinds, map.kind, kind => {
    Object.assign(map, { kind, start: 'none', cols: sizes[kind][0], rows: sizes[kind][1] })
    fill()
  })
  fill()
  const make_ = button('Create map', null, 'plus', 'primary')
  make_.type = 'submit'
  const row = make('div', 'row'), cancel = button('Cancel', () => dialog.close())
  cancel.type = 'button'
  row.append(cancel, make_)
  form.append(make('h2', '', 'New map'), tabs, body, row)
  form.onsubmit = event => {
    event.preventDefault()
    const { kind, cols, rows, start, biome } = map, base = bases.find(({ id }) => id === 'blank-' + kind)
    dialog.close()
    done({ name: name.value.trim() || 'Untitled map', base: base.id, options: { ...defaults(base), cols, rows, biome, growth: kind === 'field' ? start : 'none', edits: started(kind, start, cols, rows) } })
  }
  dialog.replaceChildren(form)
  dialog.showModal()
  name.focus()
}
dialog.onclick = event => {
  const r = dialog.getBoundingClientRect()
  if (event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) dialog.close()
}

import './style.css'
import './divider.mjs'
import { editor, execute } from './editor.mjs'
import { maps, defaults, element, span } from './catalog.mjs'
import { icon } from './icons.mjs'
import { carried, touched, untouched } from './edit.mjs'
import { kits, mediumOf } from './kits.mjs'
import { inspector } from './inspect.mjs'
import { objects } from './objects.mjs'
import { shelves } from './palette.mjs'
import { newMap } from './create.mjs'
import { biomes, grows, starts } from './starters.mjs'
import { forget, itemOf, keep, kept, limit, mine, newId, opened, recall, remember, written } from './store.mjs'
import { $, button, choices, count, field, glyphButton, hidePopup, make, notify, popped, select, showPopup, slider, toggle, words } from './ui.mjs'
import { prepare, display, miniature, over, panning, reset, save, saveText } from './view.mjs'

const popup = $('#popup'), search = $('#search'), exportButton = $('#export')
let worker, sheet
const catalog = fetch('./catalog.json').then(response => response.json())
const mobile = matchMedia('(max-width:920px)')
let item, options, kind = 'maps', elements, api, revision = 0, pending, busy = false, shown
let format = 'webp', factor = 1, quality = 90, slow
for (const el of document.querySelectorAll('[data-icon]')) el.prepend(icon(el.dataset.icon))

// ---- Maps of one's own --------------------------------------------------------
// Every map that is changed is kept in this browser, and the examples go back to what they
// were once the changes to them are undone.
const settings = new Map(), thumbs = new Map(), edited = new Set()
let yours = []
for (const { id, thumb, ...map } of kept()) {
  if (!mine(id) && !maps.some(one => one.id === id)) continue
  settings.set(id, map.options)
  if (mine(id)) yours.push(itemOf({ id, ...map }))
  else edited.add(id)
  if (thumb) thumbs.set(id, thumb)
}
const fileOf = (one = item) => ({ name: one.name, base: one.base ?? one.id, options: settings.get(one.id) })
let saving, warned = false
function saveNow() {
  clearTimeout(saving)
  saving = undefined
  if (!item || item.method) return
  const was = edited.has(item.id), same = !mine(item.id) && JSON.stringify(options) === JSON.stringify(defaults(item))
  const done = same ? forget(item.id) : keep(item.id, fileOf(), thumbs.get(item.id))
  if (!done && !warned) {
    warned = true
    notify('This browser cannot save your maps. Use the map menu to save them as files.')
  }
  if (mine(item.id)) return
  edited[same ? 'delete' : 'add'](item.id)
  if (was === same) list(true)
}
function saveSoon() {
  clearTimeout(saving)
  saving = setTimeout(saveNow, 400)
}
window.addEventListener('pagehide', () => { if (saving) saveNow() })

function addMap({ name, base, options }, thumb) {
  const id = newId(), entry = itemOf({ id, name, base })
  settings.set(id, options)
  if (thumb) thumbs.set(id, thumb)
  yours.unshift(entry)
  if (kind !== 'maps') collection('maps')
  choose(entry)
  list()
  saveNow()
  return entry
}
const copyOf = value => JSON.parse(JSON.stringify(value))
function duplicate() {
  const { name, base, options } = fileOf()
  addMap({ name: (name + ' copy').slice(0, 60), base, options: copyOf(options) }, thumbs.get(item.id))
  notify('You are now editing a copy.')
}
function discard() {
  const gone = item, was = { options, thumb: thumbs.get(gone.id), at: yours.indexOf(gone) }
  clearTimeout(saving)
  saving = undefined
  forget(gone.id)
  settings.delete(gone.id)
  yours = yours.filter(one => one !== gone)
  choose(yours[Math.min(was.at, yours.length - 1)] ?? maps[0])
  list()
  notify('Deleted ' + gone.name + '.', { text: 'Undo', run() {
    settings.set(gone.id, was.options)
    yours.splice(was.at, 0, gone)
    choose(gone)
    list()
    saveNow()
  } })
}
function rename(name) {
  if (!name || name === item.name) return
  const next = { ...item, name }
  yours[yours.indexOf(item)] = next
  item = next
  heading()
  list(true)
  saveSoon()
  if (options.title || item.kind === 'plan') render(undefined, true)
}
const slug = text => text.toLowerCase().replaceAll(' ', '-').replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '') || 'map'
function mapMenu() {
  const own = mine(item.id), act = (text, action, glyph) => popup.append(button(text, () => { hidePopup(); action() }, glyph))
  if (own) popup.append(button('Rename', () => {
    popup.className = ''
    const name = words(item.name, () => {})
    name.onkeydown = event => { if (event.key === 'Enter') done.click() }
    const done = button('Rename', () => { hidePopup(); rename(name.value.trim()) }, 'check', 'primary full')
    popup.replaceChildren(make('h2', '', 'Rename map'))
    field('Name', name)
    popup.append(done)
    name.select()
  }, 'ink'))
  act(own ? 'Duplicate' : 'Make a copy', duplicate, 'copy')
  act('Save as a file', () => {
    saveText(slug(item.name) + '.atlas.json', written(fileOf()))
    notify('Open this file again with Open file.')
  }, 'save')
  if (own) act('Delete', discard, 'trash')
}
$('#more').onclick = event => showPopup(event.currentTarget, mapMenu, 'menu')
$('#new').onclick = () => { browse(false); newMap(addMap) }
$('#open').onclick = () => $('#file').click()
async function openFile(file) {
  try {
    if (file.size > limit) throw new Error('This file is too large to be a map.')
    addMap(opened(await file.text()))
    browse(false)
  } catch (error) { notify(error.message) }
}
$('#file').onchange = event => {
  const [file] = event.target.files
  event.target.value = ''
  if (file) openFile(file)
}
document.addEventListener('dragover', event => { if (event.dataTransfer?.types.includes('Files')) event.preventDefault() })
document.addEventListener('drop', event => {
  const file = event.dataTransfer?.files[0]
  if (!file) return
  event.preventDefault()
  openFile(file)
})

// ---- Changes ------------------------------------------------------------------
// Each map has its own undo history, of its layout and its objects. How it is shown,
// such as the light or the grid, is not part of it.
const layout = ['seed', 'camp', 'density', 'wealth', 'biome', 'growth', 'cols', 'rows'], logs = new Map()
const snapshot = () => Object.fromEntries([...layout, 'edits'].map(key => [key, options[key]]))
const log = () => {
  if (!logs.has(item.id)) logs.set(item.id, { past: [], future: [] })
  return logs.get(item.id)
}
let refresh
function apply(next) {
  const relaid = layout.some(key => next[key] !== options[key]) || next.edits?.keep !== options.edits?.keep
  Object.assign(options, next)
  // What is picked up belongs to the old layout.
  if (relaid) picker.show()
  refresh?.()
  saveSoon()
  render(undefined, !relaid)
}
function revise(change) {
  const before = snapshot(), next = { ...options, ...change }
  // On bare ground there is nothing to lay out again round what was put there.
  const bare = item.recipe === 'own' && (item.kind !== 'field' || (next.growth === 'none' && options.growth === 'none'))
  if (!change.edits && options.edits && layout.some(key => next[key] !== options[key] && (key === 'seed' || !bare))) next.edits = carried(options.edits, mediumOf(item))
  if (JSON.stringify(before) !== JSON.stringify(Object.fromEntries(Object.keys(before).map(key => [key, next[key]])))) {
    log().past.push(before)
    log().future = []
  }
  apply(next)
}
function step(from, to) {
  const next = log()[from].pop()
  if (!next) return
  log()[to].push(snapshot())
  picker.clear()
  apply(next)
}
const undo = () => step('past', 'future'), redo = () => step('future', 'past')
const regenerate = () => revise({ seed: Math.floor(Math.random() * 99999) + 1 })
const about = () => ({ medium: mediumOf(item), seed: options.seed, grid: options.grid })
const inspect = inspector(() => picker, about)
// The tool in hand is shown on the shelves, and the eraser on its own button.
function held(name) {
  pane.mark(name)
  $('#rub')?.setAttribute('aria-pressed', name === 'rubber')
}
const picker = objects({ edits: () => options.edits, commit: edits => revise({ edits }), map: about, inspect, held })

// Keep only the newest request while a slow scene is rendering. A small change to what
// is on the screen says so only if it takes a while.
function render(code, quiet = false) {
  $('#result').hidden = true
  $('#feedback').hidden = true
  exportButton.disabled = true
  clearTimeout(slow)
  if (quiet) slow = setTimeout(() => { $('#progress').hidden = false }, 700)
  else $('#progress').hidden = false
  $('#progress span').textContent = item.kind === 'element' ? 'Drawing element…' : 'Drawing map…'
  $('#error').hidden = true
  pending = { item, options: { ...options }, id: ++revision, code, listing: coding }
  if (!busy) draw()
}
async function draw() {
  busy = true
  const request = pending
  pending = null
  const current = () => request.id === revision
  try {
    const result = request.code !== undefined ? await execute(request.code) : await new Promise((resolve, reject) => {
      worker ??= new Worker('./worker.js', { type: 'module' })
      worker.onmessage = event => resolve(event.data)
      worker.onerror = event => {
        worker.terminate()
        worker = undefined
        reject(new Error(event.message || 'Could not load the map renderer.'))
      }
      worker.postMessage(request)
    })
    if (!current()) return
    if (result.error) throw new Error(result.error)
    if (request.code !== undefined) {
      if (result.text !== undefined) {
        $('#picture').hidden = true
        $('#result').textContent = result.text
        $('#result').hidden = false
        $('#meta').textContent = 'Return value'
        return
      }
    }
    // A piece of a drawing stands on the same paper as the element that it came from.
    const source = await prepare(result.loose ? { ...result, paper: shown?.paper } : result, request.code === undefined || result.loose ? options.background : undefined)
    if (!current()) return
    await display(source, current)
    if (!current()) return
    if (request.code === undefined) {
      shown = result
      if (result.code) script.show(item.id, result.code, item.kind === 'element' ? 'element' : 'map')
    }
    picker.show(request.code === undefined && !script.own && result)
    if (result.failed) notify(result.failed === 1 ? 'One shape could not be drawn there.' : result.failed + ' shapes could not be drawn.')
    if (request.code === undefined && mine(item.id)) {
      thumbs.set(item.id, miniature(114, 78))
      const small = document.querySelector(`.entry[data-id="${item.id}"] .thumb`)
      if (small) small.style.backgroundImage = `url(${thumbs.get(item.id)})`
      saveSoon()
    }
    $('#meta').textContent = result.cols
      ? `${result.cols} × ${result.rows} cells` + (result.wallCount ? ` · ${result.wallCount} walls` : '')
      : request.code !== undefined ? 'Your version · ' + source.width + ' × ' + source.height + ' px' : item.style + '.' + item.method + '()'
    exportButton.disabled = false
  } catch (error) {
    if (!current()) return
    $('#picture').hidden = true
    if (request.code !== undefined) {
      $('#meta').textContent = 'Your version'
      $('#feedback').textContent = error.message
      $('#feedback').hidden = false
      if (mobile.matches) browse(true)
      return
    }
    $('#error span').textContent = error.message
    $('#revert').hidden = !log().past.length || item.kind === 'element'
    $('#error').hidden = false
  } finally {
    if (pending) draw()
    else {
      busy = false
      clearTimeout(slow)
      $('#progress').hidden = true
    }
  }
}
$('#retry').onclick = () => render()
$('#revert').onclick = () => undo()
let coding = false
// The code stands beside the map, which can be worked on as before. With a version of one's
// own there is no map to work on until it is put aside.
function codeMode(active) {
  const { own } = script
  coding = active
  hidePopup()
  document.body.classList.toggle('coding', active)
  $('#code').setAttribute('aria-pressed', active)
  browse(active && mobile.matches)
  if (own) return choose(item, false)
  controls()
  if (active) render(undefined, true)
}
const open = () => document.body.classList.contains('browsing')
// On a small screen the code is in a drawer, and with a version of one's own that can be
// shut to look at the drawing. Otherwise to shut it is to leave it.
$('#code').onclick = () => coding && mobile.matches && !open() ? browse(true) : codeMode(!coding)
const shut = () => mobile.matches && coding && !script.own ? codeMode(false) : browse(false)
const script = editor({
  run(code) {
    browse(false)
    reset()
    render(code)
  },
  changed(own) {
    hidePopup()
    picker.show()
    picker.clear()
    if (!own && mobile.matches && !open()) codeMode(false)
    else controls()
    if (own) return
    reset()
    render(undefined, true)
  },
})

// The list of maps is a drawer on a small screen. On a larger one it stands beside the map
// until it is put away. The code has the same place, so that one of them gives way to the
// other.
let tucked = recall('list') === 'folded'
function browse(open) {
  document.body.classList.toggle('browsing', open)
  document.body.classList.toggle('tucked', tucked)
  $('#browse').setAttribute('aria-expanded', !coding && (mobile.matches ? open : !tucked))
  $('#shade').hidden = !open
  $('main').inert = open
}
function tuck(away) {
  tucked = away
  remember('list', away ? 'folded' : 'open')
  hidePopup()
  browse(false)
}
function reveal() {
  if (coding) codeMode(false)
  if (mobile.matches) browse(true)
  else if (tucked) tuck(false)
}
$('#browse').onclick = () => coding ? reveal() : mobile.matches ? browse(!open()) : tuck(!tucked)
$('#shade').onclick = shut
mobile.onchange = () => { browse(false); controls() }

function thumbnail(entry) {
  const box = make('div', 'thumb')
  if (thumbs.has(entry.id) && mine(entry.id)) {
    box.style.backgroundImage = `url(${thumbs.get(entry.id)})`
    box.style.backgroundSize = 'cover'
    return box
  }
  if (entry.base) entry = maps.find(({ id }) => id === entry.base)
  if (!sheet || !entry) return box
  const { columns, rows } = sheet
  const index = entry.method ? entry.tile : maps.indexOf(entry)
  box.style.backgroundImage = 'url(./thumbs.jpg)'
  box.style.backgroundSize = columns * 100 + '% ' + rows * 100 + '%'
  box.style.backgroundPosition = index % columns * 100 / (columns - 1) + '% ' + Math.floor(index / columns) * 100 / (rows - 1) + '%'
  return box
}
function list(still = false) {
  const entries = $('#entries'), { scrollTop } = entries
  const query = search.value.toLowerCase().trim()
  const source = kind === 'maps' ? [...yours, ...maps] : elements
  if (!source) return
  const groups = new Map()
  for (const entry of source) {
    const text = [entry.name, entry.group, entry.keywords, entry.style].join(' ').toLowerCase()
    if (!query.split(/\s+/).every(word => text.includes(word))) continue
    if (!groups.has(entry.group)) groups.set(entry.group, [])
    groups.get(entry.group).push(entry)
  }
  entries.replaceChildren()
  if (!groups.size) entries.append(make('p', 'empty', 'No matching ' + kind + '.'))
  for (const [group, members] of groups) {
    const rows = make('div')
    const toggle = button(group, () => expand(rows.hidden), null, 'group')
    toggle.append(icon('down'))
    function expand(open) {
      toggle.setAttribute('aria-expanded', open)
      rows.hidden = !open
      if (!open || rows.children.length) return
      for (const entry of members) {
        const link = button('', () => choose(entry), '', 'entry')
        const title = make('span', '', entry.name)
        if (entry.method) title.append(make('small', '', [entry.style, entry.detail].filter(Boolean).join(' · ')))
        else if (edited.has(entry.id)) title.append(make('small', '', 'Edited'))
        link.append(thumbnail(entry), title)
        link.dataset.id = entry.id
        link.setAttribute('aria-current', entry.id === item?.id)
        rows.append(link)
      }
    }
    entries.append(toggle, rows)
    expand(kind === 'maps' || !!query || members.includes(item) || (item?.kind !== 'element' && group === groups.keys().next().value))
  }
  entries.scrollTop = still ? scrollTop : 0
}
function collection(next) {
  kind = next
  $('#own').hidden = kind !== 'maps'
  for (const tab of document.querySelectorAll('.tabs button')) tab.setAttribute('aria-pressed', tab.dataset.kind === kind)
  search.value = ''
  search.placeholder = 'Search ' + kind
  search.setAttribute('aria-label', search.placeholder)
  list()
}
for (const tab of document.querySelectorAll('.tabs button')) tab.onclick = () => collection(tab.dataset.kind)
search.oninput = list
search.onkeydown = event => { if (event.key === 'Enter') $('.entry')?.click() }

function heading() {
  $('h1').textContent = item.name
  document.title = item.name + ' · Battlemat Atlas'
}
function choose(next, navigate = true) {
  if (saving) saveNow()
  hidePopup()
  browse(false)
  script.leave()
  item = next
  $('#code').disabled = false
  if (!settings.has(item.id)) settings.set(item.id, defaults(item))
  options = settings.get(item.id)
  const tab = item.method ? 'elements' : 'maps'
  if (tab !== kind) collection(tab)
  for (const el of document.querySelectorAll('.entry')) el.setAttribute('aria-current', el.dataset.id === item.id)
  heading()
  $('#more').hidden = !!item.method
  $('#meta').textContent = item.method ? item.style + '.' + item.method + '()' : item.group
  $('#picture').hidden = true
  picker.show()
  picker.clear()
  if (navigate && location.hash !== '#' + item.id) history.pushState(null, '', '#' + item.id)
  controls()
  reset()
  render()
}
function fromURL() {
  const id = location.hash.slice(1)
  const next = [...yours, ...maps].find(m => m.id === id) || elements?.find(el => el.id === id)
  if (!next && id && !elements) return
  choose(next ?? maps[0], false)
  collection(kind)
  $('.entry[aria-current=true]')?.scrollIntoView({ block: 'nearest' })
}
window.onpopstate = fromURL

function customize() {
  popup.append(make('h2', '', 'Map settings'))
  const own = item.recipe === 'own'
  function setting(key, title, values, then) {
    const change = value => {
      if (layout.includes(key)) return revise({ [key]: value }), then?.()
      options[key] = value
      saveSoon()
      render()
    }
    return field(title, values ? select(values, options[key], change) : toggle(options[key], change))
  }
  const again = () => { popup.replaceChildren(); customize() }
  if (own) {
    const size = make('div', 'row size')
    size.append(count(options.cols, span, cols => revise({ cols })), make('span', '', '×'), count(options.rows, span, rows => revise({ rows })))
    size.children[0].setAttribute('aria-label', 'Cells across')
    size.children[2].setAttribute('aria-label', 'Cells down')
    const line = make('div', 'row', 'Size')
    line.append(size)
    popup.append(line)
    if (item.kind === 'field') {
      field('Ground', select(biomes, options.biome, biome => { revise({ biome, ...(!grows(biome) && { growth: 'none' }) }); again(); controls() }))
      if (grows(options.biome)) setting('growth', 'Grown over', { ...starts.field, none: 'Nothing' }, () => { again(); controls() })
    }
  }
  if (item.recipe === 'camp') setting('camp', 'Camp', { bandits:'Bandits', soldiers:'Soldiers', travellers:'Travellers' })
  if (item.recipe === 'market' && item.kind === 'scene') setting('wealth', 'Wealth', { poor:'Poor', modest:'Modest', rich:'Rich' })
  if ((item.kind === 'scene' && ['market','camp'].includes(item.recipe)) || (own && item.kind === 'field' && options.growth !== 'none')) {
    field('Density', slider(options.density, { min: 10, step: 5, unit: '%' }, density => revise({ density })))
  }
  if (options.style === 'paint') {
    if (item.kind !== 'wild' || item.recipe === 'gorge') setting('title', 'Title banner')
    setting('vignette', 'Vignette')
  } else if (item.dual) {
    setting('title', 'Title')
  } else if (item.kind === 'plan') {
    setting('numbers', 'Room numbers')
    setting('border', 'Border')
    setting('walls', 'Wall geometry')
    if (item.recipe !== 'vault') setting('title', own ? 'Title' : 'Title and key')
  } else if (['atlas','town'].includes(options.style)) {
    if (item.kind === 'town') setting('ground', 'Ground', { original: own ? 'As it comes' : 'Original', meadow:'Meadow', heath:'Heath', earth:'Earth', snow:'Snow', parchment:'Parchment' })
    setting('frame', 'Frame', { original: own ? 'As it comes' : 'Original', none:'None', plain:'Plain', ruled:'Ruled', scaled:'Scaled' })
    setting('aged', 'Aged paper')
  }
  if (own) {
    const clear = button('Remove everything', () => { hidePopup(); picker.clear(); revise({ edits: untouched() }) }, 'trash', 'full reset')
    clear.disabled = !touched(options.edits)
    popup.append(clear)
  } else popup.append(button(touched(options.edits) ? 'Reset settings and objects' : 'Reset settings', () => {
    picker.clear()
    revise(defaults(item))
    hidePopup()
    controls()
    reset()
  }, 'reset', 'full reset'))
}

// What can be added to this map. The finished examples only take things that stand on them.
function shelf() {
  const medium = mediumOf(item), { style, groups } = kits[medium]
  const skip = item.whole || ['town', 'chart'].includes(medium) ? [] : ['Ground', 'Rooms', 'Doors']
  return { style, groups: Object.entries(groups).filter(([group]) => !skip.includes(group)).map(([group, tools]) => [group, Object.entries(tools).filter(([, tool]) => !(tool.bare && options.style === 'ink'))]) }
}
const pictured = style => ({ sample }) => {
  const [method, detail] = sample.split(' ').at(-1) === sample ? sample.split(':') : sample.slice(sample.indexOf(' ') + 1).split(':'), named = /^(paint|ink|atlas|town) /.exec(sample)?.[1] ?? style
  const same = elements?.filter(el => el.method === method && (el.detail ?? '') === (detail ?? '')) ?? [], entry = same.find(el => el.style === named) ?? same.find(el => el.style === 'paint')
  return entry ? thumbnail(entry) : make('div', 'thumb')
}
function addMenu() {
  const { style, groups } = shelf(), { input, fill } = shelves(popup, { picture: pictured(style), take: name => { hidePopup(); picker.start(name) } })
  fill(groups)
  if (!mobile.matches) input.focus()
}

// On a large screen the shelves stand beside the map, until they are folded away. Choosing
// what is in hand already puts it down again.
const large = matchMedia('(min-width:1200px)'), largest = matchMedia('(min-width:1600px)')
const wide = () => (coding ? largest : large).matches
let folded = recall('pane') === 'folded', filled
const pane = shelves($('#shelves'), {
  picture: tool => pictured(kits[mediumOf(item)].style)(tool),
  take: name => picker.held === name ? picker.clear() : picker.start(name),
  carry: { start: name => picker.start(name), over: event => picker.carry(over(event)), drop: event => picker.drop(over(event)), stop: () => picker.clear() },
})
function beside() {
  const open = wide() && !folded && !script.own && !item.method
  document.body.classList.toggle('paned', open)
  if (!open) return
  const medium = mediumOf(item), { groups } = shelf(), now = JSON.stringify([medium, !!elements, groups.map(([group, tools]) => [group, tools.length])])
  if (now === filled) return
  if (filled && JSON.parse(filled)[0] !== medium) pane.clear()
  filled = now
  pane.fill(groups)
}
function fold(away) {
  folded = away
  remember('pane', away ? 'folded' : 'open')
  hidePopup()
  controls()
}
$('#fold').onclick = () => {
  fold(true)
  $('#add').focus()
}
large.onchange = largest.onchange = () => controls()
function findTool() {
  if (wide() && folded) fold(false)
  if (!document.body.classList.contains('paned')) return $('#add').click()
  hidePopup()
  pane.input.focus()
  pane.input.select()
}

const lights = { original:['Original','moon'], day:['Daylight','sun'], dusk:['Dusk','dusk'], night:['Night','moon'], indoors:['Indoors','sun'], dark:['Darkness','moon'] }
function controls() {
  if (!item) return
  const tools = $('#tools'), seed = $('#seed')
  tools.replaceChildren()
  seed.replaceChildren()
  refresh = undefined
  beside()
  if (script.own) {
    if (mobile.matches) tools.append(button(item.kind === 'element' ? 'Back to the element' : 'Back to the map', script.back, 'reset', 'cluster'))
    return
  }
  function update(key, value) {
    options[key] = value
    hidePopup()
    controls()
    if (!item.method) saveSoon()
    render()
  }
  function menu(title, label, glyph, build, id) {
    const toggle = button('', () => showPopup(toggle, build, 'menu'), glyph, 'cluster')
    toggle.append(make('span', '', label))
    toggle.setAttribute('aria-label', title)
    toggle.setAttribute('aria-expanded', false)
    toggle.append(icon('down'))
    toggle.id = id
    tools.append(toggle)
  }
  if (item.method) {
    const backgrounds = { original:'Original', paper:'Paper', slate:'Slate', white:'White', transparent:'Transparent' }
    if (item.fragment) menu('Background', backgrounds[options.background], 'shapes', () => {
      for (const [key, label] of Object.entries(backgrounds)) {
        const b = button(label, () => update('background', key))
        b.setAttribute('aria-pressed', options.background === key)
        popup.append(b)
      }
    }, 'background')
    tools.append(button('API details', () => reference(item.method === 'chute' ? 'chute' : item.method + '('), 'book', 'cluster'))
    return
  }
  if (!document.body.classList.contains('paned')) {
    const add = button('', () => wide() ? findTool() : showPopup(add, addMenu, 'adding'), 'plus', 'cluster')
    add.id = 'add'
    add.append(make('span', '', 'Add'))
    add.setAttribute('aria-label', 'Add to the map')
    add.title = 'Add to the map (A)'
    add.setAttribute('aria-expanded', false)
    tools.append(add)
  }
  const rub = glyphButton('Eraser (E)', () => picker.held === 'rubber' ? picker.clear() : picker.start('rubber'), 'eraser')
  rub.id = 'rub'
  rub.setAttribute('aria-pressed', picker.held === 'rubber')
  tools.append(rub)
  if (item.dual) tools.append(choices({ paint: 'Paint', ink: 'Ink' }, options.style, value => update('style', value), { paint: 'paint', ink: 'ink' }))
  if (item.kind !== 'chart') {
    const [label, glyph] = lights[options.light]
    menu('Lighting', label, glyph, () => {
      for (const [key, [name, symbol]] of Object.entries(lights)) {
        if (key === 'original' && defaults(item).light !== 'original') continue
        const b = button(name, () => update('light', key), symbol)
        b.setAttribute('aria-pressed', key === options.light)
        if (key === options.light) b.append(icon('check'))
        popup.append(b)
      }
    }, 'light')
  }
  if (['cellar','vault'].includes(item.recipe) || item.base === 'blank-plan') {
    const text = options.open ? 'Close doors' : 'Open doors', doors = button('', () => update('open', !options.open), 'door', 'cluster')
    doors.id = 'doors'
    doors.setAttribute('aria-label', text)
    doors.append(make('span', '', text))
    tools.append(doors)
  }
  const grid = glyphButton('Grid', () => update('grid', !options.grid), 'grid')
  grid.setAttribute('aria-pressed', options.grid)
  tools.append(grid)
  if (item.recipe !== 'decks') {
    const settings = glyphButton('Map settings', () => showPopup(settings, customize), 'tune')
    settings.setAttribute('aria-expanded', false)
    tools.append(settings)
  }
  let input
  if (item.seed !== null) {
    const label = make('label', '', 'Seed'), holder = make('div', 'cluster')
    label.htmlFor = 'number'
    input = count(options.seed, [1, 99999], seed => revise({ seed }))
    input.id = 'number'
    const dice = button('', regenerate, 'dice', 'cluster')
    dice.id = 'regenerate'
    dice.title = 'Regenerate with a new seed (R)'
    dice.setAttribute('aria-label', 'Regenerate with a new seed')
    dice.append(make('span', '', 'Regenerate'))
    holder.append(input)
    seed.append(label, holder, dice)
  }
  const steps = make('div', 'cluster'), back = glyphButton('Undo', undo, 'undo', 'icon'), forward = glyphButton('Redo', redo, 'redo', 'icon')
  back.id = 'undo'
  forward.id = 'redo'
  steps.append(back, forward)
  seed.append(steps)
  refresh = () => {
    if (input) input.value = options.seed
    back.disabled = !log().past.length
    forward.disabled = !log().future.length
  }
  refresh()
}

function exportMenu() {
  const { width, height } = $('#picture')
  const label = slug($('h1').textContent)
  const name = label + (!script.own && options.seed ? '-' + options.seed : '')
  popup.append(make('h2', '', 'Export image'))
  const formats = choices({ webp:'WebP', png:'PNG' }, format, value => {
    format = value
    update()
  })
  popup.append(formats)
  const scales = {}
  for (const n of [0.5, 1, 2]) {
    if (Math.max(width, height) * n <= 4096) scales[n] = `${n}× · ${Math.round(width * n)} × ${Math.round(height * n)}`
  }
  if (!scales[factor]) factor = 1
  field('Size', select(scales, factor, n => { factor = +n }))
  const row = field('Quality', slider(quality, { min: 5, unit: '%' }, n => { quality = n }))
  const download = button('', async () => {
    download.disabled = true
    download.textContent = 'Exporting…'
    try {
      const url = await save(name, format, factor, quality / 100)
      notify('Image ready', { text: 'View image', href: url })
      hidePopup()
    } catch (error) {
      notify(error.message)
      update()
      download.disabled = false
    }
  }, null, 'primary full')
  function update() {
    row.hidden = format !== 'webp'
    download.replaceChildren(icon('download'), 'Download ' + (format === 'webp' ? 'WebP' : 'PNG'))
  }
  update()
  popup.append(download)
}
exportButton.onclick = () => showPopup(exportButton, exportMenu)

function showMethods() {
  const query = $('#find').value.toLowerCase().trim()
  const methods = $('#methods')
  methods.replaceChildren()
  methods.scrollTop = 0
  const matches = api.filter(row => (row.style + '.' + row.signature + ' ' + row.description).toLowerCase().includes(query))
  if (!matches.length) methods.append(make('p', 'empty', 'No matching functions.'))
  for (const { style, signature, source, description } of matches) {
    const article = make('article'), row = make('div', 'row'), link = make('a', '', 'Source')
    link.href = $('#repository').href + '/blob/main/src/' + source
    link.target = '_blank'
    link.rel = 'noopener'
    row.append(make('code', '', style.toLowerCase() + '.' + signature), link)
    article.append(row, make('p', '', description))
    methods.append(article)
  }
}
function reference(query = '') {
  $('#find').value = query
  showMethods()
  $('#docs').showModal()
  $('#find').focus()
}
$('#reference').onclick = () => reference()
$('#find').oninput = showMethods
$('#close').onclick = () => $('#docs').close()
$('#docs').onclick = event => {
  const r = $('#docs').getBoundingClientRect()
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) $('#docs').close()
}
$('#docs').onkeydown = event => {
  if (event.key !== 'Escape') return
  event.preventDefault()
  event.stopPropagation()
  $('#docs').close()
}

function focus() {
  const active = document.body.classList.toggle('focus')
  $('#focus').replaceChildren(icon(active ? 'shrink' : 'expand'))
  $('#focus').setAttribute('aria-pressed', active)
  $('#focus').title = active ? 'Exit focus mode (Esc)' : 'Focus mode (F)'
}
$('#focus').onclick = focus
const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
document.onkeydown = event => {
  if (document.querySelector('dialog[open]')) return
  const command = (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase(), typing = event.target.matches('input:not([type=range],[type=checkbox]),select,textarea')
  if (['z', 'y'].includes(command) && refresh && !typing) {
    event.preventDefault()
    if (command === 'z' && !event.shiftKey && picker.back()) return
    command === 'y' || event.shiftKey ? redo() : undo()
    return
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (event.key === 'Escape') {
    if (popped()) hidePopup()
    else if (typing) event.target.blur()
    else if (picker.clear()) return
    else if (document.body.classList.contains('focus')) focus()
    else shut()
    return
  }
  if (typing) return
  const pressing = event.target.matches('button,a,input')
  if (event.key === ' ' && !pressing) {
    event.preventDefault()
    return panning(true)
  }
  if (event.key === 'Enter' && !pressing && picker.finish()) return event.preventDefault()
  if (event.key === '/' && !document.body.classList.contains('focus')) {
    event.preventDefault()
    reveal()
    search.focus()
  }
  if (event.key === 'm' && !document.body.classList.contains('focus')) $('#browse').click()
  if (event.key === '0') reset()
  if (['=', '+'].includes(event.key)) $('#plus').click()
  if (event.key === '-') $('#minus').click()
  if (event.key === 'f' && !document.body.classList.contains('browsing')) focus()
  if (!refresh || document.body.classList.contains('browsing')) return
  if (['Delete', 'Backspace'].includes(event.key) && ((event.key === 'Backspace' && picker.back()) || picker.erase())) event.preventDefault()
  if (arrows[event.key] && !event.target.matches('input') && picker.nudge(...arrows[event.key].map(n => n * (event.shiftKey ? 5 : 1)))) event.preventDefault()
  if (event.key === '[') picker.turn(-15)
  if (event.key === ']') picker.turn(15)
  if (event.key === 'd') picker.duplicate()
  if (event.key === 'r' && item.seed !== null) regenerate()
  if (event.key === 'e') { hidePopup(); picker.start('rubber') }
  if (event.key === 'a' && !document.body.classList.contains('focus')) {
    event.preventDefault()
    findTool()
  }
}
document.onkeyup = event => { if (event.key === ' ') panning(false) }
window.addEventListener('blur', () => panning(false))

$('#code').disabled = true
$('#reference').disabled = true
$('.tabs button[data-kind=elements]').disabled = true
fromURL()
catalog.then(data => {
  sheet = data
  elements = data.elements.map((e, i) => ({ ...element(e), tile: i + maps.length }))
  api = data.api
  $('#reference').disabled = false
  $('.tabs button[data-kind=elements]').disabled = false
  if (!item) fromURL()
  else {
    list()
    beside()
  }
}).catch(() => {
  // A direct element link waits for the catalog. Keep maps usable if it fails.
  if (!item) {
    elements = []
    fromURL()
  }
  notify('The element catalog could not be loaded. Reload to try again.')
})

import './style.css'
import { editor, execute } from './editor.mjs'
import { maps, defaults, element } from './catalog.mjs'
import { icon } from './icons.mjs'
import { prepare, display, reset, save } from './view.mjs'

const $ = query => document.querySelector(query)
const popup = $('#popup'), search = $('#search'), exportButton = $('#export')
const worker = new Worker('./worker.js', { type: 'module' })
let sheet
const catalog = fetch('./catalog.json').then(response => response.json())
const mobile = matchMedia('(max-width:920px)')
const settings = new Map()
let item, options, kind = 'maps', elements, api, anchor, revision = 0, pending, busy = false
let format = 'webp', factor = 1, quality = 90, timer

function make(tag, cls = '', text = '') {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  return node
}
function button(text, action, glyph, cls) {
  const el = make('button', cls, text)
  if (glyph) el.prepend(icon(glyph))
  el.onclick = action
  return el
}
function glyphButton(label, action, glyph, cls = 'icon cluster') {
  const el = button('', action, glyph, cls)
  el.title = label
  el.setAttribute('aria-label', label)
  return el
}
function notify(message, image) {
  clearTimeout(timer)
  $('#toast').textContent = message
  if (image) {
    const view = make('a', '', 'View image')
    view.href = image
    view.target = '_blank'
    view.rel = 'noopener'
    $('#toast').append(view)
  }
  $('#toast').hidden = false
  timer = setTimeout(() => { $('#toast').hidden = true }, image ? 8000 : 3500)
}
for (const el of document.querySelectorAll('[data-icon]')) el.prepend(icon(el.dataset.icon))

// Keep only the newest request while a slow scene is rendering.
function render(code) {
  $('#result').hidden = true
  $('#feedback').hidden = true
  exportButton.disabled = true
  $('#progress').hidden = false
  $('#progress span').textContent = item.kind === 'element' ? 'Drawing element…' : 'Drawing map…'
  $('#error').hidden = true
  pending = { item, options: { ...options }, id: ++revision, code }
  if (!busy) draw()
}
async function draw() {
  busy = true
  const request = pending
  pending = null
  const current = () => request.id === revision
  try {
    const result = request.code !== undefined ? await execute(request.code) : await new Promise((resolve, reject) => {
      worker.onmessage = event => resolve(event.data)
      worker.onerror = event => reject(new Error(event.message))
      worker.postMessage(request)
    })
    if (!current()) return
    if (result.error) throw new Error(result.error)
    if (request.code !== undefined) {
      $('#meta').textContent = 'Custom drawing'
      if (result.text !== undefined) {
        $('#picture').hidden = true
        $('#result').textContent = result.text
        $('#result').hidden = false
        $('#meta').textContent = 'Return value'
        return
      }
    }
    const source = await prepare(result, request.code === undefined ? options.background : undefined)
    if (!current()) return
    await display(source, current)
    if (!current()) return
    $('#meta').textContent = result.cols
      ? `${result.cols} × ${result.rows} cells` + (result.wallCount ? ` · ${result.wallCount} walls` : '')
      : request.code !== undefined ? source.width + ' × ' + source.height + ' px' : item.style + '.' + item.method + '()'
    exportButton.disabled = false
  } catch (error) {
    if (!current()) return
    $('#picture').hidden = true
    if (request.code !== undefined) {
      $('#feedback').textContent = error.message
      $('#feedback').hidden = false
      if (mobile.matches) browse(true)
      return
    }
    $('#error span').textContent = error.message
    $('#error').hidden = false
  } finally {
    if (pending) draw()
    else {
      busy = false
      $('#progress').hidden = true
    }
  }
}
$('#retry').onclick = () => render()
let coding = false
function codeMode(active) {
  coding = active
  hidePopup()
  document.body.classList.toggle('coding', active)
  $('#code').setAttribute('aria-pressed', active)
  $('#browse').setAttribute('aria-controls', active ? 'editor' : 'sidebar')
  browse(active && mobile.matches)
  if (active) {
    $('#tools').replaceChildren()
    $('#seed').replaceChildren()
    $('#source').focus()
  } else {
    choose(item, false)
  }
}
$('#code').onclick = () => codeMode(!coding)
editor(code => {
  browse(false)
  reset()
  $('h1').textContent = $('#recipe').value
  render(code)
})

function browse(open) {
  document.body.classList.toggle('browsing', open)
  $('#browse').setAttribute('aria-expanded', open)
  $('#shade').hidden = !open
  $('main').inert = open
}
$('#browse').onclick = () => browse(!document.body.classList.contains('browsing'))
$('#shade').onclick = () => browse(false)
mobile.onchange = () => browse(false)

function thumbnail(entry) {
  if (!sheet) return make('div', 'thumb')
  const box = make('div', 'thumb')
  const { columns, rows } = sheet
  const index = entry.method ? entry.tile : maps.indexOf(entry)
  box.style.backgroundImage = 'url(./thumbs.jpg)'
  box.style.backgroundSize = columns * 100 + '% ' + rows * 100 + '%'
  box.style.backgroundPosition = index % columns * 100 / (columns - 1) + '% ' + Math.floor(index / columns) * 100 / (rows - 1) + '%'
  return box
}
function list() {
  const entries = $('#entries')
  const query = search.value.toLowerCase().trim()
  const source = kind === 'maps' ? maps : elements
  if (!source) return
  const groups = new Map()
  for (const entry of source) {
    const text = [entry.name, entry.group, entry.keywords, entry.style].join(' ').toLowerCase()
    if (!query.split(/\s+/).every(word => text.includes(word))) continue
    if (!groups.has(entry.group)) groups.set(entry.group, [])
    groups.get(entry.group).push(entry)
  }
  entries.replaceChildren()
  entries.scrollTop = 0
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
        link.append(thumbnail(entry), title)
        link.dataset.id = entry.id
        link.setAttribute('aria-current', entry === item)
        rows.append(link)
      }
    }
    entries.append(toggle, rows)
    expand(kind === 'maps' || !!query || members.includes(item) || (item?.kind !== 'element' && group === groups.keys().next().value))
  }
}
function collection(next) {
  kind = next
  for (const tab of document.querySelectorAll('.tabs button')) tab.setAttribute('aria-pressed', tab.dataset.kind === kind)
  search.value = ''
  search.placeholder = 'Search ' + kind
  search.setAttribute('aria-label', search.placeholder)
  list()
}
for (const tab of document.querySelectorAll('.tabs button')) tab.onclick = () => collection(tab.dataset.kind)
search.oninput = list
search.onkeydown = event => { if (event.key === 'Enter') $('.entry')?.click() }

function choose(next, navigate = true) {
  hidePopup()
  browse(false)
  item = next
  if (!settings.has(item.id)) settings.set(item.id, defaults(item))
  options = settings.get(item.id)
  const tab = item.method ? 'elements' : 'maps'
  if (tab !== kind) collection(tab)
  for (const el of document.querySelectorAll('.entry')) el.setAttribute('aria-current', el.dataset.id === item.id)
  $('h1').textContent = item.name
  document.title = item.name + ' · Atlas Playground'
  $('#meta').textContent = item.method ? item.style + '.' + item.method + '()' : item.group
  $('#picture').hidden = true
  if (navigate && location.hash !== '#' + item.id) history.pushState(null, '', '#' + item.id)
  controls()
  reset()
  render()
}
function fromURL() {
  if (coding) codeMode(false)
  const id = location.hash.slice(1)
  const next = maps.find(m => m.id === id) || elements?.find(el => el.id === id)
  if (!next && id && !elements) return
  choose(next ?? maps[0], false)
  collection(kind)
  $('.entry[aria-current=true]')?.scrollIntoView({ block: 'nearest' })
}
window.onpopstate = fromURL

// Popovers are kept out of the canvas and re-used for contextual controls.
function hidePopup() {
  anchor?.setAttribute('aria-expanded', false)
  popup.hidden = true
  popup.replaceChildren()
  anchor = null
}
function showPopup(trigger, content, menu = false) {
  const toggle = anchor === trigger
  hidePopup()
  if (toggle) return
  anchor = trigger
  anchor.setAttribute('aria-expanded', true)
  popup.className = menu ? 'menu' : ''
  popup.hidden = false
  content()
  const rect = trigger.getBoundingClientRect()
  popup.style.left = Math.max(12, Math.min(innerWidth - popup.offsetWidth - 12, rect.right - popup.offsetWidth)) + 'px'
  popup.style.top = Math.min(rect.bottom + 8, innerHeight - popup.offsetHeight - 12) + 'px'
}
document.addEventListener('pointerdown', e => {
  if (anchor && !anchor.contains(e.target) && !popup.contains(e.target)) hidePopup()
})
window.addEventListener('resize', hidePopup)

function field(name, control) {
  const line = make('label', 'row', name)
  line.append(control)
  popup.append(line)
  return line
}
function select(values, value, change) {
  const input = make('select')
  for (const [id, label] of Object.entries(values)) input.add(new Option(label, id))
  input.value = value
  input.onchange = () => change(input.value)
  return input
}
function choices(labels, selected, change) {
  const bar = make('div', 'cluster choices')
  for (const [value, text] of Object.entries(labels)) {
    const b = button(text, () => {
      for (const el of bar.children) el.setAttribute('aria-pressed', el === b)
      change(value)
    }, ['paint','ink'].includes(value) ? value : undefined)
    b.setAttribute('aria-pressed', selected === value)
    bar.append(b)
  }
  return bar
}
function slider(value, min, step, change) {
  const bar = make('div', 'row'), input = make('input'), number = make('output', '', value + '%')
  Object.assign(input, { type: 'range', min, max: 100, step, value })
  input.oninput = () => { number.textContent = input.value + '%' }
  input.onchange = () => change(input.valueAsNumber)
  bar.append(input, number)
  return bar
}

function customize() {
  popup.append(make('h2', '', 'Map settings'))
  function setting(key, title, values) {
    const change = value => { options[key] = value; render() }
    if (values) return field(title, select(values, options[key], change))
    const input = make('input')
    input.type = 'checkbox'
    input.checked = options[key]
    input.onchange = () => change(input.checked)
    return field(title, input)
  }
  if (item.recipe === 'camp') setting('camp', 'Camp', { bandits:'Bandits', soldiers:'Soldiers', travellers:'Travellers' })
  if (item.id === 'scene-market') setting('wealth', 'Wealth', { poor:'Poor', modest:'Modest', rich:'Rich' })
  if (['scene-market','scene-camp'].includes(item.id)) {
    field('Density', slider(options.density, 10, 5, value => { options.density = value; render() }))
  }
  if (options.style === 'paint') {
    if (item.kind !== 'wild' || item.recipe === 'gorge') setting('title', 'Title banner')
    setting('vignette', 'Vignette')
  } else if (item.dual) {
    setting('title', 'Title')
  } else if (['vault','cellar'].includes(item.recipe)) {
    setting('numbers', 'Room numbers')
    setting('border', 'Border')
    setting('walls', 'Wall geometry')
    if (item.recipe === 'cellar') setting('title', 'Title and key')
  } else if (['atlas','town'].includes(options.style)) {
    if (item.kind === 'town') setting('ground', 'Ground', { original:'Original', meadow:'Meadow', heath:'Heath', earth:'Earth', snow:'Snow', parchment:'Parchment' })
    setting('frame', 'Frame', { original:'Original', none:'None', plain:'Plain', ruled:'Ruled', scaled:'Scaled' })
    setting('aged', 'Aged paper')
  }
  popup.append(button('Reset settings', () => {
    settings.delete(item.id)
    choose(item)
  }, 'reset', 'full reset'))
}

const lights = { original:['Original','moon'], day:['Daylight','sun'], dusk:['Dusk','dusk'], night:['Night','moon'], indoors:['Indoors','sun'], dark:['Darkness','moon'] }
function controls() {
  const tools = $('#tools'), seed = $('#seed')
  tools.replaceChildren()
  seed.replaceChildren()
  function update(key, value) {
    options[key] = value
    hidePopup()
    controls()
    render()
  }
  function menu(title, label, glyph, build, id) {
    const toggle = button(label, () => showPopup(toggle, build, true), glyph, 'cluster')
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
  if (item.dual) tools.append(choices({ paint: 'Paint', ink: 'Ink' }, options.style, value => update('style', value)))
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
  if (['cellar','vault'].includes(item.recipe)) {
    tools.append(button(options.open ? 'Close doors' : 'Open doors', () => update('open', !options.open), 'door', 'cluster'))
  }
  const grid = glyphButton('Grid', () => update('grid', !options.grid), 'grid')
  grid.setAttribute('aria-pressed', options.grid)
  tools.append(grid)
  if (item.recipe !== 'decks') {
    const settings = glyphButton('Map settings', () => showPopup(settings, customize), 'tune')
    settings.setAttribute('aria-expanded', false)
    tools.append(settings)
  }
  if (item.seed !== null) {
    const label = make('label', '', 'Seed'), holder = make('div', 'cluster'), input = make('input')
    label.htmlFor = 'number'
    Object.assign(input, { type: 'number', id: 'number', min: 1, max: 99999, step: 1, value: options.seed, inputMode: 'numeric' })
    input.onchange = () => {
      input.value = Math.min(99999, Math.max(1, Math.round(input.valueAsNumber || item.seed)))
      options.seed = input.valueAsNumber
      render()
    }
    input.onkeydown = e => { if (e.key === 'Enter') input.blur() }
    const dice = glyphButton('Randomize seed', () => update('seed', Math.floor(Math.random() * 99999) + 1), 'dice', 'icon')
    holder.append(input, dice)
    seed.append(label, holder)
  }
}

function exportMenu() {
  const { width, height } = $('#picture')
  const label = $('h1').textContent.toLowerCase().replaceAll(' ', '-').replace(/[^a-z0-9-]/g, '')
  const name = label + (!coding && options.seed ? '-' + options.seed : '')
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
  const row = field('Quality', slider(quality, 5, 1, n => { quality = n }))
  const download = button('', async () => {
    download.disabled = true
    download.textContent = 'Exporting…'
    try {
      const url = await save(name, format, factor, quality / 100)
      notify('Image ready', url)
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
    link.href = 'https://github.com/battlecorp/battlemat-atlas/blob/main/src/' + source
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
document.onkeydown = event => {
  if (event.ctrlKey || event.metaKey || event.altKey || $('#docs').open) return
  const typing = event.target.matches('input,select,textarea')
  if (event.key === 'Escape') {
    if (anchor) hidePopup()
    else if (typing) event.target.blur()
    else if (document.body.classList.contains('focus')) focus()
    else browse(false)
    return
  }
  if (typing) return
  if (event.key === '/' && !coding && !document.body.classList.contains('focus')) {
    event.preventDefault()
    if (mobile.matches) browse(true)
    search.focus()
  }
  if (event.key === 'f' && !document.body.classList.contains('browsing')) focus()
  if (event.key === '0') reset()
  if (['=', '+'].includes(event.key)) $('#plus').click()
  if (event.key === '-') $('#minus').click()
}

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
  else list()
}).catch(() => notify('The element catalog could not be loaded.'))

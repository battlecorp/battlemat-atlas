// The code of what is on the screen. It follows the map for as long as it is left as it was,
// and a version of one's own is run in a sandbox.
import { lines } from './tokens.mjs'
import { $, make } from './ui.mjs'

// This function is the entire script of an opaque-origin sandbox. It creates
// one worker with no network access. No part of the draft is parsed as HTML.
function start() {
  window.onmessage = ({ data, ports, source }) => {
    if (source !== parent) return
    const worker = new Worker(URL.createObjectURL(new Blob([data.script], { type: 'text/javascript' })))
    worker.onmessage = event => ports[0].postMessage(event.data)
    worker.onerror = event => ports[0].postMessage({ error: event.message || 'Invalid JavaScript' })
    worker.postMessage(data.fonts)
  }
}

let assets
async function asset(path) {
  const response = await fetch(path)
  if (!response.ok) throw new Error('Could not load the drawing library. Run again to retry.')
  return response
}
export async function execute(code) {
  assets ??= Promise.all([asset('./library.js').then(r => r.text()), asset('./fonts.json').then(r => r.json())])
    .catch(error => {
      assets = undefined
      throw error
    })
  const [library, fonts] = await assets
  const script = library + '\nself.sketch = async () => {\n' + code + '\n}'
  const frame = document.createElement('iframe')
  frame.hidden = true
  frame.setAttribute('sandbox', 'allow-scripts')
  frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; worker-src blob:">
  <script>(${start.toString()})()</script>`
  const { port1, port2 } = new MessageChannel()
  let timeout
  try {
    return await new Promise((resolve, reject) => {
      timeout = setTimeout(() => reject(new Error('Stopped after 10 seconds.')), 10000)
      port1.onmessage = ({ data }) => {
        if (typeof data?.error === 'string') reject(new Error(data.error))
        else if (typeof data?.text === 'string') resolve({ text: data.text })
        else if (typeof data?.svg === 'string') resolve({ svg: data.svg, loose: data.loose === true })
        else reject(new Error('Return an Atlas drawing or data.'))
      }
      frame.onload = () => frame.contentWindow.postMessage({ script, fonts }, '*', [port2])
      document.body.append(frame)
    })
  } finally {
    clearTimeout(timeout)
    port1.close()
    frame.remove()
  }
}

// The text that is typed has no colour. What is seen of it is a copy that lies behind it,
// in which only the lines that changed are written anew. A very long one is left plain.
const longest = 150000
function copy(source) {
  const mirror = $('#mirror')
  let rows = [], top, rest = 0
  // The line at the top stays there when the pane is made wider or narrower.
  function hold() {
    let low = 0, high = rows.length - 1
    while (low < high) {
      const middle = (low + high + 1) >> 1
      if (rows[middle].node.offsetTop <= source.scrollTop) low = middle
      else high = middle - 1
    }
    top = rows[low]?.node
    rest = top ? source.scrollTop - top.offsetTop : 0
  }
  function follow() {
    mirror.scrollTop = source.scrollTop
    hold()
  }
  let width
  new ResizeObserver(() => {
    if (source.clientWidth === width || !source.clientWidth) return
    width = source.clientWidth
    if (top?.isConnected && source.scrollTop) source.scrollTop = top.offsetTop + rest
    mirror.scrollTop = source.scrollTop
  }).observe(source)
  source.onscroll = follow
  // before is what the text was, if the lines that were not in it are to light up for a moment.
  return function draw(before) {
    const text = source.value, plain = text.length > longest, old = before !== undefined && new Set(before.split('\n')), fresh = []
    source.classList.toggle('plain', plain)
    const now = plain ? [] : lines(text).map(parts => ({ parts, key: parts.join('\n') }))
    let start = 0, end = 0
    while (start < Math.min(rows.length, now.length) && rows[start].key === now[start].key) start++
    while (end < Math.min(rows.length, now.length) - start && rows.at(-1 - end).key === now.at(-1 - end).key) end++
    const gone = rows.slice(start, rows.length - end), put = now.slice(start, now.length - end)
    for (const row of put) {
      const line = row.parts.map(([, part]) => part).join(''), lit = old && line.trim() && !old.has(line)
      row.node = make(lit ? 'mark' : 'span')
      row.node.append(...row.parts.map(([kind, part]) => kind ? make('i', kind, part) : part), '\n')
      if (lit) fresh.push(row.node)
    }
    const after = rows[rows.length - end]?.node ?? null, fragment = document.createDocumentFragment()
    fragment.append(...put.map(({ node }) => node))
    for (const { node } of gone) node.remove()
    mirror.insertBefore(fragment, after)
    rows = [...rows.slice(0, start), ...put, ...rows.slice(rows.length - end)]
    const { scrollTop, clientHeight } = source, last = fresh.at(-1)
    if (last && !fresh.some(one => one.offsetTop >= scrollTop && one.offsetTop + 20 < scrollTop + clientHeight)) source.scrollTop = last.offsetTop - clientHeight / 2
    follow()
  }
}

// run draws some code, and changed is told when the code becomes one's own or goes back to
// what the map has.
export function editor({ run, changed }) {
  const source = $('#source'), swap = $('#swap'), drafts = new Map(), draw = copy(source)
  let id, code = '', own = false, what = 'map'
  function state() {
    $('#script h2').textContent = own ? 'Your version' : 'Code'
    $('#script p').textContent = own ? `Run it to draw it. The ${what} stays as it is.` : what === 'map' ? 'Follows every change on the map' : 'The call that drew this'
    swap.hidden = !own && !drafts.has(id)
    swap.textContent = own ? 'Back to the ' + what : 'Your version'
    $('#run').disabled = !own
  }
  function become(mine, text) {
    own = mine
    if (source.value !== text) source.value = text
    draw()
    state()
    changed(own)
  }
  const back = () => become(false, code)
  source.oninput = () => {
    const mine = source.value !== code
    if (mine) drafts.set(id, source.value)
    else drafts.delete(id)
    if (mine !== own) become(mine, source.value)
    else draw()
  }
  swap.onclick = () => {
    if (own) return back()
    become(true, drafts.get(id))
    run(source.value)
  }
  const start = () => { if (own) run(source.value) }
  source.onkeydown = e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      start()
    }
    if (e.key === 'Tab' && !e.shiftKey && !source.readOnly) {
      e.preventDefault()
      source.setRangeText('  ', source.selectionStart, source.selectionEnd, 'end')
      source.oninput()
    }
  }
  $('#run').onclick = start
  state()
  return {
    get own() { return own },
    back,
    // The code of a map, or of an element, as it is now.
    show(map, text, kind = 'map') {
      if (own || (map === id && text === code)) return
      const before = map === id ? code : undefined, { scrollTop } = source
      id = map
      what = kind
      code = source.value = text
      source.readOnly = false
      source.scrollTop = before === undefined ? 0 : scrollTop
      draw(before)
      state()
    },
    // On to another map, or away. What was written for this one is kept until then.
    leave() {
      own = false
      source.readOnly = true
      source.value = code = ''
      id = undefined
      draw()
      state()
    },
  }
}

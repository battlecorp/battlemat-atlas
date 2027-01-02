// The code of what is on the screen. It follows the map for as long as it is left as it was,
// and a version of one's own is run in a sandbox.
import { $ } from './ui.mjs'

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
export async function execute(code) {
  assets ??= Promise.all([fetch('./library.js').then(r => r.text()), fetch('./fonts.json').then(r => r.json())])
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

// run draws some code, and changed is told when the code becomes one's own or goes back to
// what the map has.
export function editor({ run, changed }) {
  const source = $('#source'), mirror = $('#mirror'), swap = $('#swap'), drafts = new Map()
  let id, code = '', own = false, what = 'map'
  function state() {
    $('#script h2').textContent = own ? 'Your version' : 'Code'
    $('#script p').textContent = own ? `Run it to draw it. The ${what} stays as it is.` : what === 'map' ? 'Follows every change on the map' : 'The call that drew this'
    swap.hidden = !own && !drafts.has(id)
    swap.textContent = own ? 'Back to the ' + what : 'Your version'
    $('#run').disabled = !own
  }
  // Lines that were not there before light up for a moment, behind the text.
  function light(before) {
    const old = new Set(before.split('\n')), marks = []
    mirror.replaceChildren(...code.split('\n').flatMap((line, i) => {
      const fresh = line.trim() && !old.has(line), one = document.createElement(fresh ? 'mark' : 'span')
      one.textContent = line
      if (fresh) marks.push(one)
      return i ? ['\n', one] : [one]
    }))
    const last = marks.at(-1), { scrollTop, clientHeight } = source
    if (last && !marks.some(one => one.offsetTop >= scrollTop && one.offsetTop + 20 < scrollTop + clientHeight)) source.scrollTop = last.offsetTop - clientHeight / 2
    mirror.scrollTop = source.scrollTop
  }
  function become(mine, text) {
    own = mine
    mirror.replaceChildren()
    if (source.value !== text) source.value = text
    state()
    changed(own)
  }
  const back = () => become(false, code)
  source.onscroll = () => { mirror.scrollTop = source.scrollTop }
  source.oninput = () => {
    const mine = source.value !== code
    if (mine) drafts.set(id, source.value)
    else drafts.delete(id)
    if (mine !== own) become(mine, source.value)
    else mirror.replaceChildren()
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
      if (before === undefined) mirror.replaceChildren()
      else light(before)
      state()
    },
    // On to another map, or away. What was written for this one is kept until then.
    leave() {
      own = false
      source.readOnly = true
      source.value = code = ''
      id = undefined
      mirror.replaceChildren()
      state()
    },
  }
}

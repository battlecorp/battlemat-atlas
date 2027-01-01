const examples = {
  'Forest clearing': `// Available: paint, ink, atlas, town,
// core and rng. Return SVG or data.
const r = rng(18)
const trees = [
  [2, 2], [5, 1], [9, 2],
  [1, 5], [4, 7], [10, 6],
]

return paint.fieldMap({
  cols: 12, rows: 8,
  ground: 'grass',
  body: trees.map(([x, y]) =>
    paint.tree(x, y, 1.5, r)
  ).join('') +
    paint.boulder(6, 4, 1, r),
})`,
  'Dungeon': `const draft = ink.floorPlan(14, 10)
draft.room('hall', 1, 'Hall', 'A',
  [[2, 2, 5, 6]])
draft.room('den', 2, 'Den', 'A',
  [[7, 2, 5, 6]])
draft.door('v', 7, 4, 2)
const plan = draft.finish()
const shapes = ink.outlines(plan)

return ink.sheet({
  plan, shapes, grid: true,
  furniture: () => ({
    over: ink.table(4, 4, 2, 1)
  }),
})`,
  'Coastal atlas': `const land = atlas.coast([
  [-2, -2], [17, -2], [14, 6],
  [10, 10], [-2, 12]
])
return atlas.chart({
  cols: 22, rows: 14,
  parts: [
    atlas.sea([land]),
    atlas.range([[3, 3], [9, 6]]),
    atlas.label('The Grey Sea',
      [16, 10], { kind: 'sea' }),
    atlas.ship(17, 7),
    atlas.rose(4, 9),
  ],
})`,
  'Town district': `const boundary = [
  [2, 2], [20, 2], [20, 13], [2, 13]
]
const homes = town.district(boundary, {
  seed: 42, density: 0.8,
  streets: 'medieval',
})
return town.townMap({
  cols: 22, rows: 15,
  parts: [homes],
})`,
  'Core geometry': `// Inspect the resolved layout as data.
const area = core.blob(
  9, 6, 7, 5, { seed: 3 }
)
const camp = core.campOf(area, {
  style: 'bandits',
  seed: 6,
})

return {
  hearth: camp.hearth,
  tents: camp.things
    .filter(t => t.kind === 'tent')
    .map(({ x, y }) => [x, y]),
}`,
}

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
        else if (typeof data?.svg === 'string') resolve({ svg: data.svg })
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

export function editor(run) {
  const recipe = document.querySelector('#recipe'), source = document.querySelector('#source')
  const drafts = { ...examples }
  for (const name in drafts) recipe.add(new Option(name))
  source.value = drafts[recipe.value]
  source.oninput = () => { drafts[recipe.value] = source.value }
  recipe.onchange = () => { source.value = drafts[recipe.value] }
  document.querySelector('#restore').onclick = () => {
    source.value = drafts[recipe.value] = examples[recipe.value]
  }
  source.onkeydown = e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      run(source.value)
    }
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      source.setRangeText('  ', source.selectionStart, source.selectionEnd, 'end')
      source.oninput()
    }
  }
  document.querySelector('#run').onclick = () => run(source.value)
}

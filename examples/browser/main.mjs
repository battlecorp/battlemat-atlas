import { renderWebP } from '@battlecorp/battlemat-atlas/browser'

const worker = new Worker('./worker.js', { type: 'module' })
const select = document.querySelector('select'), button = document.querySelector('button')
const image = document.querySelector('img'), download = document.querySelector('a'), status = document.querySelector('output')
const options = { maxWidth: 900, maxHeight: 600, quality: 0.86 }
// This demo has only four states. Keep the finished files and plain geometry,
// so switching back doesn't ask the browser to decode a large SVG again.
const drawings = new Map()
window.addEventListener('pagehide', event => {
  if (!event.persisted) for (const { url } of drawings.values()) URL.revokeObjectURL(url)
})
let changed = false

async function draw() {
  const data = await new Promise((resolve, reject) => {
    worker.onmessage = event => resolve(event.data)
    worker.onerror = event => reject(new Error(event.message))
    worker.postMessage({ map: select.value, changed, options })
  })
  if (data.error) throw new Error(data.error)
  const { webp, svg, width, height, geometry } = data
  const file = webp ?? await renderWebP(svg, width, height, options)
  return { url: URL.createObjectURL(file), geometry }
}

async function request() {
  select.disabled = button.disabled = true
  status.textContent = 'Drawing…'
  try {
    const key = select.value + changed
    if (!drawings.has(key)) drawings.set(key, await draw())
    const { url, geometry } = drawings.get(key)
    download.href = image.src = url
    download.hidden = false
    const dungeon = select.value === 'dungeon'
    image.alt = dungeon ? 'A hall and a round vault' : 'A bandit camp in the woods'
    button.textContent = dungeon ? (changed ? 'Close the door' : 'Open the door') : (changed ? 'Back to daylight' : 'Make it dusk')
    status.textContent = dungeon ? `${geometry.walls.length} walls · ${geometry.doorId} ${changed ? 'open' : 'closed'}` :
      `Campfire at ${geometry.hearth.map(n => n.toFixed(1)).join(', ')} · ${changed ? 'dusk' : 'daylight'}`
  } catch (error) {
    status.textContent = error.message
    download.hidden = true
  } finally {
    select.disabled = button.disabled = false
  }
}
select.onchange = () => { changed = false; request() }
button.onclick = () => { changed = !changed; request() }
request()

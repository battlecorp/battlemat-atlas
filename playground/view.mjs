const stage = document.querySelector('#stage')
const canvas = document.querySelector('#picture')
const overlay = document.querySelector('#overlay')
const percent = document.querySelector('#percent')
let x = 0, y = 0, scale = 1, tool = {}
let picture

const urlFor = svg => URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))

// The drawing APIs position props around arbitrary origins. Measure just the
// trusted sample in a separate document, with scripts disabled. No SVG from
// the URL, a text field or another origin is accepted.
async function measure(svg) {
  const frame = document.createElement('iframe')
  frame.setAttribute('sandbox', 'allow-same-origin')
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;visibility:hidden'
  frame.tabIndex = -1
  const url = urlFor(svg)
  try {
    await new Promise((resolve, reject) => {
      frame.onload = resolve
      frame.onerror = reject
      frame.src = url
      document.body.append(frame)
    })
    const doc = frame.contentDocument
    await doc.fonts.ready
    const { x, y, width, height } = doc.getElementById('specimen').getBBox()
    const pad = Math.max(6, Math.max(width, height) * 0.16)
    return [x - pad, y - pad, width + 2 * pad, height + 2 * pad]
  } finally {
    frame.remove()
    URL.revokeObjectURL(url)
  }
}

// What someone's own code draws is only ever used as an image, and the edges of a piece of
// it are found among its pixels: roughly at first, and then from nearby.
async function edges(svg) {
  const size = 600, body = svg.slice(svg.indexOf('>') + 1)
  let [x, y, span] = [-4000, -4000, 8000]
  for (let i = 0; i < 2; i++) {
    const { data } = (await raster({ viewBox: `${x} ${y} ${span} ${span}`, body }, size, size)).getContext('2d').getImageData(0, 0, size, size), k = span / size
    let [l, t, r, b] = [size, size, 0, 0]
    for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) if (data[(v * size + u) * 4 + 3]) { l = Math.min(l, u); t = Math.min(t, v); r = Math.max(r, u + 1); b = Math.max(b, v + 1) }
    if (l >= r) throw new Error('This drawing has no visible area.')
    const [w, h] = [(r - l) * k, (b - t) * k], pad = i ? Math.max(6, Math.max(w, h) * 0.16) : k * 2
    x += l * k - pad
    y += t * k - pad
    if (i) return [x, y, w + pad * 2, h + pad * 2]
    span = Math.max(w, h) + pad * 2
  }
}

export async function prepare({ svg, measure: fragment, loose, crop, paper }, background) {
  const box = crop ?? (loose ? await edges(svg) : fragment ? await measure(svg) : svg.match(/viewBox="([^"]+)"/)?.[1].split(/\s+/).map(Number))
  if (!box || box.length !== 4 || !box.every(Number.isFinite)) throw new Error('Return a complete Atlas SVG with a viewBox.')
  const [x, y, w, h] = box
  const scale = fragment || loose || crop ? 1024 / Math.max(w, h) : Math.min(1, 4096 / Math.max(w, h))
  const width = Math.round(w * scale), height = Math.round(h * scale)
  if (width < 1 || height < 1) throw new Error('This drawing has no visible area.')
  const fill = { original: paper, paper: '#f1e4c9', slate: '#353941', white: '#fff' }[background]
  const base = fill ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>` : ''
  const body = base + svg.slice(svg.indexOf('>') + 1)
  return { width, height, viewBox: box.join(' '), body, transparent: background === 'transparent' }
}

async function raster(source, width, height) {
  const img = new Image()
  const url = urlFor(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${source.viewBox}">${source.body}`)
  try {
    img.src = url
    await img.decode()
    const target = document.createElement('canvas')
    target.width = width
    target.height = height
    target.getContext('2d').drawImage(img, 0, 0, width, height)
    return target
  } finally {
    img.removeAttribute('src')
    URL.revokeObjectURL(url)
  }
}

export async function display(source, current) {
  const bitmap = await raster(source, source.width, source.height)
  if (current()) {
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    canvas.getContext('2d').drawImage(bitmap, 0, 0)
    canvas.classList.toggle('checker', source.transparent)
    picture = source
    canvas.hidden = false
    position()
  }
  bitmap.width = bitmap.height = 0
}

function download(blob, name) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  // Give the browser time to start reading the file.
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  return link.href
}
export const saveText = (name, text) => download(new Blob([text], { type: 'application/json' }), name)
export async function save(name, format, factor, quality) {
  const width = Math.round(picture.width * factor), height = Math.round(picture.height * factor)
  const target = factor === 1 ? canvas : await raster(picture, width, height)
  try {
    const type = 'image/' + format
    const blob = await new Promise(resolve => target.toBlob(resolve, type, quality))
    if (!blob?.size || blob.type !== type) throw new Error('This browser cannot encode ' + format.toUpperCase() + '.')
    return download(blob, name + '.' + format)
  } finally {
    if (target !== canvas) target.width = target.height = 0
  }
}

// The bar for what is picked up has a strip of its own above the map.
const head = 42
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
function position() {
  const { clientWidth: w, clientHeight: h } = stage
  const pad = w < 600 ? 24 : Math.min(72, w * 0.065)
  const fit = Math.min((w - pad) / canvas.width, (h - 16 - head) / canvas.height)
  const width = Math.max(1, canvas.width * fit * scale)
  const height = Math.max(1, canvas.height * fit * scale)
  const dx = Math.max(0, (width - w + pad) / 2), dy = Math.max(0, (height - h + 16 + head) / 2)
  x = clamp(x, -dx, dx)
  y = clamp(y, -dy, dy)
  for (const { style } of [canvas, overlay]) {
    style.width = width + 'px'
    style.height = height + 'px'
    style.transform = `translate(-50%, -50%) translate(${x}px, ${y + head / 2 - 4}px)`
  }
  percent.textContent = Math.round(scale * 100) + '%'
  tool.resized?.()
}
export function reset() {
  x = y = 0
  scale = 1
  position()
}
function zoom(factor, cx = 0, cy = 0) {
  cy -= head / 2 - 4
  const next = clamp(scale * factor, 0.5, 6)
  x = cx + (x - cx) * next / scale
  y = cy + (y - cy) * next / scale
  scale = next
  position()
}
document.querySelector('#fit').onclick = percent.onclick = reset
document.querySelector('#minus').onclick = () => zoom(0.8)
document.querySelector('#plus').onclick = () => zoom(1.25)
new ResizeObserver(position).observe(stage)
stage.addEventListener('wheel', e => {
  e.preventDefault()
  const r = stage.getBoundingClientRect()
  zoom(Math.exp(clamp(-e.deltaY * 0.002, -0.3, 0.3)), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
}, { passive: false })
stage.ondblclick = e => { if (!e.target.closest('#pick') && !tool.busy && !tool.twice?.(place(e))) scale > 1 ? reset() : zoom(2) }

// What the pointer does on the map besides panning: { grab, drag, drop, cancel, tap, twice,
// hover, resized }. Places are parts of the map's width and height, from 0 to 1. A grab
// that gives true holds on to an object, and the map stays where it is. The middle button
// and the space bar always pan.
let held = false, press, spaced = false
export const useTool = next => { tool = next }
export const panning = on => { spaced = on; stage.classList.toggle('panning', on) }
// A small picture of the map, for a list.
export function miniature(width, height) {
  const small = document.createElement('canvas'), k = Math.max(width / canvas.width, height / canvas.height)
  Object.assign(small, { width, height })
  small.getContext('2d').drawImage(canvas, (width - canvas.width * k) / 2, (height - canvas.height * k) / 2, canvas.width * k, canvas.height * k)
  return small.toDataURL('image/jpeg', 0.75)
}
function place(e) {
  const r = canvas.getBoundingClientRect()
  return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
}

// The same for a pointer that comes from elsewhere, or nothing while it is not over the map's
// own part of the page.
export function over(e) {
  const r = stage.getBoundingClientRect()
  if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) return place(e)
}

const points = new Map()
function gesture() {
  const [a, b = a] = points.values()
  return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }
}
stage.onpointerdown = e => {
  if (e.button > 1 || e.target.closest('button,#pick')) return
  if (e.button) e.preventDefault()
  stage.setPointerCapture(e.pointerId)
  points.set(e.pointerId, e)
  if (points.size > 1) {
    // A second finger turns a drag into a pinch.
    if (held) tool.cancel()
    held = false
    press = undefined
  } else {
    const pan = spaced || e.button === 1
    press = pan ? undefined : e
    held = !pan && !!tool.grab?.(place(e), e.pointerType !== 'mouse')
  }
  stage.classList.toggle('dragging', !held)
}
stage.onpointermove = e => {
  if (!points.has(e.pointerId)) {
    if (e.pointerType === 'mouse') tool.hover?.(place(e))
    return
  }
  if (press && Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) > 5) press = undefined
  const before = gesture()
  points.set(e.pointerId, e)
  if (held) return tool.drag(place(e), e)
  const after = gesture()
  x += after.x - before.x
  y += after.y - before.y
  if (before.distance) {
    const r = stage.getBoundingClientRect()
    zoom(after.distance / before.distance, after.x - r.left - r.width / 2, after.y - r.top - r.height / 2)
  } else position()
}
stage.onpointerup = e => {
  // A press that never moved is a tap, even where something was held.
  if (held && press) tool.cancel()
  else if (held) tool.drop()
  if (press) tool.tap?.(place(e), e.pointerType !== 'mouse')
  held = false
  press = undefined
}
stage.onpointerleave = () => { if (!points.size) tool.hover?.() }
stage.onlostpointercapture = e => {
  if (held) tool.cancel()
  held = false
  press = undefined
  points.delete(e.pointerId)
  if (!points.size) stage.classList.remove('dragging')
}

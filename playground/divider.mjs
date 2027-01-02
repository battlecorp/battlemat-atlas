// The line between the code and the map, which can be moved. How far is up to the style
// sheet, since it comes of the size of the window: here any width is asked for, and the one
// that came of it is kept.
import { recall, remember } from './store.mjs'
import { $ } from './ui.mjs'

const divider = $('#divider'), pane = $('#editor')
const set = width => width ? document.body.style.setProperty('--code', width + 'px') : document.body.style.removeProperty('--code')
const save = () => remember('code', pane.offsetWidth)
function restore() {
  set()
  remember('code', '')
}
let grip
divider.onpointerdown = event => {
  if (event.button) return
  divider.setPointerCapture(event.pointerId)
  grip = event.clientX - pane.offsetWidth
}
// The text on the way is not to be selected.
divider.onmousedown = event => event.preventDefault()
divider.onpointermove = event => { if (grip !== undefined) set(Math.max(1, event.clientX - grip)) }
divider.onlostpointercapture = () => {
  grip = undefined
  save()
}
divider.ondblclick = restore
divider.onkeydown = event => {
  const { offsetWidth } = pane, step = event.shiftKey ? 96 : 24
  const width = { ArrowLeft: offsetWidth - step, ArrowRight: offsetWidth + step, Home: 1, End: innerWidth }[event.key]
  if (!width && event.key !== 'Enter') return
  event.preventDefault()
  event.stopPropagation()
  if (!width) return restore()
  set(width)
  save()
}
new ResizeObserver(() => {
  const share = Math.round(pane.offsetWidth / innerWidth * 100)
  divider.setAttribute('aria-valuenow', share)
  divider.setAttribute('aria-valuetext', share + '% of the window')
}).observe(pane)
set(+recall('code') || 0)

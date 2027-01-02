// Small pieces of interface that the sidebar, the menus and the map's own bar are made of.
import { icon } from './icons.mjs'

export const $ = query => document.querySelector(query)
const popup = $('#popup')

export function make(tag, cls = '', text = '') {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  return node
}
export function button(text, action, glyph, cls = '') {
  const el = make('button', cls, text)
  if (glyph) el.prepend(icon(glyph))
  el.onclick = action
  return el
}
export function glyphButton(label, action, glyph, cls = 'icon cluster') {
  const el = button('', action, glyph, cls)
  el.title = label
  el.setAttribute('aria-label', label)
  return el
}

// A line of news, with something that can be done about it: { text, href } or { text, run }.
let timer
export function notify(message, more) {
  clearTimeout(timer)
  const toast = $('#toast')
  toast.textContent = message
  if (more) {
    const act = more.href ? make('a', '', more.text) : button(more.text, () => { toast.hidden = true; more.run() })
    if (more.href) Object.assign(act, { href: more.href, target: '_blank', rel: 'noopener' })
    toast.append(act)
  }
  toast.hidden = false
  timer = setTimeout(() => { toast.hidden = true }, more ? 8000 : 3500)
}

// Popovers are kept out of the canvas and re-used for contextual controls.
let anchor
export const popped = () => anchor
export function hidePopup() {
  anchor?.setAttribute('aria-expanded', false)
  popup.hidden = true
  popup.replaceChildren()
  anchor = null
}
export function showPopup(trigger, content, cls = '') {
  const toggle = anchor === trigger
  hidePopup()
  if (toggle) return
  anchor = trigger
  anchor.setAttribute('aria-expanded', true)
  // The settings of an object take the place of the pane, or else keep to the side, where
  // they cover less of it.
  const side = cls === 'inspect', docked = side && $('#pane').offsetWidth > 0
  popup.className = docked ? 'docked' : cls
  popup.hidden = false
  content()
  if (docked) return popup.removeAttribute('style')
  const rect = trigger.getBoundingClientRect()
  const right = side && innerWidth > 920 ? innerWidth - 24 : rect.right
  popup.style.left = Math.max(12, Math.min(innerWidth - popup.offsetWidth - 12, right - popup.offsetWidth)) + 'px'
  popup.style.top = Math.max(12, Math.min(rect.bottom + 8, innerHeight - popup.offsetHeight - 12)) + 'px'
}
document.addEventListener('pointerdown', e => {
  if (anchor && !anchor.contains(e.target) && !popup.contains(e.target)) hidePopup()
})
// A keyboard that slides up on a phone also resizes the window, and is no reason to close.
let wide = innerWidth
window.addEventListener('resize', () => {
  if (innerWidth !== wide) hidePopup()
  wide = innerWidth
})

export function field(name, control, place = popup) {
  const line = make('label', 'row', name)
  line.append(control)
  place.append(line)
  return line
}
export function select(values, value, change) {
  const input = make('select')
  for (const [id, label] of Object.entries(values)) input.add(new Option(label, id))
  input.value = value
  input.onchange = () => change(input.value)
  return input
}
export function toggle(value, change) {
  const input = make('input')
  input.type = 'checkbox'
  input.checked = value
  input.onchange = () => change(input.checked)
  return input
}
export function words(value, change, most = 60) {
  const input = make('input')
  Object.assign(input, { type: 'text', value, maxLength: most, autocomplete: 'off' })
  input.onchange = () => change(input.value.trim())
  input.onkeydown = event => { if (event.key === 'Enter') input.blur() }
  return input
}
export function count(value, [min, max], change) {
  const input = make('input')
  Object.assign(input, { type: 'number', min, max, step: 1, value, inputMode: 'numeric' })
  input.onchange = () => {
    input.value = Math.min(max, Math.max(min, Math.round(input.valueAsNumber || value)))
    change(input.valueAsNumber)
  }
  input.onkeydown = event => { if (event.key === 'Enter') input.blur() }
  return input
}
export function choices(labels, selected, change, glyphs = {}) {
  const bar = make('div', 'cluster choices')
  for (const [value, text] of Object.entries(labels)) {
    const b = button(text, () => {
      for (const el of bar.children) el.setAttribute('aria-pressed', el === b)
      change(value)
    }, glyphs[value])
    b.type = 'button'
    b.setAttribute('aria-pressed', selected === value)
    bar.append(b)
  }
  return bar
}
// unit is % for a share of one, and is otherwise put after the number. preview follows the
// thumb, and change has the last of it.
export function slider(value, { min = 0, max = 100, step = 1, unit = '' }, change, preview) {
  const bar = make('div', 'row slide'), input = make('input'), said = n => unit === '%' && max <= 1 ? Math.round(n * 100) + '%' : +n.toFixed(2) + unit, number = make('output', '', said(value))
  Object.assign(input, { type: 'range', min, max, step, value })
  input.oninput = () => {
    number.textContent = said(input.valueAsNumber)
    preview?.(input.valueAsNumber)
  }
  input.onchange = () => change(input.valueAsNumber)
  bar.append(input, number)
  return bar
}

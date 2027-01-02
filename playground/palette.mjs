// The shelves of what can be added to a map. They stand in a pane beside it on a large
// screen, and hang under the Add button on a smaller one.
import { icon } from './icons.mjs'
import { button, make } from './ui.mjs'

// The groups that are folded away, in either place.
const shut = new Set()

// Put a search and the shelves into a box. groups is [[group, [[name, tool]]]], picture(tool)
// gives a small picture, and take(name) is for a click. With carry, a tile can be dragged out
// too: { start(name), over(event), drop(event), stop() }, where over says whether the map
// shows what is carried. The shelves are changed with fill and mark(name of what is in hand).
export function shelves(box, { picture, take, carry }) {
  const search = make('label', 'search'), input = make('input'), list = make('div', 'shelves')
  let groups = [], held
  Object.assign(input, { type: 'search', placeholder: 'Find something to add', autocomplete: 'off' })
  input.setAttribute('aria-label', 'Find something to add')
  search.append(icon('search'), input)
  if (carry) search.append(make('kbd', '', 'A'))

  function show() {
    const query = input.value.toLowerCase().trim()
    list.replaceChildren()
    for (const [group, tools] of groups) {
      const found = tools.filter(([, tool]) => (tool.label + ' ' + group).toLowerCase().includes(query))
      if (!found.length) continue
      const head = button(group, () => {
        // Whatever is searched for is shown.
        if (query) return
        shut[shut.has(group) ? 'delete' : 'add'](group)
        fold()
      }, null, 'group')
      const grid = make('div', 'palette'), fold = () => {
        grid.hidden = !query && shut.has(group)
        head.setAttribute('aria-expanded', !grid.hidden)
      }
      head.append(icon('down'))
      for (const [name, tool] of found) {
        const tile = button(tool.label, () => take(name), null, 'tile')
        tile.dataset.tool = name
        tile.prepend(picture(tool))
        if (carry) draggable(tile, name, carry)
        grid.append(tile)
      }
      fold()
      list.append(head, grid)
    }
    if (!list.children.length) list.append(make('p', 'empty', 'Nothing like that.'))
    mark(held)
  }
  function mark(name) {
    held = name
    for (const tile of list.querySelectorAll('.tile')) tile.setAttribute('aria-pressed', tile.dataset.tool === held)
  }
  input.oninput = () => {
    show()
    list.scrollTop = 0
  }
  input.onkeydown = event => { if (event.key === 'Enter') list.querySelector('.tile')?.click() }
  box.replaceChildren(search, list)
  return {
    input, mark,
    fill(next) {
      const { scrollTop } = list
      groups = next
      show()
      list.scrollTop = scrollTop
    },
    // Other shelves altogether, from the top.
    clear() {
      input.value = ''
      list.scrollTop = 0
    },
  }
}

// A mouse or a pen can drag a tile onto the map. A finger scrolls the shelves instead.
function draggable(tile, name, carry) {
  const click = tile.onclick
  let from, chip, dragged
  const end = () => {
    chip?.remove()
    document.body.classList.remove('carrying')
    from = chip = undefined
  }
  tile.onpointerdown = event => {
    dragged = false
    if (event.button || event.pointerType === 'touch') return
    from = [event.clientX, event.clientY]
    tile.setPointerCapture(event.pointerId)
  }
  tile.onpointermove = event => {
    if (!from) return
    if (!chip) {
      if (Math.hypot(event.clientX - from[0], event.clientY - from[1]) < 6) return
      dragged = true
      chip = tile.querySelector('.thumb').cloneNode()
      chip.classList.add('chip')
      document.body.append(chip)
      document.body.classList.add('carrying')
      carry.start(name)
    }
    chip.style.left = event.clientX + 'px'
    chip.style.top = event.clientY + 'px'
    chip.hidden = !!carry.over(event)
  }
  tile.onpointerup = event => {
    if (chip) carry.drop(event)
    end()
  }
  tile.onlostpointercapture = () => {
    if (chip) carry.stop()
    end()
  }
  // The click that ends a drag is not one on the tile.
  tile.onclick = event => dragged ? dragged = false : click(event)
}

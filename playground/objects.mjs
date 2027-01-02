// Pick, place, draw, shape and delete objects on the map. Only outlines follow the pointer,
// and the map itself is drawn again once an object is put down.
import { add, around, create, cut, drawn, footprint, freed, label, least, middle, moved, objectsOf, order, pick, pin, pinned, relet, remove, replace, reshaped, rubbed, scaled, seeded, sizeOf, split, strew, turned, wipe } from './edit.mjs'
import { doorway, openings, regionsOf, shift, tidy } from './dungeon.mjs'
import { toolFor, toolOf } from './kits.mjs'
import { button, glyphButton, make, notify, select, slider } from './ui.mjs'
import { extent } from '@battlecorp/battlemat-atlas/core'
import { useTool } from './view.mjs'

const overlay = document.querySelector('#overlay'), bar = document.querySelector('#pick'), stage = document.querySelector('#stage')
const random = () => Math.floor(Math.random() * 1e9) + 1
// A room that is put down with a tap, in cells.
const blocks = { room: [5, 4], round: [5, 5], corridor: [4, 1], cave: [6, 5], chasm: [2, 6], span: [2, 2], stairs: [2, 3] }
const rubber = { label: 'Eraser', shape: 'rubber', fields: [] }

// edits() gives the current edits and commit(next) replaces them. map() has what kind of
// map it is, { medium, seed, grid }, inspect(trigger) opens the settings of the object, and
// held(name) is told of the tool that is in hand.
export function objects({ edits, commit, map, inspect, held }) {
  let scene, chosen, hovered, tool, name, ghost, drag, path = [], corner, fresh, rubbedOut = [], waiting = [], last
  const brush = { on: false, reach: 1.5, thick: 0.5 }
  const medium = () => map().medium

  // ---- Places ----------------------------------------------------------------
  let listed = {}
  function all() {
    if (!scene) return []
    if (listed.scene !== scene || listed.edits !== edits()) listed = { scene, edits: edits(), list: objectsOf(scene.things, edits(), medium()) }
    return listed.list
  }
  const near = px => px * scene.cols / (overlay.clientWidth || 1)
  const cell = ([x, y]) => [x * scene.cols, y * scene.rows]
  const clamped = ([x, y]) => cell([Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))])
  const on = point => point?.every(n => n >= 0 && n <= 1)
  // About a fingertip, however far the map is zoomed.
  const find = (point, coarse) => pick(all(), cell(point), near(coarse ? 14 : 4))
  const half = n => Math.round(n * 2) / 2
  // A corner of a line or an area. It keeps to the grid while that is shown, and runs off
  // the sheet if it is put right at the edge.
  function cornerAt(point, curved) {
    const p = clamped(point), edge = ['town', 'chart'].includes(medium()) ? 1.1 : 0.4
    const snapped = map().grid && !curved ? p.map(half) : p
    return snapped.map((n, i) => { const most = i ? scene.rows : scene.cols; return n < edge ? -1 : n > most - edge ? most + 1 : Math.round(n * 100) / 100 })
  }
  const floors = () => regionsOf(edits().placed, scene.cols, scene.rows)
  const doorAt = (point, one) => {
    const link = doorway(floors(), cell(point), one.link?.len ?? 1, Math.max(0.75, near(16)))
    return link && { ...one, link }
  }

  // ---- Handles ---------------------------------------------------------------
  const own = () => chosen && toolFor(medium(), chosen.thing)
  const turnable = () => chosen && !chosen.lot && !!own().turns
  const sizable = () => chosen && !chosen.lot && !chosen.thing.points && !chosen.thing.cells && !chosen.thing.link && !!own().grows
  // What can be taken hold of about the chosen object, { role, x, y, at }.
  function handles(thing) {
    if (!thing || !scene || chosen.lot) return []
    if (thing.points) {
      const { points, shape } = thing, list = points.map(([x, y], at) => ({ role: 'corner', x, y, at }))
      if (points.length < 40) points.forEach(([x, y], at) => {
        const next = points[at + 1] ?? (shape === 'area' ? points[0] : undefined)
        if (next && !own().ends && Math.hypot(next[0] - x, next[1] - y) > near(36)) list.push({ role: 'between', x: (x + next[0]) / 2, y: (y + next[1]) / 2, at })
      })
      return list.map(one => ({ ...one, x: Math.min(scene.cols, Math.max(0, one.x)), y: Math.min(scene.rows, Math.max(0, one.y)) }))
    }
    if (thing.cells) { const [x, y, w, h] = thing.cells; return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([x, y], at) => ({ role: 'cells', x, y, at })) }
    if (thing.x === undefined) return []
    const [w, d] = thing.foot ? thing.foot.map(n => n * thing.size) : sizeOf(thing), [cx, cy] = thing.foot ? [thing.x, thing.y - d / 2] : [thing.x, thing.y], a = (thing.turn ?? 0) * Math.PI / 180, list = []
    const put = (role, u, v) => list.push({ role, x: cx + u * Math.cos(a) - v * Math.sin(a), y: cy + u * Math.sin(a) + v * Math.cos(a) })
    if (sizable()) put('size', Math.max(near(15), w / 2), Math.max(near(15), d / 2))
    if (turnable()) put('turn', 0, -Math.max(near(12), d / 2) - near(24))
    return list
  }
  function handleAt(point, coarse) {
    const [x, y] = cell(point)
    let best, off = near(coarse ? 22 : 11)
    for (const one of handles(chosen?.thing)) {
      const far = Math.hypot(one.x - x, one.y - y) * (one.role === 'between' ? 1.3 : 1)
      if (far < off) [best, off] = [one, far]
    }
    return best
  }
  // The chosen object as it will be if it is let go now.
  function shaped() {
    const { thing } = chosen, { role, at, from, to } = drag, p = cell(to), { shiftKey } = drag
    if (role === 'move') return thing.link ? doorAt(to, thing) ?? thing : moved(thing, clamped(to)[0] - clamped(from)[0], clamped(to)[1] - clamped(from)[1])
    if (role === 'corner') return reshaped(thing, at, cornerAt(to, thing.curved))
    if (role === 'between') return split(thing, at, cornerAt(to, thing.curved))
    if (role === 'cells') return { ...thing, cells: celled(p) }
    const [cx, cy] = [thing.x, thing.y]
    if (role === 'turn') {
      const turn = Math.atan2(p[1] - cy, p[0] - cx) * 180 / Math.PI + 90, snap = shiftKey ? 15 : 5
      return turned(thing, Math.round(turn / snap) * snap)
    }
    const start = cell(from), k = Math.hypot(p[0] - cx, p[1] - cy) / Math.max(0.05, Math.hypot(start[0] - cx, start[1] - cy))
    return scaled(thing, k, own().grows)
  }
  // Whole cells from one corner, which stays, to where the pointer is.
  function celled(p) {
    const [x, y, w, h] = chosen.thing.cells, { at } = drag
    return spanOf([at === 1 || at === 2 ? x : x + w, at > 1 ? y : y + h], p, own(), true)
  }
  function spanOf([ax, ay], [px, py], { square, sample }, edge) {
    const bound = (n, most) => Math.min(most - 1, Math.max(1, n))
    let x0, y0, x1, y1
    if (edge) [x0, y0, x1, y1] = [ax, ay, bound(Math.round(px), scene.cols), bound(Math.round(py), scene.rows)]
    else {
      // Every cell that it goes well into, so that it can also be drawn from line to line.
      const over = (from, to, most) => {
        const low = bound(Math.floor(Math.min(from, to) + 0.2), most - 1), high = Math.max(low + 1, bound(Math.ceil(Math.max(from, to) - 0.2), most))
        return from <= to ? [low, high] : [high, low]
      };
      [x0, x1] = over(ax, px, scene.cols);
      [y0, y1] = over(ay, py, scene.rows)
      // A corridor is long and narrow, unless it is pulled well to the side.
      if (sample === 'corridor') {
        if (Math.abs(x1 - x0) >= Math.abs(y1 - y0)) { if (Math.abs(y1 - y0) < 3) [y0, y1] = over(ay, ay, scene.rows) }
        else if (Math.abs(x1 - x0) < 3) [x0, x1] = over(ax, ax, scene.cols)
      }
    }
    let w = Math.max(1, Math.abs(x1 - x0)), h = Math.max(1, Math.abs(y1 - y0))
    if (square) w = h = Math.max(w, h)
    return [x1 < x0 ? x0 - w : x0, y1 < y0 ? y0 - h : y0, w, h]
  }

  // ---- Outlines --------------------------------------------------------------
  function line(d, cls) {
    const path = document.createElementNS(overlay.namespaceURI, 'path')
    path.setAttribute('class', cls)
    path.setAttribute('d', d)
    return path
  }
  const ring = points => 'M' + points.map(p => p.join(' ')).join('L')
  const trace = (thing, cls) => line(around(thing).map(one => ring(one) + 'Z').join(''), cls)
  const dot = ({ x, y }, cls) => line(`M${x} ${y}h0`, 'handle ' + cls)
  const circle = ([x, y], r, cls) => line(`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`, cls)
  function outline() {
    if (!scene) return overlay.replaceChildren()
    const paths = waiting.map(thing => trace(thing, 'ghost')), held = drag && !tool ? shaped() : chosen?.thing
    for (const one of rubbedOut) paths.push(trace(one.thing, 'rubbed'))
    if (ghost?.at) paths.push(circle(ghost.at, brush.reach, 'brush'))
    else if (ghost && !ghost.to) paths.push(trace(ghost, 'ghost'))
    if (path.length) {
      const closed = tool.shape === 'area' && path.length > 1
      paths.push(line(ring([...path, ...(ghost?.to ? [ghost.to] : [])]) + (closed ? 'Z' : ''), 'ghost ' + (closed ? '' : 'open')))
      if (!drag) for (const [x, y] of path) paths.push(dot({ x, y }, 'corner'))
    }
    if (hovered && hovered.thing !== chosen?.thing && !drag && !tool) paths.push(trace(hovered.thing, 'hover'))
    if (chosen) {
      if (drag?.role === 'move' && chosen.thing.plan) for (const one of shifted()) paths.push(trace(one, 'hover'))
      paths.push(trace(held, 'chosen'))
      for (const one of handles(held)) paths.push(dot(one, one.role + (one.role === 'corner' && one.at === corner ? ' at' : '')))
    }
    overlay.replaceChildren(...paths)
    stage.classList.toggle('placing', !!tool)
    stage.classList.toggle('over', !!hovered && !tool)
    stage.classList.toggle('holding', !!chosen && !tool && hovered?.thing === chosen.thing)
  }
  // What goes along with a room that is moved.
  function shifted() {
    const [dx, dy] = [0, 1].map(i => Math.round(clamped(drag.to)[i] - clamped(drag.from)[i])), before = edits().placed
    return dx || dy ? shift(before, chosen.index, dx, dy, moved).filter((one, i) => one !== before[i] && i !== chosen.index) : []
  }

  // ---- The bar ---------------------------------------------------------------
  const hints = { line: 'click each corner, or draw it', area: 'click each corner, or draw round it', cells: 'drag over the cells', link: 'click a wall between two rooms', rubber: 'drag over objects to remove them' }
  function hint() {
    if (path.length) return path.length < least(tool) ? 'click the next corner' : 'double-click to finish'
    if (tool.ends) return 'drag from end to end'
    return hints[tool.shape] ?? (brushing() ? 'paint on the map' : 'click the map to add')
  }
  const brushing = () => tool && (tool.shape === 'brush' || (tool.brush && brush.on)), rubbing = () => tool?.shape === 'rubber'
  // It is only made anew when there is something else to show: a button that is replaced
  // while it is pressed would miss the click.
  let shown
  function status() {
    const now = JSON.stringify(tool ? [name, brush.on, path.length, hint()] : chosen ? [label(chosen.thing, medium()), chosen.own, !!chosen.lot, corner, fresh, pinnable() && pinned(chosen, medium()), pinnable(), chosen.thing.points?.length, Object.keys(chosen.thing).length] : null)
    if (now === shown) return
    shown = now
    bar.hidden = !tool && !chosen
    if (bar.hidden) return bar.replaceChildren()
    const text = make('span', 'said'), parts = [text]
    text.append(make('b', '', tool ? tool.label : label(chosen.thing, medium())))
    if (tool) {
      text.append(make('span', 'hint', ' · ' + hint()))
      if (tool.brush) {
        const way = select({ one: 'One at a time', many: 'Brush' }, brush.on ? 'many' : 'one', value => { brush.on = value === 'many'; ghost = undefined; update() })
        way.setAttribute('aria-label', 'How to add')
        parts.push(way)
      }
      if (brushing() || rubbing()) {
        const size = slider(brush.reach * 2, { min: 1, max: 10, step: 0.5, unit: ' cells' }, n => { brush.reach = n / 2 })
        size.title = 'Brush size'
        size.firstChild.setAttribute('aria-label', 'Brush size')
        parts.push(size)
        if (brushing()) {
          const thick = slider(brush.thick, { min: 0, max: 1, step: 0.05, unit: '%' }, n => { brush.thick = n })
          thick.title = 'How close together'
          thick.firstChild.setAttribute('aria-label', 'How close together')
          parts.push(thick)
        }
      }
      if (path.length >= (tool.shape ? least(tool) : 9)) parts.push(button('Finish', finish, 'check'))
      parts.push(button(path.length ? 'Cancel' : 'Done', () => { if (path.length) { path = []; ghost = undefined; update() } else clear() }))
    } else {
      const { thing } = chosen, can = (title, action, glyph) => { const b = glyphButton(title, action, glyph, 'icon'); parts.push(b); return b }
      if (fresh) can('Draw another', () => start(fresh), 'plus')
      if (inspect.any(chosen)) can('Settings', event => inspect(event.currentTarget), 'tune').setAttribute('aria-expanded', false)
      if (pinnable()) {
        const held = pinned(chosen, medium()), b = can(held ? 'Pinned: stays as it is when the map is regenerated' : 'Pin: keep it when the map is regenerated', () => keepIt(!held), 'pin')
        b.setAttribute('aria-pressed', held)
      }
      if (!thing.link) can('Duplicate (D)', duplicate, 'copy')
      if (thing.points && corner !== undefined && thing.points.length > least(thing)) can('Delete this corner', erase, 'cut')
      can('Delete', () => { corner = undefined; erase() }, 'trash')
    }
    bar.replaceChildren(...parts)
  }
  function update() {
    outline()
    status()
    held(name)
  }
  // Only what is generated again can be held on to.
  const pinnable = () => seeded(medium(), chosen.thing) ? map().seed !== null : medium() === 'field' && scene.things.length > 0

  // ---- Changes ---------------------------------------------------------------
  function clear() {
    const active = !!(tool || chosen)
    tool = name = chosen = ghost = drag = hovered = corner = fresh = undefined
    path = []
    rubbedOut = []
    update()
    return active
  }
  function start(which) {
    clear()
    name = which
    tool = which === 'rubber' ? rubber : toolOf(medium(), which)
    update()
    stage.focus({ preventScroll: true })
  }
  // New edits, with the object at some index of one's own picked up.
  function put(next, index) {
    chosen = index === undefined || !next.placed[index] ? undefined : { thing: next.placed[index], index, own: true }
    hovered = chosen
    update()
    commit(next)
  }
  // A dungeon is put in order after every change: doors that lead nowhere are taken out,
  // and a corridor that has come up against a room is opened to it.
  function settled(next, index) {
    const { cols, rows } = scene, one = next.placed[index]
    if (medium() !== 'plan' || !one?.plan) return put(next, index)
    const key = ({ link: { o, x, y } }) => o + x + ',' + y, before = edits().placed
    const old = chosen && before[chosen.index]?.cells ? openings(before, chosen.index, cols, rows).map(key) : []
    let placed = tidy(next.placed, cols, rows)
    if (one.cells) {
      // A door that the room has slid away from is hung again at the new opening.
      const dropped = next.placed.filter(other => other.link && !placed.includes(other))
      placed = [...placed, ...openings(placed, placed.indexOf(one), cols, rows).filter(door => !old.includes(key(door))).map(door => {
        const at = dropped.findIndex(({ link }) => link.o === door.link.o && Math.hypot(link.x - door.link.x, link.y - door.link.y) < 6)
        return at < 0 ? door : { ...dropped.splice(at, 1)[0], link: door.link }
      })]
    }
    put({ ...next, placed }, placed.indexOf(one))
  }
  function change(thing) {
    const next = replace(edits(), chosen, thing)
    settled(next, chosen.own ? chosen.index : next.placed.length - 1)
  }
  function erase() {
    if (!chosen) return false
    const { thing } = chosen
    if (thing.points && corner !== undefined && thing.points.length > least(thing)) {
      const at = corner
      corner = undefined
      change(cut(thing, at))
      return true
    }
    let next = remove(edits(), chosen)
    if (medium() === 'plan') next = { ...next, placed: tidy(next.placed, scene.cols, scene.rows) }
    clear()
    commit(next)
    return true
  }
  function keepIt(on) {
    const next = pin(edits(), chosen, on, medium(), map().seed)
    put(next, chosen.own ? chosen.index : next.placed.length - 1)
  }
  function duplicate() {
    if (!chosen || chosen.thing.link) return
    const { loose, fixed, ...thing } = chosen.lot ? freed(chosen.thing) : chosen.thing, [w, d] = thing.cells ? [thing.cells[2], 0] : [0.7, 0.7]
    const room = thing.cells ? thing.cells[0] + w * 2 + 1 < scene.cols : true, next = add(edits(), { ...moved(thing, thing.cells ? (room ? w + 1 : 1) : w, thing.cells ? (room ? 0 : 1) : d), seed: random() })
    fresh = undefined
    settled(next, next.placed.length - 1)
  }
  function finish() {
    const thing = drawn(medium(), name, path, random())
    path = []
    ghost = undefined
    if (!thing) return update()
    placed(thing)
  }
  // A shape that has just been drawn is picked up, to be adjusted.
  function placed(thing) {
    const next = add(edits(), thing), again = name
    tool = name = undefined
    chosen = corner = undefined
    fresh = again
    waiting.push(thing)
    settled(next, next.placed.length - 1)
  }
  function dab(point) {
    const at = clamped(point)
    if (rubbing()) {
      const known = new Set(rubbedOut.map(one => one.thing))
      rubbedOut.push(...rubbed(all(), at, brush.reach).filter(one => !known.has(one.thing)))
    } else waiting.push(...strew(medium(), name, at, brush.reach, brush.thick, [...drag.there, ...waiting]))
    ghost = { at }
  }
  function lift() {
    if (rubbing()) {
      const found = rubbedOut
      rubbedOut = []
      if (!found.length) return update()
      let next = wipe(edits(), found)
      for (const { lot } of found) if (lot) next = relet(next, lot, { empty: true })
      update()
      return commit(next)
    }
    const more = waiting.slice(drag.before)
    drag = undefined
    update()
    if (more.length) commit(add(edits(), ...more))
  }

  // ---- The pointer -----------------------------------------------------------
  const pointer = {
    grab(point, coarse) {
      if (!scene) return false
      if (tool) {
        if (brushing() || rubbing()) {
          drag = { role: 'dab', from: point, there: all().map(one => one.thing), before: waiting.length }
          return true
        }
        if (!['line', 'area', 'cells'].includes(tool.shape) || path.length) return false
        drag = { role: tool.shape === 'cells' ? 'span' : 'stroke', from: point, to: point }
        return true
      }
      if (!chosen) return false
      const handle = handleAt(point, coarse)
      if (!handle) {
        // Most of a map is land or forest to somebody, and has to be panned by.
        const { thing } = chosen
        if (find(point)?.thing !== thing && !pick([chosen], cell(point))) return false
        if (thing.points && thing.shape === 'area' && extent(footprint(thing)[0]) > scene.cols * scene.rows * 0.3) return false
      }
      drag = { role: 'move', ...handle, from: point, to: point }
      return true
    },
    drag(point, event) {
      if (!drag) return
      drag.to = point
      drag.shiftKey = event?.shiftKey
      if (drag.role === 'dab') dab(point)
      else if (drag.role === 'span') ghost = { ...tool.thing, cells: spanOf(cell(drag.from), cell(point), tool) }
      else if (drag.role === 'stroke') {
        const p = cornerAt(point, true)
        if (!path.length) path.push(cornerAt(drag.from, !!tool.thing.curved || !tool.ends))
        if (tool.ends) path = [path[0], cornerAt(point, false)]
        else if (Math.hypot(p[0] - path.at(-1)[0], p[1] - path.at(-1)[1]) > near(4)) path.push(p)
      }
      outline()
    },
    drop() {
      if (!drag) return
      const { role } = drag
      if (role === 'dab') return lift()
      if (role === 'span') {
        const cells = ghost?.cells
        drag = ghost = undefined
        return cells && room(cells)
      }
      if (role === 'stroke') {
        const thing = drawn(medium(), name, path, random(), !tool.ends)
        drag = undefined
        path = []
        return thing ? placed(thing) : update()
      }
      const next = shaped(), { thing } = chosen, along = role === 'move' && thing.plan && thing.cells && shifted().length > 0, [dx, dy] = [0, 1].map(i => clamped(drag.to)[i] - clamped(drag.from)[i])
      drag = undefined
      if (role === 'between') corner = undefined
      fresh = undefined
      if (JSON.stringify(next) === JSON.stringify(thing) || (role === 'move' && !thing.cells && !thing.link && Math.hypot(dx, dy) < 0.04)) return update()
      if (along) return settled({ ...edits(), placed: shift(edits().placed, chosen.index, Math.round(dx), Math.round(dy), moved) }, chosen.index)
      change(chosen.lot ? moved(freed(thing), dx, dy) : next)
    },
    cancel() {
      if (drag?.role === 'dab') waiting.length = drag.before
      if (drag?.role === 'stroke') path = []
      drag = undefined
      rubbedOut = []
      ghost = undefined
      update()
    },
    tap(point, coarse) {
      ended = false
      if (!scene) return
      if (!tool) {
        const handle = handleAt(point, coarse)
        if (handle?.role === 'corner') {
          corner = corner === handle.at ? undefined : handle.at
          return update()
        }
        chosen = find(point, coarse)
        corner = fresh = undefined
        hovered = coarse ? undefined : chosen
        return update()
      }
      if (!on(point)) return
      if (brushing() || rubbing()) {
        drag = { there: all().map(one => one.thing), before: waiting.length }
        dab(point)
        return lift()
      }
      if (tool.shape === 'cells') return room(block(point))
      if (tool.shape === 'link') {
        const thing = doorAt(point, { tool: name, ...tool.thing })
        if (!thing) return notify(floors().regions.length > 1 ? 'Click a wall with a room or a corridor on both sides.' : 'Doors go between two rooms, or a room and a corridor.')
        const { o, x, y } = thing.link, rest = edits().placed.filter(({ link }) => !link || link.o !== o || (o === 'v' ? link.x !== x || y < link.y || y >= link.y + link.len : link.y !== y || x < link.x || x >= link.x + link.len))
        ghost = undefined
        waiting.push(thing)
        update()
        return commit({ ...edits(), placed: [...rest, thing] })
      }
      if (tool.shape) return corners(point, coarse)
      const thing = create(medium(), name, ...cell(point), ghost?.seed ?? random()), before = edits().placed.at(-1)
      // The second half of a double click would hide one object under another.
      if (before && before.kind === thing.kind && Math.hypot(before.x - thing.x, before.y - thing.y) < near(5)) return
      ghost = undefined
      if (toolOf(medium(), name).flat) return placed(thing)
      waiting.push(thing)
      update()
      commit(add(edits(), thing))
    },
    // A double click on an object is for its settings, unless it has just ended a line.
    twice() {
      if (ended) return true
      if (!chosen) return false
      const open = bar.querySelector('button[title=Settings]')
      open?.click()
      return true
    },
    hover,
    resized: () => { if (scene) outline() },
    get busy() { return !!tool },
  }
  useTool(pointer)
  // What would be put down here, as an outline. A room that is dragged in has its full size.
  function hover(point, whole) {
    if (!scene) return
    const there = on(point)
    if (!tool) hovered = there ? find(point) : undefined
    else if (!there) ghost = undefined
    else if ((brushing() && !whole) || rubbing()) ghost = { at: cell(point) }
    else if (tool.shape === 'link') ghost = doorAt(point, { ...tool.thing })
    else if (tool.shape === 'cells') ghost = { ...tool.thing, cells: whole ? block(point) : spanOf(cell(point), cell(point), tool) }
    else if (tool.shape) ghost = path.length ? { to: cornerAt(point, !!tool.thing.curved) } : undefined
    else ghost = create(medium(), name, ...cell(point), ghost?.seed ?? random())
    outline()
  }
  // Where a room that is not drawn out is put, around a place.
  function block(point) {
    const [w, h] = blocks[name], [x, y] = cell(point)
    return [Math.min(scene.cols - 1 - w, Math.max(1, Math.floor(x - (w - 1) / 2))), Math.min(scene.rows - 1 - h, Math.max(1, Math.floor(y - (h - 1) / 2))), w, h]
  }
  function room(cells) {
    const thing = { tool: name, ...tool.thing, cells, seed: random() }, next = add(edits(), thing), again = name
    waiting.push(thing)
    chosen = undefined
    settled(next, next.placed.length - 1)
    // One room is seldom enough, and so the tool stays in hand.
    start(again)
  }
  // One corner after another, until the last is clicked twice or the first again.
  let ended = false
  function corners(point, coarse) {
    const p = cornerAt(point, !!tool.thing.curved), now = Date.now(), reach = near(coarse ? 20 : 9), by = ([x, y]) => Math.hypot(p[0] - x, p[1] - y)
    const again = last && now - last.now < 450 && path.length && by(path.at(-1)) < reach
    last = { now }
    if (path.length >= least(tool) && (again || (tool.shape === 'area' && by(path[0]) < reach))) {
      ended = true
      return finish()
    }
    if (path.length && by(path.at(-1)) < 0.05) return
    path.push(p)
    ghost = undefined
    if (path.length === tool.ends) return finish()
    update()
  }

  return {
    clear, erase, start, duplicate, finish: () => !!(tool && path.length >= least(tool)) && (finish(), true),
    // Takes back the last corner of a shape that is being drawn.
    back() {
      if (!tool || !path.length) return false
      path.pop()
      update()
      return true
    },
    get chosen() { return chosen },
    get held() { return name },
    // What is dragged in from the shelves, over the map. Gives whether there is an outline of it.
    carry(point) {
      hover(point, true)
      return !!(ghost?.cells || ghost?.link || ghost?.kind)
    },
    // Let go of it: one is put down and picked up, to be adjusted. What has to be drawn out
    // stays in hand for that.
    drop(point) {
      if (!tool || !scene || !on(point)) return clear()
      const { shape, thing } = tool
      if (shape === 'link') {
        pointer.tap(point)
        return clear()
      }
      if (shape && shape !== 'cells') return
      const one = shape ? { tool: name, ...thing, cells: block(point), seed: random() } : create(medium(), name, ...cell(point), ghost?.seed ?? random())
      ghost = undefined
      placed(one)
    },
    // Another setting for the object, which is shown at once by its outline and kept
    // unless it is only a try. Buildings on a lot are changed by way of their district.
    alter(make, trying) {
      if (!chosen) return
      if (chosen.lot) return commit(relet(edits(), chosen.lot, make({})))
      const thing = make(chosen.thing)
      if (!trying) return change(thing)
      const was = chosen
      chosen = { ...chosen, thing }
      outline()
      chosen = was
    },
    nudge(dx, dy) {
      if (!chosen || chosen.thing.link) return false
      const whole = chosen.thing.cells ? 1 : 0.1
      if (chosen.thing.cells) settled({ ...edits(), placed: shift(edits().placed, chosen.index, dx * whole, dy * whole, moved) }, chosen.index)
      else change(moved(chosen.lot ? freed(chosen.thing) : chosen.thing, dx * whole, dy * whole))
      return true
    },
    turn(by) {
      if (!turnable()) return false
      change(turned(chosen.thing, (chosen.thing.turn ?? 0) + by))
      return true
    },
    stack(top) {
      const { edits: next, index } = order(edits(), chosen.index, top)
      put(next, index)
    },
    // The layout that is on the screen, or nothing while another is worked out.
    show(result) {
      scene = result?.things && result
      // What is being painted just now is not on the picture yet.
      waiting = drag?.role === 'dab' ? waiting.slice(drag.before) : []
      if (drag?.role === 'dab') drag.before = 0
      if (!scene) {
        hovered = drag = ghost = undefined
        path = []
        chosen = corner = undefined
        return update()
      }
      overlay.setAttribute('viewBox', `0 0 ${scene.cols} ${scene.rows}`)
      if (chosen && !drag) {
        const { own, index, lot } = chosen
        chosen = all().find(one => lot ? one.lot && one.lot.at.join() === lot.at.join() : one.own === own && one.index === index)
      }
      if (!drag) update()
    },
  }
}

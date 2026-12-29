import assert from 'node:assert/strict'
import test from 'node:test'
import * as atlas from '@battlecorp/battlemat-atlas/atlas'
import * as charts from '../examples/charts.mjs'
import { samples } from '../examples/samples.mjs'
import { letters, measure } from '@battlecorp/battlemat-atlas/ink'

const { bounds, chart, clashes, coast, course, crossing, fieldOf, forest, inside, label, nearest, place, pointer, range, reading, river, road, sea, settled, soundings, together, tree, waves } = atlas
const square = (x, y, size) => [[x, y], [x + size, y], [x + size, y + size], [x, y + size]]
const feet = part => settled(part).filter(mark => mark.loose)

test('strewn drawings keep to the land or the sea', () => {
  const land = square(4, 4, 8)
  const map = together(sea([land], { lines: 0 }), forest(square(0, 0, 16)), waves(square(0, 0, 16), { gap: 1 }))
  const trees = feet(map).filter(mark => mark.loose === 'land')
  const crests = feet(map).filter(mark => mark.loose === 'sea')
  assert.ok(trees.length > 100 && crests.length > 20)
  assert.ok(trees.every(({ x, y }) => inside(land, x, y)))
  assert.ok(crests.every(({ x, y }) => !inside(land, x, y)))
})

test('strewn drawings make room for what is placed, which stays where it was put', () => {
  const wood = forest(square(0, 0, 12)), stream = river([[-1, 6], [6, 5], [13, 7]], { width: [6, 6] })
  const town = place(atlas.town, 6, 10, 'Ferrow'), lone = tree(6, 5, 0.9)
  const map = together(wood, stream, town, lone, label('Thornwold', [6, 2.5], { kind: 'wood' }))
  const left = feet(map)
  assert.ok(left.length > 100 && left.length < wood.marks.length)
  assert.ok(left.every(({ x, y }) => nearest(stream.course, [x, y])[2] > 0.06))
  const [box] = town.clear
  assert.ok(!left.some(({ x, y }) => x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h))
  // The lone tree stands in the river because it was put there.
  for (const mark of [...town.marks, ...lone.marks]) assert.ok(settled(map).includes(mark))
})

test('nothing is left half hidden by a name or an arrow', () => {
  const wood = forest([[0, 0], [12, 0], [12, 5], [0, 5]])
  for (const over of [label('Vaunt', [6, 2.6], { kind: 'region' }), pointer(8, 2.6), pointer(4, 2.6, 180)]) {
    // No tree crosses the middle of the row, on a letter or between two.
    const xs = over.clear.map(({ x }) => x), middle = over.clear[0].y, trees = feet(together(wood, over))
    assert.ok(trees.length > 60 && !trees.some(({ x, y, h }) => x > Math.min(...xs) && x < Math.max(...xs) && y > middle && y - h < middle))
  }
  // A range keeps its high peaks, whichever way it and its name run.
  const high = marks => marks.filter(({ h }) => h > 1.5).length
  for (const spine of [[[1, 3], [5, 2.6], [9, 3.2]], [[1, 4.6], [5, 2.8], [9, 1.6]], [[1, 2], [5, 4], [9, 2.2]], [[4, 1], [4.6, 5], [4, 9]], [[2, 8], [4, 5], [8, 1]]]) {
    const peaks = range(spine, { seed: 3 })
    assert.ok(high(peaks.marks) > 4)
    assert.ok(high(settled(together(peaks, label('The Grey Teeth', spine, { kind: 'range' })))) >= high(peaks.marks) * 0.85, `range along ${spine.join(' ')}`)
  }
})

test('an islet of a few corners is no box, and the pools between islets have no shores', () => {
  const pools = path => path.split('M').slice(1).map(run => run.split('L').map(p => p.split(' ').map(n => parseFloat(n) / 50))).filter(run => {
    const [[x, y], [u, v]] = [run[0], run.at(-1)]
    return run.length > 3 && Math.hypot(x - u, y - v) < 0.1 && course(run).length < 5
  })
  for (let i = 0; i < 12; i++) {
    const [x, y, size] = [i * 5.3, i * 2.1, 0.8 + i * 0.2], isle = coast(square(x, y, size)), [left, top, right, bottom] = bounds(isle)
    assert.ok(inside(isle, x + size / 2, y + size / 2))
    const corners = [[left, top], [right, top], [right, bottom], [left, bottom]].map(corner => nearest([...isle, isle[0]], corner)[2])
    assert.ok(corners.reduce((sum, off) => sum + off) / 4 > size * 0.12, `islet ${i}`)
    const { sea: lines } = sea([square(1, 1, 3), square(6, 1, 3), square(3.5, 4.6 + i * 0.1, 3)])
    assert.deepEqual([...lines.matchAll(/ d="([^"]+)"/g)].flatMap(([, path]) => pools(path)), [], `pools ${i}`)
  }
})

test('what is flat on the land ends at the shore, and furrows at the hedge', () => {
  const shore = sea([square(-2, -2, 8)], { tint: 'woad' }), stream = river([[1, 3], [4, 3.4], [9, 3]])
  const svg = chart({ cols: 12, rows: 6, parts: [stream, shore, label('Ferrow', [6, 2])] })
  assert.ok(stream.ground && svg.includes(`-land)">${stream.ground}`))
  // The ink breaks off for a name, but the colour under it does not.
  assert.ok(svg.indexOf(shore.shoals) > 0 && svg.indexOf(shore.shoals) < svg.indexOf('<g mask='))
  const [hedges, furrows] = [...atlas.fields([[1, 1], [6.8, 0.8], [7, 4], [1.2, 4.2]]).ground.matchAll(/ d="([^"]+)"/g)].map(([, path]) => path.split('M').slice(1).map(run => run.match(/[\d.]+/g).map(Number)))
  const plots = hedges.map(list => list.flatMap((n, i) => (i % 2 ? [] : [[n, list[i + 1]]])))
  assert.ok(plots.length > 8 && furrows.length > 60)
  // A stroke starts on one side of its line, goes round its tip and ends on the other.
  for (const [x, y, , , u, v, , , s, t] of furrows) assert.ok(plots.some(plot => inside(plot, (x + s) / 2, (y + t) / 2) && inside(plot, u, v)))
})

test('a new part leaves the rest of the map as it was', () => {
  const before = [forest(square(0, 0, 6)), range([[1, 9], [8, 9.6]])]
  const after = [forest(square(20, 0, 6)), ...before, road([[20, 12], [28, 12]])]
  const kept = new Set(settled(together(after)).map(mark => mark.svg))
  assert.ok(settled(together(before)).every(mark => kept.has(mark.svg)))
  // Redrawing the outline of a wood doesn't move the trees it still holds.
  const inner = square(1.5, 1.5, 3), standing = area => forest(area).marks.filter(({ x, y }) => inside(inner, x, y)).map(({ svg }) => svg)
  assert.deepEqual(standing(square(0, 0, 9)), standing(square(0, 0, 6)))
})

test('a tributary ends in the river it joins, and a bridge stands where a road crosses', () => {
  const main = river([[0, 0], [6, 2], [12, 1]]), beck = river([[5, 8], [6, 5], [7, 1.6]], { into: main })
  const mouth = beck.course.at(-1)
  assert.ok(nearest(main.course, mouth)[2] < 0.01 && beck.breadth(mouth) < main.breadth(mouth))
  assert.deepEqual(river([[5, 8], [6, 5], [7, 1.6]], { into: main.course }).course.at(-1), mouth)
  const way = road([[3, -3], [3.4, 1], [3, 6]]), [x, y, heading] = crossing(way.course, main.course)
  assert.ok(nearest(way.course, [x, y])[2] < 0.01 && nearest(main.course, [x, y])[2] < 0.01)
  assert.ok(heading > 45 && heading < 135)
  assert.throws(() => crossing(road([[0, 20], [5, 20]]).course, main.course), /do not cross/)
})

test('a worn line never crosses itself, and is the same drawn from either end', () => {
  const crosses = (line, closed) => { for (let i = 0; i < line.length - 2; i++) if (atlas.meeting(line.slice(i, i + 2), [...line.slice(i + 2), ...(closed && i ? line.slice(0, 1) : [])])) return true }
  const corners = seed => Array.from({ length: 7 }, (_, i) => { const r = 2 + ((seed * 7 + i * 13) % 10) / 3; return [10 + Math.cos(i * 0.8976) * r, 10 + Math.sin(i * 0.8976) * r] })
  for (let seed = 1; seed <= 12; seed++) {
    assert.ok(!crosses(atlas.coast(corners(seed), { rough: 1, seed }), true), `coast ${seed}`)
    assert.ok(!crosses(river([[0, 0], [4, 3], [7, 2], [12, 6]], { wander: 1, seed }).course), `river ${seed}`)
    const line = [[0, 0], [3, 1], [6, -1], [9, 2]], worn = list => atlas.ragged(list, { rough: 0.9, seed }).flat().map(n => n.toFixed(6))
    assert.deepEqual(atlas.ragged([...line].reverse(), { rough: 0.9, seed }).reverse().flat().map(n => n.toFixed(6)), worn(line))
  }
  // A road that was drawn in a loop goes round it.
  assert.ok(crosses(road([[0, 0], [6, 0], [8, 3], [5, 5], [3, 3], [4, -3]]).course))
})

test('a river keeps out of its own name, and has no thorns', () => {
  const list = [[0, 0], [4, 3], [6, 2], [11, 6], [10, 11]]
  for (let seed = 1; seed <= 24; seed++) {
    const { course: line } = river(list, { wander: 1, seed })
    // Above it, on another stretch, hung below it, and spread out along it.
    for (const set of [{ at: 0.2 }, { at: 0.7 }, { at: 0.4, lift: -1.1 }, { spread: 0.8 }]) {
      for (const { x, y, r } of label('Sedgewater', line, { kind: 'water', ...set }).clear) assert.ok(nearest(line, [x, y])[2] > r, `river ${seed}, ${JSON.stringify(set)}`)
    }
    // No bend turns straight back on itself, which would be drawn as a spike.
    const way = course(river(list, { seed }).course)
    for (let s = 0.2; s < way.length - 0.2; s += 0.05) {
      const [[ax, ay], [bx, by], [cx, cy]] = [way.at(s - 0.18), way.at(s), way.at(s + 0.18)]
      assert.ok(((bx - ax) * (cx - bx) + (by - ay) * (cy - by)) / (Math.hypot(bx - ax, by - ay) * Math.hypot(cx - bx, cy - by)) > -0.5, `river ${seed} at ${s}`)
    }
  }
  // Whichever way a river flows, `at` counts from where its line begins.
  const [first] = label('Oss', [[10, 0], [0, 0.4]], { kind: 'water', at: 0.2 }).clear
  assert.ok(first.x > 7 && first.x < 8)
})

test('names are measured in the hand they are lettered in', () => {
  // As Chromium has them, without kerning.
  for (const [words, face, wide] of [
    ['Hallowfold', { font: 'hand' }, 4.8374], ['Hallowfold', { font: 'hand', italic: true }, 4.9272],
    ['Harrowmark', { font: 'uncial' }, 7.541], ['Three Coppers', { font: 'title' }, 5.12],
  ]) assert.ok(Math.abs(measure(words, { size: 1, ...face }) - wide) < 0.001, words)
  assert.equal(letters('woods &amp; lanes').length, 13)
  // Spread along a worn line, they begin and end with it.
  const march = atlas.border([[0, 0], [6, 3], [12, 1], [18, 4]], { rough: 0.6 }).course, along = label('The Long March', march, { kind: 'region', spread: 1 }).clear
  for (const end of [march[0], march.at(-1)]) assert.ok(along.some(({ x, y }) => Math.hypot(x - end[0], y - end[1]) < 0.5))
  // The spaces between them are even round a bend, and they never touch.
  const words = 'HARROWMARK', wide = letters(words).map(one => one.width * 0.56)
  const spaces = line => { const at = label(words, line, { kind: 'range', spread: 0.9 }).clear.filter(room => !room.between); return wide.slice(1).map((w, i) => Math.hypot(at[i + 1].x - at[i].x, at[i + 1].y - at[i].y) - (w + wide[i]) / 2) }
  const bent = spaces([[0, 0], [4, 1], [6, 5], [6, 10]])
  assert.ok(Math.max(...bent) < Math.min(...bent) * 1.3)
  assert.ok(spaces([[0, 0], [1.5, 0.6], [3, 0]]).every(space => space > 0))
  // Letters follow a line at its own spacing, and never upside down.
  const turns = String(label('Hallow', [[8, 0], [0, 0.2]], { kind: 'water' })).match(/rotate="([^"]+)"/)[1].split(' ').map(Number)
  assert.ok(turns.length === 6 && turns.every(turn => Math.abs(turn) < 20))
})

test('soundings count from the shore, and high ground shows its levels', () => {
  const depth = soundings([square(0, 0, 6)], 3)
  assert.ok(Math.abs(reading(depth, 8, 3) - 2) < 0.05)
  assert.ok(Math.abs(reading(depth, 3, 3) + 3) < 0.05)
  const [line, ...others] = atlas.isolines(depth, 1)
  assert.equal(others.length, 0)
  assert.deepEqual(line[0], line.at(-1))
  assert.ok(line.every(([x, y]) => Math.abs(reading(depth, x, y) - 1) < 0.01))
  assert.ok(Math.abs(course(line).length - (24 + Math.PI * 2)) < 0.3)
})

test('clashes lists what overlaps and what runs off the map', () => {
  const field = [0, 0, 12, 8]
  assert.deepEqual(clashes([label('Ferrow', [3, 3]), label('Withy End', [8, 6])], field), [])
  assert.match(clashes([label('Ferrow', [3, 3]), label('Withy End', [3.4, 3.1])], field).join(), /"Ferrow" and "Withy End" are in each other's way/)
  assert.match(clashes([label('Ferrow', [11.8, 3])], field).join(), /^"Ferrow" runs off the map: 0\.\d too far right$/)
  assert.match(clashes([sea([square(-1, -1, 6)]), label('Ferrow', [5, 3])], field).join(), /^"Ferrow" runs over the shore at [\d.]+, [\d.]+$/)
  // A place is not in the way of its own name, nor an arrow of its words.
  assert.deepEqual(clashes([place(atlas.keep, 5, 4, 'Harrowgate', { side: 's', gap: -0.3 }), pointer(8, 6, 0, { words: 'To the Salt Stair' })], field), [])
})

test('grids and scaled frames require positive finite spacing in cells', () => {
  const field = [1, 1, 5, 5]
  for (const draw of [
    every => atlas.squares(field, { every }),
    every => atlas.frame(field, { kind: 'scaled', every }),
    every => atlas.frame(field, { kind: 'scaled', round: true, every }),
  ]) {
    for (const every of [NaN, Infinity, -Infinity, 0, -1, '2', null]) {
      assert.throws(() => draw(every), { name: 'RangeError', message: /every/ })
    }
    assert.match(String(draw(0.5)), /<path /)
  }
})

test('unknown kinds are refused by name', () => {
  for (const draw of [
    kind => tree(0, 0, 1, { kind }), kind => road([[0, 0], [4, 0]], { kind }), kind => atlas.border([[0, 0], [4, 0]], { kind }),
    kind => label('Ferrow', [0, 0], { kind }), kind => atlas.frame([0, 0, 4, 4], { kind }), kind => atlas.panel(0, 0, 4, 2, { kind }),
  ]) assert.throws(() => draw('gibbet'), /no such [\w ]+ as gibbet: choose from \w+, /)
  assert.throws(() => atlas.runes('page 9', [0, 0]), /no rune for 9/)
})

test('parts can share a drawing, and a chart repeats itself', () => {
  for (const { name, body } of Object.values(samples()).flat().filter(item => item.style === 'atlas' && item.body)) {
    assert.doesNotMatch(body, /\sid=|url\(#/, name)
  }
  const { cols, rows, parts, ...rest } = charts.handout()
  const svg = chart({ cols, rows, parts, ...rest })
  assert.equal(chart(charts.handout()), svg)
  // The same parts in another order come to the same standing things.
  const stands = list => settled(together(list)).map(mark => mark.svg).sort()
  assert.deepEqual(stands([...parts].reverse()), stands(parts))
  // Only the faces it is lettered in are embedded.
  assert.match(svg, /@font-face\{font-family:'Fondamento'/)
  assert.doesNotMatch(svg, /@font-face\{font-family:'(?:Fell|Pirata)/)
})

test('nothing on the example maps is in the way of anything else', () => {
  for (const [name, map] of Object.entries(charts)) {
    const { cols, rows, parts, inset, frame, round } = map()
    assert.deepEqual(clashes(parts, frame === false || round ? [0, 0, cols, rows] : fieldOf(cols, rows, inset)), [], name)
  }
})

test('the Wendmark example fits its field and draws the whole map', async () => {
  const { conflicts, svg } = await import('../examples/wendmark.mjs')
  assert.deepEqual(conflicts, [])
  assert.match(svg, /^<svg [^>]*width="1300" height="800"/)
})

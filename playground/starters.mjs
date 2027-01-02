// What a new map can begin with: pieces like those that one draws oneself, so that every
// one of them can be moved, changed and taken away again. They are laid out for the size
// of the map.
import { add, create, drawn, untouched } from './edit.mjs'
import { openings } from './dungeon.mjs'

const grounds = { woodland: 'Woodland', pinewood: 'Pinewood', tundra: 'Tundra', jungle: 'Jungle', swamp: 'Swamp', savanna: 'Savanna', volcanic: 'Volcanic' }
export const biomes = { ...grounds, grass: 'Grass', earth: 'Earth', sand: 'Sand', crag: 'Bare rock', sea: 'Sea' }
// Things only grow where a biome says what grows.
export const grows = biome => biome in grounds
export const starts = {
  field: { none: 'Empty ground', woods: 'Woods', clearing: 'Clearing' },
  plan: { none: 'Empty sheet', vault: 'A few rooms' },
  town: { none: 'Empty ground', village: 'Village', walled: 'Walled town' },
  chart: { none: 'Empty sheet', island: 'Island', shore: 'Coast' },
}

const dungeon = {
  vault(cols, rows) {
    const x = Math.max(2, Math.floor(cols / 2) - 11), y = Math.max(2, Math.floor(rows / 2) - 7), at = (plan, u, v, w, h, more) => ({ tool: plan, plan, cells: [x + u, y + v, w, h], ...more })
    const list = [
      at('room', 0, 1, 7, 5, { name: 'Guard room' }), at('room', 12, 0, 8, 7, { name: 'Hall' }), at('round', 14, 9, 5, 5, { round: true }), at('room', 1, 9, 6, 5, { name: 'Store' }),
      at('corridor', 7, 3, 5, 1), at('corridor', 3, 6, 1, 3), at('corridor', 16, 7, 1, 2), at('stairs', 4, 1, 3, 2, { way: 'N' }),
    ]
    for (const [index, one] of [...list.entries()]) if (one.plan === 'corridor') list.push(...openings(list, index, cols, rows))
    const put = (name, u, v) => create('plan', name, x + u, y + v, 1)
    return [...list, put('column', 14, 2), put('column', 18, 2), put('column', 14, 5), put('column', 18, 5), put('statue', 16.5, 11.5), put('crate', 1.8, 14.2), put('barrel', 2.7, 14.4), put('chest', 6.2, 13.2)]
  },
}
const town = {
  village(cols, rows) {
    const at = (x, y) => [x * cols, y * rows], line = (name, points, more) => ({ ...drawn('town', name, points.map(p => at(...p)), 1), ...more })
    return [
      line('river', [[0.8, -0.05], [0.74, 0.3], [0.8, 0.62], [0.72, 1.05]]),
      line('street', [[-0.05, 0.56], [0.25, 0.5], [0.5, 0.54], [0.78, 0.5], [1.05, 0.56]]), line('street', [[0.42, 0.52], [0.38, 0.25], [0.44, -0.05]], { width: 0.45 }),
      line('village', [[0.12, 0.14], [0.64, 0.12], [0.68, 0.84], [0.14, 0.88]]),
      line('copse', [[0.86, 0.1], [0.97, 0.08], [0.97, 0.38], [0.88, 0.4]]), create('town', 'windmill', 0.9 * cols, 0.78 * rows, 1),
    ]
  },
  walled(cols, rows) {
    const k = Math.min(cols * 0.38, rows * 0.4), cx = cols / 2, cy = rows / 2, around = (reach, n) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2, far = reach * (1 + 0.06 * Math.sin(i * 2.4)); return [cx + Math.cos(a) * far * 1.12, cy + Math.sin(a) * far] })
    const line = (name, points, more) => ({ ...drawn('town', name, points, 1), ...more })
    return [
      line('street', [[-1, cy + 1], [cx - k, cy + 0.3], [cx, cy], [cx + k, cy - 0.4], [cols + 1, cy - 1]], { laid: 'cobbles' }), line('street', [[cx, cy], [cx - 0.5, cy + k], [cx + 0.5, rows + 1]], { laid: 'cobbles' }),
      line('plaza', [[cx - 1.8, cy - 1.6], [cx + 1.8, cy - 1.7], [cx + 1.9, cy + 1.1], [cx - 1.7, cy + 1.2]], { stalls: true }),
      create('town', 'temple', cx, cy - 3.5, 1),
      line('district', around(k - 0.6, 12), { edges: false }), line('ramparts', around(k, 10)),
    ]
  },
}
const region = {
  island(cols, rows) {
    const at = (x, y) => [x * cols, y * rows], line = (name, points, more) => ({ ...drawn('chart', name, points.map(p => at(...p)), 1), ...more }), put = (tool, x, y, more) => ({ ...create('chart', tool, ...at(x, y), 1), ...more })
    return [
      line('land', [[0.16, 0.4], [0.28, 0.2], [0.5, 0.14], [0.72, 0.2], [0.84, 0.42], [0.8, 0.68], [0.62, 0.84], [0.4, 0.82], [0.22, 0.68]]),
      line('range', [[0.34, 0.32], [0.5, 0.28], [0.64, 0.34]]), line('river', [[0.52, 0.34], [0.5, 0.5], [0.56, 0.64], [0.58, 0.86]]),
      line('forest', [[0.64, 0.44], [0.78, 0.42], [0.76, 0.6], [0.66, 0.62]]), put('town', 0.44, 0.66, { name: 'Landfall' }), put('serpent', 0.1, 0.84), put('rose', 0.91, 0.18),
    ]
  },
  shore(cols, rows) {
    const at = (x, y) => [x * cols, y * rows], line = (name, points, more) => ({ ...drawn('chart', name, points.map(p => at(...p)), 1), ...more }), put = (tool, x, y, more) => ({ ...create('chart', tool, ...at(x, y), 1), ...more })
    return [
      line('land', [[-0.1, -0.1], [1.1, -0.1], [1.1, 0.5], [0.86, 0.6], [0.7, 0.56], [0.5, 0.7], [0.3, 0.66], [0.14, 0.78], [-0.1, 0.74]]),
      line('range', [[0.1, 0.2], [0.3, 0.16], [0.5, 0.22], [0.7, 0.16]]), line('river', [[0.44, 0.24], [0.48, 0.4], [0.44, 0.54], [0.5, 0.72]]),
      line('forest', [[0.66, 0.32], [0.88, 0.3], [0.86, 0.46], [0.7, 0.46]]), put('city', 0.54, 0.6, { name: 'Port' }), put('village', 0.22, 0.48), put('ship', 0.72, 0.8), put('rose', 0.1, 0.9),
    ]
  },
}
export function started(medium, start, cols, rows) {
  const make = { plan: dungeon, town, chart: region }[medium]?.[start]
  return make ? add(untouched(), ...make(cols, rows).filter(Boolean)) : untouched()
}

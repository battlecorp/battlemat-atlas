// Each caption names the function that drew the sample. Render fragments in
// isolation so that filters, gradients and clip IDs stay local to a drawing.
import * as library from '@battlecorp/battlemat-atlas'

// The samples can also be drawn with a library that keeps an account of what it is asked.
let { atlas, core, ink, paint, rng, town } = library, { floorPlan, outlines, wallPieces } = ink
const p = (name, ...args) => ({ style: 'paint', name, body: paint[name](...args) })
const i = (name, ...args) => ({ style: 'ink', name, body: ink[name](...args) })
// A part of a map of lands is drawn as it would stand alone. Those that belong
// on the water have it round them.
const a = (name, ...args) => part(name, atlas[name](...args))
const part = (name, ...parts) => ({ style: 'atlas', name, body: parts.join('') })
// Something in a town, whether it is a part or a piece of SVG.
const t = (name, ...args) => ({ style: 'town', name, body: String(town[name](...args)) })
const both = (name, ...parts) => ({ style: 'town', name, body: String(atlas.together(parts)) })
const afloat = sample => ({ ...sample, afloat: true })
const variant = (sample, detail) => ({ ...sample, detail })
const map = (name, svg, style = 'paint') => ({ name, svg, style })

// Small, real floor plans show the difference between a wall, an open span
// and the various doors. The optional crop is in cells.
function planSample(name, build, crop) {
  const draft = floorPlan(14, 10)
  build(draft)
  const plan = draft.finish()
  const shapes = outlines(plan)
  function margins() {
    if (name !== 'wallPieces') return ''
    return wallPieces(plan, shapes).map(({ start, end, kind }) =>
      ink.line([[start.x, start.y], [end.x, end.y]], { ink: kind === 'door' ? '#387a66' : '#ba3a22', w: 5, waver: 0 })
    ).join('')
  }
  const svg = ink.sheet({ plan, shapes, labels: { grotto: [5, 5] }, margins })
  return { ...map(name, svg, 'ink'), crop: crop?.map(n => n * ink.CELL) }
}

function doorway(kind, length = 2) {
  return planSample(kind, d => {
    d.room('north', 1, 'North', 'A', [[2, 2, 10, 3]])
    d.room('south', 2, 'South', 'A', [[2, 5, 10, 3]])
    d[kind]('h', 6, 5, length)
  }, [6 + length / 2 - 2.5, 3.5, 5, 3])
}

function ravine(d, bridge) {
  d.room('west', 1, 'West', 'A', [[2, 2, 3, 6]])
  d.room('east', 2, 'East', 'A', [[9, 2, 3, 6]])
  if (bridge) {
    d.bridge('crossing', 3, 'Bridge', 'A', [5, 4, 4, 2])
    d.arch('v', 5, 4, 2)
    d.arch('v', 9, 4, 2)
  }
  d.chasm('rift', 'Rift', 'A', { 2: [5, 8], 3: [5, 8], 4: [5, 8], 5: [5, 8], 6: [5, 8], 7: [5, 8] })
}

function hall(d, options) {
  d.room('hall', 1, 'Hall', 'A', [[2, 2, 10, 6]], options)
}

export function samples(given = library) {
  ({ atlas, core, ink, paint, rng, town } = given);
  ({ floorPlan, outlines, wallPieces } = ink)
  // Reset the random stream for each specimen so that inserting an example
  // doesn't change the appearance of everything that follows.
  const r = () => rng(17)
  const bank = [[0, 1], [0.7, 0], [2.1, 0.2], [3.3, 1], [2.2, 1.6], [0.6, 1.8]]
  const path = [[0, 1.7], [1.3, 1.2], [2, 1.4], [3.9, 0.2]]
  const paper = ink.paper(360, 216)
  return ink.withSheet(() => ({
    maps: [
      ...Object.keys(paint.GROUNDS).map(ground =>
        variant(map('fieldMap', paint.fieldMap({ cols: 6, rows: 4, ground })), ground)),
      map('stoneMap', paint.stoneMap({ plan: paint.floorPlan(10, 7, [[1, 1, 5, 5], [6, 2, 3, 3]]), lights: [[2, 2, 3]] })),
      map('boardsMap', paint.boardsMap({ cols: 10, rows: 7, room: [1, 1, 8, 5], windows: [[2, 1, 2, false]] })),
      planSample('sheet', d => {
        d.room('a', 1, 'Hall', 'A', [[2, 2, 5, 6]])
        d.round('b', 2, 'Well', 'A', 10, 5, 3)
        d.door('v', 7, 4, 2)
      }),
      map('paper', `<svg viewBox="0 0 360 216"><defs>${ink.paperDefs()}</defs>${paper.under}${paper.over}</svg>`, 'ink'),
    ],
    terrain: [
      variant(p('tree', 0, 0, 1.45, r()), 'broadleaf'), variant(p('tree', 0, 0, 1.45, r(), { hue: 27 }), 'hue 27'),
      p('pine', 0, 0, 1.4, r()), p('stump', 0, 0),
      p('logSeat', 0, 0, -17, 1.6), p('reeds', 0, 0, r(), 10), p('flowers', 0, 0, 0.34, r(), '#ffd557'),
      p('flowerPatch', 0, 0, 22, rng(3), '#f8d6fa'),
      p('boulder', 0, 0, 1, r()), p('rubble', 0, 0, r(), 12, 0.5), p('snow', 0, 0, 1.2, 0.7, r()),
      map('cliff', paint.svg(7, 5, paint.cliff([[2, 0], [3, 2], [2, 5]], 7, 5, r()))),
      map('road', paint.svg(4, 2.5, paint.road(path, 0.9, r()))), p('stream', path, 0.42),
      p('water', bank, r(), { pads: 7, rushes: 3, rocks: 2 }), i('water', bank, 7, { density: 1.8 }),
      i('pool', 0, 0, 1.6, 1), i('rubble', 0, 0, 0.9, 22, 9, { dark: true }),
      i('mushroom', 0, 0, 0.6), i('mushrooms', 0, 0, 1, 0.65, 10),
      i('dripstone', 0, 0, 1, 13), i('crystal', 0, 0, 0.5), p('nest', 0, 0, 1.45, r()), p('feather', 0, 0, 48),
    ],
    walls: [
      p('masonry', 0, 0, 3, 1.6, r()), p('rampart', 0, 0, 4, 1.8, r()), p('tower', 0, 0, 3.5, 3.5, r()), p('pennant', 0, 0),
      p('cobbles', 0, 0, 2.6, 1.5, r()), p('stairs', 0, 0, 3, 2, 'e'),
      variant(p('door', 0, 0, false), 'single'), variant(p('door', 0, 0, false, 2), 'double'),
      p('secretDoor', 0, 0), p('ironDoor', 0, 0, 0, -25),
      variant(doorway('door', 1), 'single'), variant(doorway('door'), 'double'),
      doorway('arch'), doorway('gate'), doorway('secret'), doorway('vault'),
    ],
    plans: [
      planSample('room', d => d.room('a', 1, 'Hall', 'A', [[2, 2, 6, 6], [8, 5, 4, 3]])),
      planSample('round', d => d.round('a', 1, 'Well', 'A', 7, 5, 3)),
      planSample('corridor', d => d.corridor('a', [[2, 2, 2, 6], [4, 6, 6, 2], [10, 2, 2, 6]])),
      planSample('cave', d => d.cave('grotto', 1, 'Grotto', 'A', [{ e: [5, 5, 3, 3] }, { e: [9, 6, 3, 2] }])),
      planSample('chasm', d => ravine(d, false)), planSample('bridge', d => ravine(d, true)),
      planSample('stairs', d => hall(d, { stairs: [[4, 3, 6, 4, 'E']] })),
      planSample('chute', d => hall(d, { chute: [[5, 2, 4, 6]] })),
      planSample('wallPieces', d => {
        d.room('a', 1, 'Hall', 'A', [[2, 2, 5, 6]])
        d.room('b', 2, 'Cell', 'A', [[7, 2, 5, 6]])
        d.door('v', 7, 4, 2)
      }),
      i('grate', 0, 0, 2.4, 1.5), i('dais', 0, 0, 2.6, 1.6, 3), i('chain', [0, 0], [2.5, -0.7]),
    ],
    furniture: [
      p('table', 0, 0, 2.4, 1.3), p('roundTable', 0, 0), p('bench', 0, 0, 2.1, 0.65), p('stool', 0, 0),
      p('chair', 0, 0, 24), p('bookshelf', 0, 0, 2.2, 0.7, r()), p('shelf', 0, 0, 2.3, 0.7, r()), p('rug', 0, 0, 4, 2.5),
      i('table', 0, 0, 2.4, 1.3), i('bench', 0, 0, 2, 0.6), i('desk', 0, 0), i('bed', 0, 0, 2, 1),
      i('shelf', 0, 0, 2.3, 0.65), i('pillar', 0, 0), i('post', 0, 0), p('pillar', 0, 0),
    ],
    supplies: [
      p('crate', 0, 0, 0.8, -12), p('barrel', 0, 0), p('keg', 0, 0, 10), p('sack', 0, 0, -18),
      i('crate', 0, 0, 0.7, -8), i('barrel', 0, 0), i('sack', 0, 0), i('chest', 0, 0),
      p('chest', 0, 0), variant(p('chest', 0, 0, 0, { open: true }), 'open'), p('haybale', 0, 0, -15, r()), i('straw', 0, 0),
      p('cart', 0, 0, 65, r()), p('trough', 0, 0, 2.2, 1), p('bucket', 0, 0), p('well', 0, 0, r()),
      p('signpost', 0, 0), i('placard', 0, 0), i('tent', 0, 0, 2.1, 1.3), i('boat', 0, 0, -16),
    ],
    training: [
      p('sword', 0, 0, 55), p('spear', 0, 0, 65), p('shield', 0, 0), p('helmet', 0, 0, 18),
      p('weaponRack', 0, 0, 2.6, r()), p('dummy', 0, 0, 15, r()), p('archeryTarget', 0, 0, r()),
      p('ropeRing', 0, 0, 1.5, r()),
      map('stands', paint.fieldMap({ cols: 20, rows: 13, ground: 'sand', body: paint.stands({
        cols: 20, rows: 13, cx: 10, cy: 6.5, rx: 7, ry: 4, r: r(), gates: [[0, 6, 3, 1], [17, 6, 3, 1]],
      }) })),
    ],
    hearth: [
      p('campfire', 0, 0, r()), variant(p('campfire', 0, 0, r(), { lit: true }), 'lit'),
      p('brazier', 0, 0), p('fireplace', 0, 0, 1.7, 2.8, r()),
      i('fire', 0, 0), p('glow', 0, 0), p('candle', 0, 0), p('cat', 0, 0, -15),
      p('mug', 0, 0), p('dish', 0, 0), p('bottle', 0, 0), p('urn', 0, 0),
    ],
    dungeon: [
      p('altar', 0, 0, 2, 1), p('statue', 0, 0), p('sarcophagus', 0, 0, 2, 1, { ajar: 12 }), p('pedestal', 0, 0),
      i('altar', 0, 0, 1.8, 1), i('statue', 0, 0), i('coffin', 0, 0, 1, 2, 90), i('niches', 0, 3, 0),
      p('cobweb', 0, 0, 1, 1), p('cocoon', 0, 0, 52), p('skull', 0, 0), p('bones', 0, 0, r(), 6),
      i('web', 0, 0, 1), i('cocoon', 0, 0, 28), i('skullMark', 0, 0), i('bones', 0, 0, 7),
      i('bone', 0, 0, 0.55, 19), i('coins', 0, 0, 0.9, 0.56, 48), p('coins', 0, 0, 0.5, r()), p('gem', 0, 0),
      i('hoard', 0, 0, 1.25, 0.82), i('scales', 0, 0), i('papers', 0, 0, 8), i('skull', 0, 0, 1.5),
    ],
    marks: [
      p('plate', 0, 0), p('outline', 0, 0, 2, 1.2), p('label', 0, 0, 'GATE'), p('banner', 'Greenhorn Keep', 9),
      i('compass', 0, 0), i('notes', [{ x: 0, y: 0, words: 'To the abbey' }]), i('text', 0, 0, 'Caverns', { font: 'title' }),
      p('dot', 0, 0, 16, 'fill="#f8dfa6" stroke="#432c24" stroke-width="2"'),
      p('at', 0, 0, 30, paint.sword(0, 0)),
      { style: 'paint', name: 'curve', body: `<path d="${paint.curve(paint.inPx(path))}" stroke="#fff2cc" stroke-width="6" fill="none"/>` },
      { style: 'ink', name: 'path', body: `<path d="${ink.path(path)}" stroke="${ink.INK}" stroke-width="3" fill="none"/>` },
      i('line', path, { dash: '9 6' }), i('poly', bank, { fill: ink.FLOOR }), i('rect', 0, 0, 2, 1, { turn: 12 }),
      i('circle', 0, 0, 0.8, { rough: 0.1 }), i('arc', 0, 0, 0.9, Math.PI, ink.TAU),
      i('blot', 0, 0, 0.3, { squash: 0.55, turn: 24 }), i('group', ink.crate(0, 0) + ink.barrel(1.1, 0.3)),
      { style: 'ink', name: 'quill', body: `<path d="${ink.quill(path, [0.6, 9, 2, 0.4])}" fill="${ink.INK}"/>` },
      { style: 'ink', name: 'flick', body: `<path d="${[0, 1, 2, 3, 4].map(n => ink.flick([n * 0.5, 0], [n * 0.5 + 0.3, 0.9], 6, (n - 2) * 0.12)).join('')}" fill="${ink.INK}"/>` },
    ],
    ...wilds(),
    ...sets(),
    ...heights(),
    ...ships(), ...indoors(),
    ...lands(),
    ...towns(),
  }))
}

// Wild country in Paint. One clearing is drawn six times, to show what lying on it
// changes and what it leaves alone.
function wilds() {
  const { blob, box, clearingOf } = core, r = () => rng(17)
  const run = [[0, 1.4], [1.4, 0.9], [2.8, 1.3], [4.4, 0.6]], patch = blob(0, 0, 2, 1.3, { seed: 2 }), brook = paint.stream(run, 0.9)
  const field = (name, body, ground, cols = 7, rows = 4.6) => map(name, paint.fieldMap({ cols, rows, ground, body, vignette: false })), moved = points => points.map(([x, y]) => [x + 1.3, y + 1.3])
  return {
    'wild-trees': [
      ...['oak', 'birch', 'willow', 'fir', 'palm', 'mangrove', 'acacia', 'dead'].map(kind => variant(p('tree', 0, 0, 1.4, r(), { kind }), kind)),
      variant(p('tree', 0, 0, 1.4, r(), { kind: 'birch', hue: 44 }), 'birch, hue 44'), p('fallenTree', 0, 0, -14, 4, r()), p('roots', 0, 0, 1.3, r()), p('fern', 0, 0, 0.6, r()),
    ],
    'wild-waters': [
      field('rapids', paint.stream(moved(run), 1.1) + paint.rapids(moved(run), 1.1, r())), p('waterfall', 0, 0, 0, 1.8, r()), field('shallows', paint.water(moved(blob(2.2, 0.9, 2.6, 1.6)), r()) + paint.shallows(moved(blob(3, 1.2, 1.3, 0.9)), r())),
      { style: 'paint', name: 'steppingStones', body: brook + paint.steppingStones([[2, -0.4], [2.3, 2.4]], r()) }, { style: 'paint', name: 'footbridge', body: brook + paint.footbridge([2, -0.2], [2.3, 2.2], r()) },
      variant(p('footbridge', [0, 0], [4, 0.4], r(), { ropes: true, missing: 0.08 }), 'ropes'), field('lava', paint.lava(moved(run), 0.9, r()), 'volcanic'), variant(field('lava', paint.lava(moved(blob(2.2, 0.9, 1.9, 1.1)), 1, r(), { pool: true }), 'volcanic'), 'pool'),
    ],
    'wild-rocks': [
      field('ledge', paint.ledge([[-0.4, 1.6], [2, 1.2], [4.6, 2], [7.4, 1.4]], r()), 'crag'), variant(field('ledge', paint.ledge([[-0.4, 3], [2, 3.4], [4.6, 2.8], [7.4, 3.2]], r(), { side: -1, drop: 1.1 }), 'crag'), 'side -1, drop 1.1'),
      field('ravine', paint.ravine([[-0.5, 1.6], [2.4, 2.2], [5, 1.8], [6.4, 2.8, 0]], 1.9, r()), 'crag'), variant(field('ravine', paint.ravine([[-0.5, 1.8], [2.4, 2.4], [5, 2], [7.5, 2.8]], 2.1, r(), { floor: 'water' }), 'crag'), 'water'),
      field('fissure', paint.fissure([[1, 0.8], [2.8, 2.2], [4.4, 1.8], [6, 3.6]], 0.26, r()), 'crag'), variant(field('fissure', paint.fissure([[1, 0.8], [2.8, 2.2], [4.4, 1.8], [6, 3.6]], 0.26, r(), { glow: '#ff7a1a' }), 'volcanic'), 'glow'),
      p('scree', blob(0, 0, 2.2, 1.4), r()), p('caveMouth', 0, 0, 0, 1.4, r()),
    ],
    'wild-cover': [
      p('leaves', patch, r()), p('moss', patch, r()), p('brambles', patch, r()), ...[['dry', 0], ['wet', 0.9]].map(([detail, wet]) => variant(p('mud', patch, r(), { wet }), detail)), p('verge', run, r(), { gap: 0.3 }),
      ...['boots', 'hooves', 'paws', 'claws', 'wheels'].map(kind => variant(field('tracks', paint.tracks([[0, 2], [2, 1.2], [4.6, 2]], r(), { kind }), 'sand', 4.6, 3), kind)),
    ],
    'wild-clearing': ['leaves', 'moss', 'roots', 'brambles', 'mud', 'tracks'].map(cover => {
      const wood = clearingOf(box(5, 3.5, 12, 9), { cover: [cover], seed: 5 })
      return variant(map('scene', paint.fieldMap({ cols: 10, rows: 7, ground: wood.ground, body: String(paint.scene(wood)) })), cover)
    }),
  }
}

// What camps, markets and ruins are made of, in both styles, and what grows in ink.
function sets() {
  const { blob, box, clearingOf } = core, r = () => rng(17), fence = [[0, 0.4], [1.4, 0], [2.8, 0.3]], court = blob(0, 0, 2.2, 1.5, { seed: 4, sides: 12 }), wall = [[0, 0], [2.4, 0], [2.4, 1.4]]
  const wood = clearingOf(box(8, 2.6, 18, 7), { cover: ['roots'], seed: 5 }), over = (name, points, ...more) => map(name, paint.fieldMap({ cols: 4, rows: 2.4, ground: 'grass', vignette: false, body: paint[name](points.map(([x, y]) => [x + 0.6, y + 0.7]), ...more) }))
  // What is drawn with broad strokes takes more room than its lines do.
  const roomy = (sample, w, h) => ({ ...sample, body: `${sample.body}<path d="${paint.curve(paint.inPx(box(0, 0, w, h)))}" fill="none"/>` })
  return {
    'kit-camps': [
      ...['ridge', 'bell', 'lean'].map(kind => variant(p('tent', 0, 0, 0, r(), { kind }), kind)), variant(p('tent', 0, 0, 0, r(), { down: true }), 'down'),
      p('bedroll', 0, 0, 0, r()), over('palisade', fence, r()), p('lookout', 0, 0, 0, r(), { flag: '#a03c2c' }), p('torch', 0, 0),
      ...['ridge', 'bell', 'lean'].map(kind => variant(i('shelter', 0, 0, 0, { kind }), kind)), variant(i('shelter', 0, 0, 0, { down: true }), 'down'),
      i('bedroll', 0, 0), i('palisade', fence), i('lookout', 0, 0), i('torch', 0, 0), i('cart', 0, 0), i('rack', 0, 0),
    ],
    'kit-market': [
      ...paint.WARES.slice(0, 6).map(goods => variant(p('stall', 0, 0, 0, r(), { goods }), goods)), variant(p('stall', 0, 0, 0, r(), { goods: 'potions', awning: false }), 'potions, no awning'), p('blanket', 0, 0, 0, r()),
      p('fountain', 0, 0, 1, r()), i('stall', 0, 0), i('blanket', 0, 0), i('fountain', 0, 0), i('well', 0, 0),
    ],
    'kit-ruins': [
      ...['standing', 'broken', 'fallen'].map(state => variant(p('column', 0, 0, 0.34, r(), { state }), state)), over('stoneWall', wall, 0.5, r()), variant(over('stoneWall', wall, 0.5, r(), { low: true }), 'low'),
      p('paved', court, r(), { gone: 0.12 }), variant(p('paved', court, r(), { kind: 'cobbles' }), 'cobbles'), roomy(p('podium', box(0, 0, 3, 2)), 4.4, 3.4),
      ...['standing', 'broken', 'fallen'].map(state => variant(i('column', 0, 0, 0.34, { state }), state)), i('stoneWall', wall), variant(i('stoneWall', wall, 0.5, { low: true }), 'low'), i('paved', court, { gone: 0.12 }), roomy(i('podium', box(0, 0, 3, 2)), 3.2, 2.4),
    ],
    'kit-woods': [
      ...ink.CROWNS.map(kind => variant(i('crown', 0, 0, 1.4, { kind }), kind)), ...ink.SPRIGS.map(kind => variant(i('sprig', 0, 0, 0.4, { kind }), kind)), i('boulder', 0, 0, 0.6), i('log', 0, 0, -12, 1.6), i('ledge', [[0, 0.6], [1.6, 0], [3.4, 0.5]]), variant(i('ledge', [[0, 0.6], [1.6, 0], [3.4, 0.5]], { side: -1, drop: 1 }), 'side -1, drop 1'),
      i('ravine', [[0, 0], [2, 0.7], [4, 0.2], [5, 0.8, 0]], 1.3), variant(i('ravine', [[0, 0], [2, 0.7], [4.6, 0.2]], 1.4, { floor: 'water' }), 'water'), i('fissure', [[0, 0], [1.4, 0.8], [3, 0.3]], 0.26), i('scree', blob(0, 0, 1.7, 1.1)), i('stream', [[0, 0], [1.6, 0.7], [3.4, 0.1]], 0.7), i('footbridge', [0, 0], [2.6, 0.3]), i('caveMouth', 0, 0),
      map('scene', ink.openSheet({ cols: 16, rows: 5.2, body: ink.scene(wood) }), 'ink'),
    ],
  }
}

// One stretch of ground in each style that can draw it, and one cellar, a taproom and a
// street with lights in them.
function heights() {
  const { blob, box, reliefOf, smooth, terrain } = core, patch = blob(0, 0, 2, 1.2, { seed: 2 }), hole = blob(0.3, 0.1, 0.6, 0.4, { seed: 3 }), line = smooth([[0, 1.2], [1.4, 0.4], [2.8, 0.8], [4.2, 0]])
  const road = { kind: 'road', line: smooth([[-1, 5.2], [2.6, 4.5], [5.4, 3.3], [10, 2.8]]), width: 0.9, ruts: false }
  const land = terrain([-1, -1, 10, 7], [{ hill: [2.2, 1.2], r: 3.6, height: 3 }, { ridge: [[5.2, 6.6], [10, 5.6]], breadth: 4.6, height: 2.6 }, { valley: road.line, width: 1.2, edge: 1.2 }], { seed: 4 }), lie = reliefOf(land, { seed: 2 })
  // The same rooms in both styles, a cell further in on the sheet of ink, which has a
  // border. The lights are where the fires are drawn.
  const rooms = [[1, 1, 5, 5], [6, 3, 3, 1], [9, 1, 4, 6]], fires = [[3.4, 3.2], [11.4, 5.4]], stands = by => [{ x: 10.6 + by, y: 3 + by, r: 0.4, tall: 3 }, { outline: box(2 + by, 5.2 + by, 0.7, 0.7), tall: 0.6 }], [store, passage, crypt] = rooms.map(([x, y, w, h]) => [x + 1, y + 1, w, h]), draft = floorPlan(16, 10)
  draft.room('a', null, 'Store', 'A', [store]); draft.corridor('b', [passage]); draft.room('c', null, 'Crypt', 'A', [crypt]); draft.arch('v', 7, 4); draft.arch('v', 10, 4)
  const plan = draft.finish(), ward = town.district([[-1, -1], [15, -1], [15, 10], [-1, 10]], { size: 11, density: 0.85, seed: 4 })
  return {
    'kit-relief': [
      map('scene', paint.fieldMap({ cols: 9, rows: 6, body: String(paint.scene(lie, road)) })), map('scene', ink.openSheet({ cols: 9, rows: 6, body: () => ink.scene(lie, road) }), 'ink'), map('contours', atlas.chart({ cols: 9, rows: 6, inset: 0.5, sea: false, parts: [atlas.contours(land, { step: 0.4 })] }), 'atlas'),
      p('shading', [patch, hole], { tone: -0.5 }), p('contour', line, { heavy: true, height: 3 }), p('snowfield', [patch, hole], rng(17)),
      i('shading', [patch, hole]), i('contour', line, { heavy: true, height: 3 }), i('snowfield', [patch, hole]),
    ],
    'kit-lights': [
      variant(map('stoneMap', paint.stoneMap({ plan: paint.floorPlan(14, 8, rooms), over: paint.pillar(10.6, 3) + paint.crate(1.65, 4.85, 0.7), lights: fires.map(([x, y]) => [x, y, 3.2]), lighting: { ambient: 'dark', stands: stands(0) } })), 'dark'),
      variant(map('sheet', ink.sheet({ plan, shapes: outlines(plan), furniture: () => ({ over: ink.pillar(11.6, 4) + ink.crate(2.65, 5.85, 0.7) + fires.map(([x, y]) => ink.fire(x + 1, y + 1)).join('') }), lighting: { ambient: 'dark', lights: fires.map(([x, y]) => ({ x: x + 1, y: y + 1, radius: 4.3 })), stands: stands(1) } }), 'ink'), 'dark'),
      variant(map('boardsMap', paint.boardsMap({ cols: 11, rows: 7, room: [1, 1, 9, 5], windows: [[2.4, 1, 1.6], [6.4, 1, 1.6]], over: paint.roundTable(3.6, 3.6, 0.7) + paint.roundTable(7.6, 3.8, 0.7) + [[2.5, 3.6], [4.6, 4.2], [6.6, 3.2], [8.6, 4.2]].map(([x, y]) => paint.stool(x, y)).join('') + paint.candle(3.6, 3.6) + paint.candle(7.6, 3.8), lights: [[3.6, 3.6, 2.3], [7.6, 3.8, 2.3]], lighting: { ambient: 'night' } })), 'night'),
      variant(map('townMap', town.townMap({ cols: 14, rows: 9, inset: 0.4, parts: [ward], lighting: { ambient: 'night', ...town.lampsOf(ward) } }), 'town'), 'night'),
    ],
  }
}

// Ships, what is aboard them and what is in the sea. Whatever is drawn to lie on the water
// has some under it.
function ships() {
  const { blob, box, hullOf, moved, reefOf, SHIPS, shipOf, wakeOf } = core, r = () => rng(17), kinds = Object.keys(SHIPS)
  const sea = (cols, rows, body, more) => paint.fieldMap({ cols, rows, ground: 'sea', vignette: false, body, ...more }), afloat = (name, cols, rows, ...given) => map(name, sea(cols, rows, paint[name](...given)))
  const whole = (options, cols, x = cols / 2, more = []) => { const rows = cols / 1.53, ship = shipOf({ seed: 4, x, y: rows / 2, ...options }); return map('scene', sea(cols, rows, paint.scene({ kind: 'waves', area: box(cols / 2, rows / 2, cols + 2, rows + 2), height: 0.35, seed: 5 }, ...more.map(make => make(ship))) + paint.scene(ship))) }
  const deck = (style, level, cols, rows) => { const plan = moved(shipOf({ style, seed: 4 }).decks[level], cols / 2, rows / 2); return variant(map('scene', ink.openSheet({ cols, rows, body: () => ink.scene(plan) }), 'ink'), `${style}, ${plan.name.toLowerCase()}`) }
  const lines = hullOf(5, 2.2), floor = hullOf(4.5, 1.7), after = floor.filter(([x]) => x < -0.6), castle = [[-0.6, -0.8], [-0.6, 0.8], ...after.filter(([, y]) => y > 0), ...after.filter(([, y]) => y <= 0)], shrouds = [[[0, 0], [0.9, 0], [0.5, 1.7]]], way = [[0.4, 1.6], [3.2, 1.6]], small = moved(hullOf(3, 1.1), 4.9, 1.6)
  const both = (name, painted, inked = painted, detail) => [detail ? variant(p(name, ...painted), detail) : p(name, ...painted), detail ? variant(i(name, ...inked), detail) : i(name, ...inked)], pairs = (...all) => [...all.map(([one]) => one), ...all.map(([, other]) => other)]
  return {
    'kit-ships': [
      variant(whole({ style: 'sloop', sails: 'set', turn: -14 }, 19, 10.4, [ship => wakeOf(ship)]), 'sloop, set'), variant(whole({ style: 'cog', sails: 'set', turn: -10 }, 22, 11.8, [ship => wakeOf(ship)]), 'cog, set'),
      variant(whole({ style: 'brig', turn: -12 }, 26, 11.9), 'brig'), variant(whole({ style: 'galleon', turn: -12 }, 35, 16.2), 'galleon'), variant(whole({ style: 'brig', condition: 0.6, turn: -12 }, 26, 11.9), 'condition 0.6'), variant(whole({ style: 'brig', condition: 0.2, turn: -12 }, 26, 11.9), 'condition 0.2'),
      deck('cog', 1, 16, 10.4), deck('galleon', 1, 31, 20.2), deck('brig', 2, 21, 13.6),
    ],
    'kit-deck': pairs(
      both('cannon', [0, 0]), both('helm', [0, 0]), both('capstan', [0, 0]), both('anchor', [0, 0]), both('coil', [0, 0, 0.3, r()], [0, 0, 0.3]), both('lantern', [0, 0]), both('skiff', [0, 0, 90]), both('skiff', [0, 0, 90, { oars: 'out' }], undefined, 'oars out'),
      ...['standing', 'broken'].map(state => both('mast', [0, 0, 0.3, r(), { state }], [0, 0, 0.3, { state }], state)), both('spar', [[[0, 0], [3.4, 0.3]], 0.26, r()], [[[0, 0], [3.4, 0.3]], 0.26]), both('spar', [[[0, 0], [3.4, 0.3]], 0.26, r(), { broken: true }], [[[0, 0], [3.4, 0.3]], 0.26, { broken: true }], 'broken'),
      both('yard', [[[0, 0.2], [4.4, 0]], r(), { sail: 'furled' }], [[[0, 0.2], [4.4, 0]], { sail: 'furled' }], 'furled'), both('yard', [[[0, 0.2], [4.4, 0]], r(), { sail: 'set' }], [[[0, 0.2], [4.4, 0]], { sail: 'set' }], 'set'), [variant(p('yard', [[0, 0.2], [4.4, 0]], r(), { sail: 'set', torn: 0.6 }), 'torn'), variant(i('yard', [[0, 0.2], [4.4, 0]], { down: true }), 'down')], [afloat('rigging', 5, 2.72, [[[1.4, 2.1], [4.2, 1.9]]], [[[0.9, 0.4], [1.8, 0.4], [1.4, 2.1]]]), i('rigging', [[[0.5, 1.7], [3.4, 1.5]]], shrouds)],
      ...['open', 'grate', 'closed'].map(state => both('hatch', [0, 0, 0, { state, w: 1.4 }], undefined, state)), both('ladder', [0, 0]), both('steps', [0, 0]), both('gangplank', [[0, 0], [2.4, 0.3], r()], [[0, 0], [2.4, 0.3]]), [afloat('grapnel', 4, 2.18, [0.6, 0.7], [3.3, 1.3]), i('grapnel', [0, 0], [2.4, 0.4])],
      both('hull', [lines, floor, r()], [lines, floor]), both('raisedDeck', [castle, r(), { rails: [[[-0.6, -0.8], [-0.6, 0.8]]] }], [castle, { rails: [[[-0.6, -0.8], [-0.6, 0.8]]] }]), both('hole', [blob(0, 0, 0.8, 0.5, { seed: 3 }), r()], [blob(0, 0, 0.8, 0.5, { seed: 3 })]),
    ),
    'kit-below': [
      p('bulkhead', [[0, 0], [2.6, 0]]), p('bars', [[0, 0], [2.6, 0]]), p('panes', [[0, 0], [2.6, 0]]), p('bunk', 0, 0, 90, r()), variant(p('bunk', 0, 0, 90, r(), { bare: true }), 'bare'), p('hammock', 0, 0, 90, r()), p('stove', 0, 0, 0, r()), ...['charts', 'supper'].map(laid => variant(p('laidTable', 0, 0, 0, r(), { laid }), laid)), variant(p('mast', 0, 0, 0.3, r(), { state: 'below' }), 'below'),
      i('bulkhead', [[0, 0], [2.6, 0]]), i('cabinDoor', 0, 0), i('bars', [[0, 0], [2.6, 0]]), i('panes', [[0, 0], [2.6, 0]]), i('bunk', 0, 0, 90), variant(i('bunk', 0, 0, 90, { bare: true }), 'bare'), i('hammock', 0, 0, 90), i('stove', 0, 0), ...['charts', 'supper'].map(laid => variant(i('laidTable', 0, 0, 0, { laid }), laid)), variant(i('mast', 0, 0, 0.3, { state: 'below' }), 'below'),
    ],
    'kit-sea': [
      ...[0.2, 0.5, 0.9].map(height => variant(afloat('waves', 7, 4.4, box(3.5, 2.2, 9, 6.4), r(), { height }), `height ${height}`)), afloat('whirlpool', 7, 4.4, 3.5, 2.2, 2.1, r()), map('scene', sea(13, 7.1, paint.scene(reefOf(box(6.5, 3.55, 13, 7.1), { density: 0.8, seed: 5 })))), afloat('shoal', 5, 3.1, blob(2.5, 1.5, 2, 1.1, { seed: 4 }), r()),
      afloat('seaRock', 2.6, 1.6, 1.3, 0.8, 0.48, r()), variant(afloat('seaRock', 2.6, 1.6, 1.3, 0.8, 0.48, r(), { awash: true }), 'awash'), ...core.CORALS.map((form, n) => variant(afloat('coral', 2, 1.09, 1, 0.55, 0.42, r(), { form, tint: 0.1 + n * 0.4, turn: 180 }), form)), map('wake', sea(7.6, 4.14, paint.wake(way.map(([x]) => [x, 2.07]), 1.1, r(), { outline: moved(small, 0, 0.47), bow: [6.4, 2.07] }) + paint.skiff(4.9, 2.07, -90, { length: 3, beam: 1.1 }))), ...['plank', 'barrel', 'crate', 'spar', 'cloth'].map(what => variant(afloat('flotsam', 2.2, 1.4, 1.1, 0.7, -14, r(), { what }), what)),
      i('waves', box(0, 0, 6, 3.6)), variant(i('waves', box(0, 0, 6, 3.6), { height: 0.95, density: 0.8 }), 'height 0.95'), i('whirlpool', 0, 0, 2.1), i('shoal', blob(0, 0, 2, 1.1, { seed: 4 })), i('seaRock', 0, 0, 0.5), variant(i('seaRock', 0, 0, 0.5, { awash: true }), 'awash'), ...core.CORALS.map(form => variant(i('coral', 0, 0, 0.42, { form, turn: 180 }), form)), i('wake', way, 1.1, { outline: small }), ...['plank', 'barrel', 'crate', 'spar', 'cloth'].map(what => variant(i('flotsam', 0, 0, -14, { what }), what)),
    ],
  }
}

// Buildings of a town from the inside, and what they are made of.
function indoors() {
  const { box, houseOf } = core, r = () => rng(17), hall = box(1.6, 1.1, 3.2, 2.2), corner = [[[0, 0], [3.4, 0], [3.4, 1.7]], [[0, 0], [0, 1.7]]]
  // The front of each is at the foot of the picture.
  const within = (kind, w, d, options) => { const house = houseOf(town.raise(kind, [[0, 0], [w, 0], [w, d], [0, d]], { seed: 3 }), { turn: 180, ...options }), rows = house.rows + 2, cols = Math.max(house.cols + 2, Math.round(rows * 1.5)); return { cols, rows, house: core.moved(house, Math.floor((cols - house.cols) / 2) - 1, 0) } }
  const all = [[within('house', 1.2, 1.3), 'house'], [within('tavern', 2.2, 1.9, { floor: ['boards', 'flags', 'boards'] }), 'tavern'], [within('temple', 2, 3, { floor: 'flags', walls: 'stone' }), 'temple, stone']]
  return {
    'kit-rooms': [
      ...all.map(([{ cols, rows, house }, detail]) => variant(map('houseOf', paint.fieldMap({ cols, rows, ground: 'earth', vignette: false, body: paint.scene(house) })), detail)),
      ...all.map(([{ cols, rows, house }, detail]) => variant(map('houseOf', ink.openSheet({ cols, rows, grid: false, body: () => ink.scene(house) }), 'ink'), detail)),
      p('boards', hall, r()), variant(p('boards', hall, r(), { turn: 90, wide: 0.6, color: '#6b5a48' }), 'turned'), p('timberWall', corner), i('boards', hall), variant(i('boards', hall, { turn: 90, wide: 0.6 }), 'turned'), i('timberWall', corner),
    ],
  }
}

// Everything for maps of towns. The blocks and streets are small ones, to show
// how each is built.
function towns() {
  const { box, crossing } = core
  const plot = [[0, 0.2], [5.4, 0], [5.8, 3.6], [0.3, 4]], ward = [[0, 0], [11, 0.4], [11.4, 8], [0.4, 8.4]]
  const lane = [[0, 1.2], [1.6, 0.5], [3.2, 0.9], [4.8, 0.2]], bank = [[0, 0.6], [2, 0], [3.8, 0.4], [4, 2], [2, 2.6], [0.2, 2]]
  const roofed = (detail, options, lot = [[1.5, 1.1], [0, 1.1], [0, 0], [1.5, 0]]) => variant(t('roof', lot, { seed: 4, ...options }), detail)
  const way = town.street([[1.6, -1], [1.7, 0.4], [1.5, 2]], { width: 0.5 }), stream = town.canal([[-0.6, 0.5], [3.8, 0.6]], { width: 0.8 })
  const over = options => both('bridge', stream, way, town.bridge(...crossing(way.course, stream.course), { length: 1.4, ...options }))
  const ring = [[0, 0.4], [2.6, 0], [4.8, 0.8], [4.6, 3], [2.2, 3.6], [0.2, 2.8]], road = town.street([[2.4, 5], [2.5, 3], [2.2, 1.4]])
  const shore = [[0, 0.5], [2.4, 0.3], [4.8, 0.6]], harbour = town.water([[0, -1.6], [4.8, -1.6], ...[...shore].reverse()])
  return {
    'town-blocks': [
      t('block', plot), variant(t('block', plot, { density: 0.95, wealth: 'poor', seed: 4 }), 'dense, poor'), variant(t('block', plot, { density: 0.3, wealth: 'rich', seed: 2 }), 'sparse, rich'),
      ...town.patterns.map(streets => variant(t('district', ward, { streets, size: 11, density: 0.85, seed: 6 }), streets)),
    ],
    'town-compounds': [
      t('village', box(8, 5.5, 16, 11), { seed: 3 }), variant(t('village', box(8, 5.5, 16, 11), { green: 'trees', density: 0.95, wealth: 'rich', seed: 8 }), 'dense, rich'),
      ...['square', 'round'].map(style => variant(both('castle', town.castle(box(5, 5, 9.6, 8.6), { ways: [[[5, 12], [5, 5]]], style, ditch: style === 'round', seed: 2 })), style)),
    ],
    'town-buildings': [
      t('house', 0, 0), t('shop', 0, 0), t('tavern', 0, 0), t('warehouse', 0, 0), t('guildhall', 0, 0), t('temple', 0, 0), t('townHall', 0, 0), t('barn', 0, 0),
      t('shed', 0, 0), variant(t('house', 0, 0, { turn: 40, roof: 'thatched' }), 'turned, thatched'), variant(t('raise', 'house', [[1.6, 1.2], [0, 1.4], [0.4, 0], [1.3, 0.1]], { cover: 'slate' }), 'on any lot'), t('awning', [[1.2, 0], [0, 0]]),
    ],
    'town-roofs': [
      roofed('gabled', {}), roofed('hipped, slate', { shape: 'hipped', cover: 'slate' }), roofed('pyramid, lead', { shape: 'pyramid', cover: 'lead' }, [[1.2, 1.2], [0, 1.2], [0, 0], [1.2, 0]]), roofed('hipped, thatch', { shape: 'hipped', cover: 'thatch' }),
      roofed('shingle', { cover: 'shingle' }), roofed('copper', { cover: 'copper' }), t('dome', 0, 0, 0.7), t('cone', 0, 0, 0.6),
      t('terrace', box(0, 0, 1.4, 1)), t('chimney', 0, 0), t('dormer', 0, 0, Math.PI / 2), t('flag', 0, 0),
    ],
    'town-streets': [
      ...['cobbles', 'flags', 'earth'].map(kind => variant(t('street', lane, { kind }), kind)), t('steps', [[0, 1], [1.6, 0]]),
      t('plaza', plot), variant(t('plaza', plot, { kind: 'cobbles' }), 'cobbles'), t('market', plot), t('stall', 0, 0),
      t('fountain', 0, 0), t('well', 0, 0), t('monument', 0, 0),
    ],
    'town-greens': [
      ...['oak', 'fruit', 'fir', 'bare'].map(kind => variant(t('tree', 0, 0, 0.4, { kind }), kind)), t('trees', bank), t('hedge', lane), ...['kitchen', 'lawn', 'formal'].map(kind => variant(t('garden', [[0, 0], [2.6, 0], [2.6, 1.7], [0, 1.7]], { kind }), kind)),
      t('orchard', bank), t('graveyard', bank), t('fields', bank),
    ],
    'town-walls': [
      t('turret', 0, 0), variant(t('turret', 0, 0, 0.32, { kind: 'square', cover: 'slate' }), 'square, slate'), t('gate', 0, 0, 90), t('bastion', 0, 0, 30),
      both('wall', road, town.wall(ring, { closed: true, every: 2, gates: [road] })), variant(both('wall', road, town.wall(ring, { closed: true, every: false, towers: 'square', cover: 'terracotta', gates: [road] })), 'square'), variant(both('wall', road, town.wall(ring, { closed: true, towers: 'bastion', every: false, gates: [road] })), 'bastion'), variant(t('wall', [[0, 0], [2.2, 0.6], [5, 0.2]], { every: 1.3 }), 'open'),
    ],
    'town-waterside': [
      t('water', bank), t('canal', lane), variant(t('canal', lane, { banks: 'earth', bend: true }), 'earth'), t('moat', box(0, 0, 2.6, 2)),
      over({}), variant(over({ kind: 'timber' }), 'timber'), variant(over({ houses: true, length: 1.6 }), 'houses'), both('quay', harbour, town.quay(shore)),
      both('pier', harbour, town.quay(shore), town.pier(2.4, 0.4, -90, { length: 1.4, head: true })), both('crane', harbour, town.quay(shore), town.crane(2.4, 0.7, -90)), t('ship', 0, 0), variant(t('ship', 0, 0, 0, { sails: 'set' }), 'set'),
      t('boat', 0, 0), t('shipyard', 0, 0, 0),
    ],
    'town-outskirts': [
      t('farm', 0, 0), t('windmill', 0, 0), t('watermill', 0, 0), t('haystack', 0, 0), t('fence', lane),
    ],
  }
}

// Everything for maps of lands. Small areas and lines stand in for a country's.
function lands() {
  const spine = [[0, 1.4], [2.4, 0.4], [5.4, 1]], bough = [[2.4, 0.4], [3.4, 2.6]]
  const patch = atlas.smooth([[0, 0.6], [1.6, 0], [3.6, 0.3], [4, 1.6], [2.4, 2.5], [0.5, 2]], { closed: true })
  const shore = atlas.coast([[0, 0.8], [2, 0], [4.4, 0.9], [4.2, 2.6], [1.8, 3], [0.6, 2.2]]), isle = atlas.coast([[5.4, 1.8], [6.2, 1.6], [6, 2.6]], { rough: 0.7 })
  const stream = atlas.river([[0, 0], [1.6, 0.9], [3.2, 0.7], [5, 1.7]], { width: [1.4, 9] }), beck = atlas.river([[2.4, 2.4], [2.9, 1.6], [3.4, 0.9]], { into: stream, width: [1.2, 3] })
  const run = [[0, 0.7], [1.4, 0.1], [2.8, 0.6], [4.2, 0]], across = [[2, -0.6], [2.3, 0.6], [2.1, 2]]
  const over = (kind, symbol) => { const way = atlas.road(across, { kind }); return [stream, way, symbol(...atlas.crossing(way.course, stream.course))] }
  const small = atlas.fieldOf(5, 3, 0)
  // A symbol of one's own, drawn with the pens of `sketch`.
  const cairn = (x, y, size) => {
    const pen = atlas.sketch(x, y, size)
    return atlas.stand(x, y, size, size, pen.face([[-0.5, 0], [-0.36, 0.3], [0.4, 0.3], [0.5, 0]]) + pen.face([[-0.34, 0.3], [-0.24, 0.56], [0.26, 0.56], [0.34, 0.3]]) +
      pen.face([[-0.2, 0.56], [-0.08, 0.84], [0.14, 0.82], [0.2, 0.56]]) + pen.shade([0.24, 0.28], [0.46, 0.02], [0.02, 0.24], [0.2, 0], 5) + pen.shade([0.18, 0.54], [0.32, 0.32], [0.02, 0.5], [0.12, 0.32], 4))
  }
  return {
    'atlas-relief': [
      variant(a('mountain', 0, 0, 2.2, 2), 'hatch'), variant(a('mountain', 0, 0, 2.2, 2, { shade: 'solid' }), 'solid'), variant(a('mountain', 0, 0, 2.2, 2, { shade: 'bare' }), 'bare'),
      a('range', spine), variant(a('range', [spine, bough], { height: 1.4, shade: 'solid', seed: 2 }), 'two spines'), variant(a('range', atlas.spurs(0, 0, 2.2, { seed: 5 }), { height: 1.5, breadth: 1.4 }), 'spurs'),
      a('volcano', 0, 0), a('hill', 0, 0), a('hills', patch, { seed: 4 }),
      a('contours', [spine, bough], { breadth: 3.4, height: 6 }), a('hachures', atlas.spurs(0, 0, 2.2, { seed: 19 }), { breadth: 1.7 }), a('scarp', run),
    ],
    'atlas-growth': [
      ...['oak', 'beech', 'fir', 'poplar', 'willow', 'palm', 'dead'].map(kind => variant(a('tree', 0, 0, 1, { kind }), kind)), a('tuft', 0, 0, 0.4),
      a('forest', patch), variant(a('forest', patch, { kind: ['fir', 'oak'], seed: 2 }), 'two kinds'), variant(a('forest', patch, { kind: 'beech', tint: 'verdigris' }), 'tint'), a('fields', [[0, 0.2], [4, 0], [4.4, 2.2], [0.3, 2.6]]),
      a('grass', patch, { gap: 0.6 }), a('marsh', patch), a('dunes', patch, { size: 0.8 }), a('waste', patch),
    ],
    'atlas-waters': [
      afloat(a('sea', [shore, isle])), variant(afloat(a('sea', [shore, isle], { tint: 'woad', lines: 3 })), 'tint'), afloat(a('waves', [[0, 0], [4.4, 0], [4.4, 2.6], [0, 2.6]], { gap: 1.1 })),
      a('lake', shore), a('river', [[0, 0], [1.6, 0.9], [3.2, 0.7], [5, 1.7]], { width: [1.4, 9] }), variant(part('river', stream, beck), 'into'),
    ],
    'atlas-ways': [
      ...['road', 'track', 'path'].map(kind => variant(a('road', run, { kind }), kind)), part('bridge', ...over('road', atlas.bridge)),
      ...['chain', 'dashes', 'dots', 'double'].map(kind => variant(a('border', run, { kind }), kind)),
      part('ford', ...over('path', atlas.ford)), a('rampart', run), a('wash', patch, 'madder'), variant(a('wash', patch, 'woad', { band: 0.35 }), 'band'),
    ],
    'atlas-places': [
      a('dot', 0, 0), variant(a('dot', 0, 0, 0.08, { ring: true }), 'ring'), a('house', 0, 0), a('village', 0, 0), a('town', 0, 0), a('city', 0, 0), a('keep', 0, 0), a('tower', 0, 0),
      variant(a('tower', 0, 0, 1.1, { roof: true }), 'roof'), a('ruin', 0, 0), a('stones', 0, 0), a('barrow', 0, 0), a('cave', 0, 0), variant(a('cave', 0, 0, 0.8, { mine: true }), 'mine'), a('camp', 0, 0), a('beacon', 0, 0, 0.8, { fire: atlas.RED }),
      a('mill', 0, 0), a('place', atlas.village, 0, 0, 'Withy End'), variant(a('place', atlas.keep, 0, 0, 'Harrowgate', { side: 's' }), 'side'), part('sketch', cairn(0, 0, 1)),
    ],
    'atlas-lettering': [
      ...[['realm', 'Hallowfold'], ['region', 'Westmark'], ['wood', 'Thornwold'], ['sea', 'The Grey Sea'], ['city', 'Saltmouth'], ['town', 'Ferrow'], ['note', 'nothing grows here'], ['title', 'Harrowmark']].map(([kind, words]) => variant(a('label', words, [0, 0], { kind }), kind)),
      variant(a('label', 'The Harrows', spine, { kind: 'range' }), 'range'), variant(part('label', stream, atlas.label('Hallow', stream.course, { kind: 'water' })), 'water'),
      variant(part('label', stream, atlas.label('Hallow', stream.course, { kind: 'water', spread: 0.8 })), 'spread'), variant(part('label', stream, atlas.label('Hallow', stream.course, { kind: 'water', lift: -1.1, at: 0.6 })), 'lift'),
      variant(a('label', 'The Old Dyke', [0, 0], { turn: -24 }), 'turn'), variant(a('label', 'The Sodden\nMiles', [0, 0], { kind: 'wood' }), 'two rows'),
      a('runes', 'mind the third stone', [0, 0]), variant(a('runes', 'here the old road ends', atlas.smooth([[0, 1.6], [1.2, 0.3], [3, 0], [4.8, 0.3], [6, 1.6]]), { ink: atlas.RED }), 'on a line'),
    ],
    'atlas-margins': [
      ...['plain', 'ruled', 'scaled'].map(kind => variant(a('frame', small, { kind, every: 0.5 }), kind)), variant(a('frame', small, { kind: 'runes', words: 'here be dragons' }), 'runes'),
      ...['ruled', 'notched', 'scroll'].map(kind => variant(a('panel', 0, 0, 5, 2.4, { kind }), kind)), a('cartouche', 0, 0, ['Harrowmark', 'and the lands about it']),
      ...[16, 8, 4].map(points => variant(a('rose', 0, 0, 1.6, { points, ring: points > 4 }), `${points} points`)), variant(a('rose', 0, 0, 1.6, { ring: false, runic: true, north: 30 }), 'runic'),
      a('scaleBar', 0, 0, { every: 1 }), a('squares', [0, 0, 6, 4]), a('pointer', 0, 0, -8, { words: 'To the sea' }), a('hand', 0, 0, -12),
    ],
    'atlas-beasts': [
      afloat(a('ship', 0, 0)), afloat(a('serpent', 0, 0)), afloat(a('whale', 0, 0)), a('dragon', 0, 0), variant(a('dragon', 0, 0, 3, { flip: true, fire: false, ink: ink.INK }), 'flip'), a('birds', 0, 0),
      a('spider', 0, 0), a('web', 0, 0), variant(a('web', 0, 0, 1.4, { from: 0, to: 90 }), 'corner'),
    ],
  }
}

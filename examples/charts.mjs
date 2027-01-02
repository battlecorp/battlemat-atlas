// The maps that show the atlas at work, each drawn whole into a picture of its
// own (docs/gallery/chart-*.jpg). They are there to be read as well as looked
// at: a map of your own can start from the nearest of them. Each gives what
// `chart` is to draw.
import * as atlas from '@battlecorp/battlemat-atlas/atlas'

const { coast, sea, lake, river, waves, range, hills, volcano, spurs, hachures, contours, scarp, forest, tree, marsh, grass, waste, dunes, fields, road, border, rampart, bridge, ford, crossing, wash, place, label, runes, cartouche, rose, scaleBar, squares, ship, serpent, whale, dragon, spider, web, hand, pointer, atop, smooth } = atlas

// What is left to chance on a map, sown again by another seed: its shores, peaks and trees.
// Its rivers, roads and places stay where they were put.
const sown = (seed) => Object.fromEntries(Object.entries({ coast, range, hills, forest, marsh, grass, waste, dunes, fields, waves }).map(([name, draw]) => [name, (where, options = {}) => draw(where, { ...options, seed: (options.seed ?? 1) + seed - 1 })]))

// ---- A region -------------------------------------------------------------
// A wide country between the mountains and the sea, in the manner of the large
// maps folded into the backs of old books: black for the land, red for names.
export function region({ seed = 1 } = {}) {
  const { coast, range, hills, forest, marsh, grass, waste, waves } = sown(seed)
  const mainland = coast([[9, -2], [8, 3], [10.4, 5.4], [7.4, 8.2], [6.4, 11], [8.6, 13.2], [11, 14.8], [10, 17.4], [12.4, 19.4], [15.6, 18.8], [17.4, 16.8], [20, 17.6], [21.2, 20], [20.2, 25], [38, 25], [38, -2]])
  const isles = [[[3.2, 8.4], [4.6, 7.8], [5.2, 9.4], [3.8, 10.2]], [[5.6, 4.2], [6.5, 4], [6.6, 5.1], [5.9, 5.3]], [[17.9, 19.8], [18.6, 19.3], [19.3, 19.8], [18.7, 20.4]]].map((isle) => coast(isle, { rough: 0.6 }))
  const lands = [mainland, ...isles]

  const harrows = [[16, 0.6], [17.2, 4.4], [16.2, 7.4]], pale = [[17.4, 11], [21, 12.4], [25, 12]], cinders = [[27.4, 20.4], [30.4, 19], [34, 19.6]]
  const mere = coast([[26, 3], [28, 2.7], [28.6, 4], [27.2, 4.9], [25.7, 4.2]], { rough: 0.5 })
  const oss = river([[15.4, 6.9], [13.6, 7.6], [11, 7], [7.2, 8.8]]), merrow = river([[18, 11.4], [16.2, 13.2], [16.8, 15.2], [17.2, 17.6]])
  const hallow = river([[27.2, 4.6], [27.8, 8], [26.2, 10.2], [27.8, 13.8], [24.4, 16], [20, 18.8]], { width: [3, 8] })
  const thorn = river([[35, 12.6], [31, 13.2], [27.4, 14.2]], { into: hallow, width: [1.2, 4] })
  const highway = road([[9.2, 8.6], [12, 9.8], [15, 9.4], [17.2, 9.2], [20.2, 8], [23.6, 7], [27.8, 6.6], [30.2, 4.6], [33.6, 3]])
  const coastway = road([[8.6, 8.8], [8.4, 11.2], [10.8, 13.6], [13.6, 14.4], [16.8, 14.8], [21, 15.2], [24.8, 14.6]])

  const parts = [
    sea(lands), waves([[1, 1], [11, 1], [11, 21], [1, 21]]), lake(mere), oss, merrow, hallow, thorn, highway, coastway, bridge(...crossing(highway.course, hallow.course)), bridge(...crossing(coastway.course, merrow.course)),

    range(harrows, { height: 2, breadth: 4, seed: 5 }), range(pale, { height: 1.7, breadth: 2.6, seed: 2 }), range(cinders, { height: 1.7, breadth: 2.8, shade: 'solid', seed: 4 }), volcano(30.8, 17.8, 2.4, 1.8),
    hills([[10.6, 10.4], [14.4, 10.4], [14.8, 13], [11.6, 13.2]]), hills([[20, 1.6], [24.6, 1.6], [24.4, 4.8], [20.6, 5]]), hills([[11.2, 17], [14.2, 16.4], [15.6, 17.4], [12.4, 18.8]], { size: 1, height: 0.3 }),
    forest([[28.4, 8.4], [31, 6], [34, 6.4], [34, 12.4], [30.8, 12.6], [28.6, 11.2]]), forest([[9.8, 1.4], [13.6, 1.4], [13.8, 4.6], [11.2, 5.4]], { kind: ['fir', 'oak'] }), forest([[18.6, 14], [21.6, 13.4], [22.4, 14.6], [19.4, 14.8]]),
    marsh([[20.6, 17.4], [24.2, 16.4], [25, 18.6], [21.6, 20.2]]), grass([[19.6, 5.6], [26, 5.6], [25.6, 10.4], [20.4, 10.6]], { gap: 1.1 }), waste([[25.6, 16.8], [34, 15.6], [34, 22], [24.4, 22]]),

    place(atlas.city, 9.4, 8.6, 'Saltmouth', { size: 1.3, side: 's', kind: 'city' }), place(atlas.town, 25.2, 14.4, 'Ferrow', { side: 'n' }), place(atlas.keep, 17, 9.5, 'Harrowgate', { size: 0.85, side: 's' }), place(atlas.tower, 26.4, 2.8, 'Lorn', { side: 'w' }),
    place(atlas.village, 13.8, 14.5, 'Withy End', { side: 's' }), place(atlas.ruin, 32, 14.25, 'Old Stannick', { side: 's' }), place(atlas.stones, 22, 7.2, 'the Moot Stones', { side: 'n', kind: 'note' }), place(atlas.village, 29.6, 5.2, 'Highmere', { side: 's' }), place(atlas.barrow, 12.6, 16.8, 'the Howes', { side: 's', kind: 'note' }), place(atlas.tower, 18.6, 19.95, 'Gull Light', { size: 0.8, side: 'w', gap: 0.62, kind: 'note', with: { roof: true } }),

    label('The Harrows', harrows, { kind: 'range', spread: 0.94 }), label('The Pale Peaks', pale, { kind: 'range', spread: 0.96 }), label('Thornwold', [31.3, 9.4], { kind: 'region', spacing: 0.1, size: 0.54 }), label('Westmark', [12.3, 12], { kind: 'region' }), label('Ashland', [27.6, 17.6], { kind: 'region', spacing: 0.2, size: 0.56 }),
    label('Hallowfold', [22.1, 9.5], { kind: 'realm', size: 0.78, spacing: 0.27 }), label('The Sodden\nMiles', [23.2, 18.7], { kind: 'wood', size: 0.44 }), label('Hallowmere', [27.15, 4], { kind: 'water', size: 0.3, spacing: 0 }), label('Hallow', hallow.course, { kind: 'water', at: 0.69 }), label('Oss', oss.course, { kind: 'water', at: 0.58 }), label('Merrow', merrow.course, { kind: 'water', at: 0.3, size: 0.36 }),
    label('The Grey Sea', [[2, 3], [5, 2.6], [8, 3.2]], { kind: 'sea', size: 0.72, spacing: 0.12 }), label('Selwen', [4.2, 10.9], { kind: 'town', size: 0.36 }), label('Bay of Merrow', [13.8, 20.7], { kind: 'sea', size: 0.42, spacing: 0.04 }),
    ship(5.9, 12.4, 0.9), serpent(2.7, 6.8, 1.4), rose(3.6, 14.2, 1.2), pointer(33.7, 2.3, -14, { words: 'To the Iron March', length: 1.8 }),
    cartouche(5.6, 19.4, ['Harrowmark', 'and the lands about the Hallow'], { kind: 'scroll', pad: 0.25 }), scaleBar(5.6, 16.9, { every: 1, count: 3, step: 20, words: 'Leagues', size: 0.3 }),
  ]
  return { cols: 35, rows: 22, parts }
}

// ---- A handout ------------------------------------------------------------
// What an old expedition left behind: a mountain above a cold shore, how they
// went up to it, and the way in for those who can read the runes. It has no
// frame, and red ink for what they added as they went.
export function handout({ seed = 1 } = {}) {
  const { coast, range, forest, waste, waves } = sown(seed)
  const shore = coast([[8.6, -2], [7.2, 1.6], [8.6, 4.2], [7, 7], [8.8, 9.6], [7.8, 12.2], [11.4, 13.2], [14.2, 14.6], [17.6, 14.4], [20.2, 15.8], [27, 15.4], [27, -2]], { rough: 0.6 }), skerry = coast([[4.4, 9.6], [5.2, 9.3], [5.5, 10.1], [4.6, 10.3]], { rough: 0.7 })
  const run = river([[13.4, 9.2], [12, 10], [10.6, 9.8], [8, 11]], { width: [2.4, 6] })
  const climb = road([[3.4, 7.6], [5.8, 7.9], [8.6, 8.6], [11, 11.4], [15.4, 11.6], [18.2, 9.8], [17.9, 7.3]], { kind: 'path' }), oldRoad = road([[25.4, 9.2], [22.4, 9.6], [18.4, 9.5]], { ink: '#231a12' })
  const parts = [
    sea([shore, skerry], { lines: 4 }), waves([[0, 0], [9, 0], [9, 12], [12, 14], [24, 16], [24, 18], [0, 18]], { gap: 1.9 }),
    hachures(spurs(14.2, 5.8, 3.5, { seed: 19, count: 8 }), { breadth: 1.7, steps: 7 }), run, climb, oldRoad, ford(...crossing(climb.course, run.course)),
    forest([[18.6, 11], [22.8, 10.4], [24.6, 12.4], [21, 14], [17.8, 13.2]], { kind: ['dead', 'fir'], size: 0.8, gap: 0.66 }), forest([[18.6, 3.6], [23.6, 2.8], [23.6, 5.8], [19.4, 6]], { kind: 'dead', size: 0.7, gap: 0.86 }), waste([[9.4, 1], [18.4, 1.4], [20, 7], [18.4, 10.8], [9.8, 9.4]], { gap: 0.55 }),
    range([[17.4, 1.4], [21, 0.9], [25, 1.8]], { height: 1.3, breadth: 2 }),
    ship(2.7, 7.6, 1.1), dragon(3.9, 4.4, 3.6, { flip: true, fill: atlas.SEA }), web(21, 12.2, 0.9), spider(22.6, 12.6, 0.7),
    place(atlas.ruin, 9.6, 11.6, 'Skell Quay, burnt', { side: 's', kind: 'note', size: 0.8 }), place(atlas.stones, 9.8, 2.4, 'Ring of the Watch', { side: 'n', kind: 'note' }), atlas.cave(17.75, 7.15, 0.62),
    label('The Anvil', [12.4, 16.7], { kind: 'title', size: 1.05 }), label('and the way into it', [12.4, 17.35], { kind: 'note', size: 0.44 }), label('Skarn the Red hunts\nthe sound at dusk', [3.9, 5.3], { kind: 'note', ink: atlas.RED, size: 0.4 }),
    label('Cold Run', run.course, { kind: 'water', at: 0.5, size: 0.36 }), label('Spinners’ Wood', [21, 14.6], { kind: 'wood', size: 0.5 }), label('nothing grows here now', [21.4, 5], { kind: 'note' }),
    hand(18.9, 6.7, 160, { size: 1.3, ink: atlas.RED }), label('the door', [19.7, 7.6], { kind: 'note', ink: atlas.RED }),
    ...['nine steps below', 'the split stone', 'the wall is thin', 'bring no light'].map((words, i) => runes(words, [4.4, 13 + i * 0.9], { size: 0.5, ink: atlas.RED, weight: 1.1 })),
    pointer(23.4, 8.3, -5, { words: 'To the Iron March', length: 1.9 }), rose(19.4, 17, 0.62, { ring: false, points: 8, runic: true }),
  ]
  return { cols: 24, rows: 18, frame: false, seed: 9, parts }
}

// ---- A parish -------------------------------------------------------------
// The country within a day's walk, with every farm on it, for a party that has
// not left home yet. A little colour has been washed over it by hand.
export function parish({ seed = 1 } = {}) {
  const { hills, forest, marsh, fields } = sown(seed)
  const beck = river([[25.6, 2.2], [21.8, 4.2], [18, 7.6], [14.2, 8.8], [10.6, 12.2], [6, 13.2], [-1, 14.6]], { width: [3, 10], wander: 0.6 }), brook = river([[8.6, 1.6], [10.2, 5.6], [12.6, 9.4]], { into: beck, width: [1.4, 3.4] })
  const king = road([[-1, 7.6], [4.4, 8.2], [9, 8.8], [13.2, 11], [17.6, 11.4], [22, 9.8], [29, 10]], { kind: 'road' }), mill = road([[13.2, 11.1], [12.8, 14], [14.4, 17], [14, 21]], { kind: 'road', seed: 3 })
  const lane = road([[5.2, 8.3], [5.8, 11], [5.2, 15.6]], { ink: '#231a12' }), hill = road([[17.4, 11.3], [18.2, 7], [16.8, 3.7]], { ink: '#231a12' }), old = road([[22.2, 9.8], [23.6, 12.4], [21.6, 14.6]], { kind: 'path', ink: '#231a12' })
  const area = (points) => smooth(points, { closed: true }), wood = area([[1.4, 1.4], [5, 0.6], [8, 2], [7.4, 5], [4.8, 6.6], [1.6, 6]]), hanger = area([[16.2, 13.4], [18.6, 12.8], [19.2, 15.2], [18, 17.2], [16.2, 16.4]]), firs = area([[20.6, 1], [25.6, 0.6], [25, 2.6], [22.6, 3.2]])
  const parts = [
    beck, brook, king, mill, lane, hill, old, border([[11.4, -1], [11.6, 3], [14.6, 6], [15.2, 8.4]], { kind: 'dots' }),
    bridge(...crossing(king.course, beck.course)), bridge(...crossing(hill.course, beck.course)), ford(...crossing(lane.course, beck.course)),
    forest(wood, { kind: ['oak', 'beech'], tint: 'verdigris' }), forest(hanger, { kind: ['beech', 'oak'], seed: 3, tint: 'verdigris' }), forest(firs, { kind: 'fir', size: 0.7, tint: 'verdigris' }),
    hills([[12.4, 1.6], [19.8, 1.4], [20.2, 4.4], [16, 5.8], [12.8, 4.2]], { size: 1.7, height: 0.34 }), hills([[20.2, 13], [25.4, 11.8], [25.4, 14.2], [20.4, 14.8]], { size: 1.4 }),
    fields([[1.8, 9.4], [5, 9.4], [5.2, 11.8], [1.6, 12.2]]), fields([[6.6, 9.3], [9.9, 10], [9, 11.7], [6.6, 12.4]], { seed: 2 }), fields([[14.9, 12.6], [15.7, 12.6], [15.5, 16.2], [15, 16.2]], { seed: 5 }), fields([[19.6, 7.2], [21.4, 6], [25, 5.6], [25, 7.9], [19.8, 9.3]], { seed: 6 }), fields([[6.6, 14.4], [12, 13.4], [13.2, 16.8], [7, 17.6]], { seed: 8 }),
    marsh([[1.4, 12.9], [4.4, 12.9], [4.4, 14.8], [1.4, 15.4]]), tree(11.4, 12.7, 1.1, { kind: 'willow' }), tree(16.2, 8, 0.9, { kind: 'willow' }), tree(9.2, 12.9, 0.9, { kind: 'willow' }), tree(9.7, 7.9, 0.8), tree(10.4, 8.3, 0.7), tree(7.4, 7.9, 0.75, { kind: 'poplar' }), tree(7.75, 8, 0.8, { kind: 'poplar' }),
    place(atlas.town, 13.7, 12.7, 'Tolling', { side: 'sw', kind: 'city', size: 1.2 }), place(atlas.village, 4.9, 8.6, 'Upper Sedge', { side: 'n' }), place(atlas.village, 22.2, 10.1, 'Copperhurst', { side: 's' }), place(atlas.mill, 16.2, 11, 'Pask’s Mill', { side: 'n', kind: 'note' }), place(atlas.house, 5.2, 16.3, 'Ferriers', { side: 's', kind: 'note' }),
    place(atlas.barrow, 17, 3.5, 'Tolling Howe', { side: 'n', kind: 'note' }), place(atlas.house, 21.5, 14.9, 'Last House', { side: 's', kind: 'note' }), place(atlas.stones, 24, 13.6, 'the Maids', { size: 0.6, side: 's', kind: 'note' }), place(atlas.ruin, 8.8, 6.6, 'the Priory', { side: 'w', kind: 'note' }), place(atlas.house, 13, 4.5, 'Mossop’s', { side: 'e', kind: 'note' }),
    label('Oxen Wood', [4.7, 3.7], { kind: 'wood' }), label('the Hanger', [17.6, 14.7], { kind: 'wood', size: 0.4, spacing: 0.03 }), label('Sedgewater', beck.course, { kind: 'water', at: 0.2 }), label('Sedgewater', beck.course, { kind: 'water', at: 0.86 }), label('Tup Brook', brook.course, { kind: 'water', at: 0.72, size: 0.32 }),
    pointer(25.3, 9.3, 0, { words: 'To Saltmouth', length: 1.6 }), pointer(1.4, 7.05, 180, { words: 'To the Harrows', length: 1.6 }), pointer(13.2, 18.6, 100, { length: 1.2 }), label('To Withy End', [11.6, 18.3], { kind: 'note', ink: atlas.RED, size: 0.4 }),
    cartouche(20.95, 17.35, [['The Parish of Tolling', { size: 0.7 }], 'with its woods, waters &amp; lanes']), rose(24, 4.4, 0.6, { points: 4, ring: false, letters: 'N' }), scaleBar(2.2, 18, { every: 1.5, count: 2, step: 1, words: 'Miles', size: 0.32 }),
  ]
  return { cols: 27, rows: 20, frame: 'scaled', seed: 3, parts }
}

// ---- A world --------------------------------------------------------------
// All of it, round, as those thought it was who had been to the edge.
export function world({ seed = 1 } = {}) {
  const { coast, range, hills, forest, marsh, dunes, waves } = sown(seed)
  const worn = { rough: 0.7 }
  const west = coast([[5.2, 8], [7.8, 5.8], [11, 6], [12.4, 8.4], [11, 10.6], [12, 13.2], [9.8, 16.4], [7.4, 15.4], [7.6, 12.4], [4.8, 10.8]], worn)
  const east = coast([[15.4, 5.2], [18.8, 4.4], [21.6, 6.6], [23.4, 10], [22, 12.6], [22.6, 15.6], [20.4, 18.2], [18.2, 17], [18.8, 13.8], [16, 12.4], [14.6, 9.2], [16.2, 7.4]], worn)
  const south = coast([[11.4, 19.6], [14.4, 18.4], [17, 20.2], [16.4, 22.8], [13.4, 23.6], [11, 21.8]], worn)
  const isles = [[[13, 15], [13.9, 14.7], [14.2, 15.7], [13.3, 16]], [[8.4, 18.8], [9.4, 18.6], [9.2, 19.8], [8.4, 19.8]], [[13.2, 3.4], [14, 3.1], [14.1, 3.9], [13.3, 4.1]], [[3.8, 13.8], [4.6, 13.4], [4.8, 14.5], [4, 14.8]], [[19.2, 20.6], [20.4, 20], [20.5, 21], [19.6, 21.5]]].map((isle) => coast(isle, { rough: 0.8 }))
  const rafters = [[18.8, 5.4], [19.8, 8.2], [19.2, 11], [20.6, 14.4]], teeth = [[6.6, 8.4], [9, 7.8], [10.6, 9.4]], cauldrons = [[12.6, 21.7], [15.2, 22.3]]
  const parts = [
    sea([west, east, south, ...isles], { lines: 4, gap: 0.17 }), waves([[1, 1], [27, 1], [27, 27], [1, 27]], { size: 0.4, gap: 1.5 }),
    river([[18.5, 9.7], [17.4, 9.8], [15.4, 10.8], [13.4, 11.6]], { width: [1, 3.4] }), river([[7.7, 8.8], [7.8, 11], [8.9, 13], [9.1, 17]], { width: [1, 3.4] }), river([[20, 9.4], [21.4, 10.4], [24.6, 11.6]], { width: [1, 3] }), river([[20.4, 14.6], [19.6, 16], [19.2, 19]], { width: [1, 3] }), river([[15.4, 21.8], [15.6, 20], [14.9, 17.6]], { width: [1, 2.6] }),
    range(rafters, { height: 1.1, breadth: 1.9 }), range(teeth, { height: 1, breadth: 1.6, seed: 3 }), range(cauldrons, { height: 0.9, breadth: 1.3, shade: 'solid' }), volcano(12.6, 23.2, 1, 0.8), hills([[7.6, 13.4], [8.8, 13.6], [9, 15.6], [8, 15.4]], { size: 0.7 }), hills([[16, 11], [18.4, 10.6], [18.4, 12.6], [17.2, 12.6]], { size: 0.7, seed: 4 }), hills([[5.8, 11.2], [7.4, 11.4], [7.4, 12], [6, 11.8]], { size: 0.6 }),
    forest([[15.8, 5.9], [17.7, 5.4], [18, 7.8], [16.6, 8.8]], { size: 0.42 }), forest([[9.6, 10.6], [11, 10.8], [11.4, 13], [9.8, 14.6]], { size: 0.42 }), forest([[20.6, 7], [22.4, 8.4], [22.8, 10], [20.8, 9]], { size: 0.42, kind: 'fir' }), forest([[15.9, 19.8], [16.8, 20.4], [16.4, 22.6], [15.8, 22.4]], { size: 0.46, kind: 'palm' }), dunes([[19, 14.8], [22.2, 14.8], [21, 17.6], [19, 17]], { size: 0.6 }), marsh([[5.6, 9.2], [6.6, 9.4], [6.8, 11], [5.6, 10.8]], { size: 0.22, gap: 0.5 }),
    place(atlas.city, 16, 10.75, 'Irrim', { size: 0.8, side: 's' }), place(atlas.tower, 13.55, 15.5, 'the Lantern', { size: 0.6, side: 's', gap: 0.76, kind: 'note' }), place(atlas.town, 9.2, 16.15, 'Sallow Port', { size: 0.6, side: 's', gap: 0.35, kind: 'note' }), place(atlas.keep, 21.1, 12.2, 'Dawnhold', { size: 0.5, side: 's', kind: 'note' }), place(atlas.town, 14.1, 19.3, 'Cinnabar', { size: 0.6, side: 's', kind: 'note' }), place(atlas.ruin, 10.2, 6.8, 'Old Hathe', { size: 0.5, side: 'w', kind: 'note' }),
    label('Hathe', [9.6, 10], { kind: 'region', spacing: 0.24 }), label('Orrowen', [16.5, 9.4], { kind: 'region', size: 0.5, spacing: 0.04 }), label('Tamsin', [13.5, 20.7], { kind: 'region', size: 0.5, spacing: 0.16 }), label('The Rafters', rafters, { kind: 'range', size: 0.52, spread: 0.84, lift: [-1.1, -2.2] }),
    label('The Midmost Sea', [[13, 8], [13.4, 12.6], [16.2, 16.6]], { kind: 'sea', size: 0.5, spacing: 0.06, at: 0.42 }), label('The Girdling Sea', [[3.4, 17], [6.2, 21], [10.2, 24.2]], { kind: 'sea', size: 0.62, spacing: 0.12 }), label('Sea of Ice', [[8, 4.6], [10, 3.4], [12.2, 3]], { kind: 'sea', size: 0.4, spacing: 0.03 }), label('The Sunrise Deeps', [[22.6, 20.4], [24.6, 16.4], [25.2, 11]], { kind: 'sea', size: 0.5, spacing: 0.08 }),
    ship(3.8, 11.4, 0.8), ship(15.9, 15.4, 0.6, { flip: true }), serpent(17.6, 24.4, 1.4), whale(6.4, 18.3, 0.9),
    label('The\nRound\nWorld', [3.1, 2.6], { kind: 'title', size: 0.9 }), rose(3.3, 24.7, 1.2), atop(dragon(25.4, 4, 2.6)), atop(ship(25.2, 25.3, 1.5)), label('from the telling of those\nwho came back', [25.1, 26.1], { kind: 'note' }),
  ]
  return { cols: 28, rows: 28, inset: 2, round: true, seed: 12, frame: { kind: 'runes', words: 'here is the round world and the sea that goes about it and beyond that no shore ' }, parts }
}

// ---- A campaign -----------------------------------------------------------
// The ground a war is fought over, surveyed: heights by their contours, two
// realms told apart by their colours, and squares to reckon marches by.
export function campaign({ seed = 1 } = {}) {
  const { coast, forest, marsh, waves } = sown(seed)
  const shore = coast([[-2, 15.2], [4, 15.8], [8, 17.6], [12, 16.4], [15, 17.2], [19, 16.2], [23, 17.4], [27, 16], [34, 16.4], [34, -3], [-2, -3]], { rough: 0.5 })
  const north = [[3, 4.4], [6.8, 3.4], [10.4, 5.2], [12.6, 4.2]], east = [[17.6, 4.6], [20.4, 6.6], [24.6, 5.6], [28.6, 7.4]], down = [[20.4, 6.6], [21.4, 10], [20.6, 12.8]]
  const wend = river([[15.8, -1], [14.8, 3.6], [15.8, 7.4], [14, 10.6], [14.8, 14], [13.6, 17.4]], { width: [4, 10] }), kell = river([[24.4, 7.6], [23.8, 10.4], [25, 13.4], [24.6, 16.8]], { width: [1.4, 5] })
  const march = [[16.4, -3], [15.6, 3.6], [16.8, 7.4], [16.2, 10.8], [17.6, 14], [17.4, 16.7]], west = [...smooth(march), [17, 21], [-3, 21], [-3, -3]], far = [...smooth(march), [17, 21], [34, 21], [34, -3]]
  const way = road([[1, 12.2], [5.2, 11.6], [9.6, 10.2], [14.6, 9.4], [18.4, 8.6], [22.8, 12.4], [28.4, 11.6], [32, 12.4]]), shorefoot = road([[5, 11.7], [7.4, 14.2], [12, 14.6], [16.8, 14.8], [22.6, 12.5]], { kind: 'path' })
  const brown = '#6e4526', field = atlas.fieldOf(31, 20, 1)
  const parts = [
    sea([shore], { lines: 4, tint: 'woad' }), waves([[1, 16], [30, 16], [30, 19], [1, 19]]), wend, kell, contours([north], { height: 7, breadth: 5.4, ink: brown }), contours([east, down], { height: 7, breadth: 5, ink: brown, seed: 4 }), squares(field, { every: 2 }),
    border(march, { kind: 'chain' }), wash(west, 'woad', { band: 0.6 }), wash(far, 'madder', { band: 0.6 }), rampart([[12.9, 5.2], [14, 6.4], [15.3, 6.6]], { every: 1.2 }), way, shorefoot, bridge(...crossing(way.course, wend.course)), ford(...crossing(shorefoot.course, wend.course)), ford(...crossing(way.course, kell.course)),
    forest([[2, 7], [6.4, 7.2], [7.8, 9.4], [4, 10.6], [1.4, 9.6]], { tint: 'verdigris' }), forest([[25.6, 9], [29.4, 9], [29.6, 10.8], [26.4, 11]], { kind: 'fir', tint: 'verdigris' }), marsh([[9.6, 14.9], [13, 15], [12.6, 16.2], [9.8, 16.2]]), scarp([[17.9, 16.1], [19.2, 15.8], [20.8, 16], [22.4, 16.6]], { drop: 0.3 }),
    place(atlas.city, 9.7, 9.9, 'Carrow', { size: 1.4, side: 'n', kind: 'city' }), place(atlas.keep, 23, 12, 'Kellhold', { size: 0.9, side: 'n' }), place(atlas.tower, 13.4, 5.9, 'Wendgate', { size: 0.8, side: 'nw', kind: 'note' }), place(atlas.village, 5.2, 11.4, 'Osier', { side: 'w' }), place(atlas.town, 28.2, 13.9, 'Marrack', { side: 's' }),
    [[6.8, 3.4], [10.3, 5], [20.3, 6.2], [24.6, 5.4]].map(([x, y]) => atlas.beacon(x, y, 0.8, { fire: atlas.RED })), [[17.9, 9.8], [18.9, 10.6], [17.7, 11.2]].map(([x, y], i) => atlas.camp(x, y, 0.62, { ink: atlas.RED, seed: i })), label('the host of\nKellhold', [18.7, 12], { kind: 'note', ink: atlas.RED }),
    label('Carrowdale', [6.4, 13], { kind: 'region', size: 0.56, spacing: 0.22 }), label('Marrack', [25.2, 2.7], { kind: 'realm', size: 0.8, spacing: 0.4 }), label('Wend', wend.course, { kind: 'water', at: 0.78 }), label('Kell', kell.course, { kind: 'water', at: 0.72 }), label('Beacon Fells', [7.4, 5.4], { kind: 'range', size: 0.4, spacing: 0.1 }), label('The Combs', [24.2, 7.2], { kind: 'range', size: 0.4, spacing: 0.1 }),
    cartouche(6.4, 17.75, [['The War of the Wend', { size: 0.62 }], 'second summer'], { kind: 'ruled', pad: 0.36 }), scaleBar(21.4, 18.3, { every: 2, count: 3, step: 1, words: 'Days on foot', size: 0.32 }), ship(16.4, 18.8, 0.8), rose(28.4, 17.6, 0.75, { points: 4, letters: 'N' }),
  ]
  return { cols: 31, rows: 20, seed: 21, parts }
}

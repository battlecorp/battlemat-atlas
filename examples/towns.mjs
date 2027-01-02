// Whole towns: a village on its green, a market town inside its walls, the harbour
// quarter of a port, and a castle with a village that laid itself out. Each returns what `townMap` is given, to be
// changed and drawn again. The names are made up. A seed gives each other houses, `keep` is
// ground to leave clear, and every district is built by way of `built`, which is given
// what makes it of a list of changes to its lots.
//
//   node examples/towns.mjs market > market.svg
import { label, rose, scaleBar, cartouche, panel, named, together } from '@battlecorp/battlemat-atlas/atlas'
import { box, crossing, inset, parted } from '@battlecorp/battlemat-atlas/core'
import * as town from '@battlecorp/battlemat-atlas/town'

const { townMap, district, block, street, plaza, fountain, well, monument, orchard, graveyard, fields, tree, trees, wall, moat, canal, water, quay, pier, crane, ship, boat, bridge, farm, windmill, watermill, temple, guildhall, tavern, townHall, haystack } = town
// A cell is thirty feet.
const scale = (x, y) => scaleBar(x, y, { every: 2, count: 3, step: 60, words: 'Feet', size: 0.34 })
const plainly = (make) => make([])
const note = (words, where, more) => label(words, where, { kind: 'note', size: 0.4, ...more })

// A few farms and cottages where a lane meets the road by a stream.
export function village({ seed = 1, keep = [], built = plainly } = {}) {
  const road = street([[-1, 9.6], [6, 9.2], [12, 10.2], [18, 9.6], [25, 10.4], [33, 9.6]], { kind: 'earth', width: 0.7 }), lane = street([[14.6, 9.9], [14, 6], [15.4, 2], [15, -1]], { kind: 'earth', width: 0.5 })
  const brook = canal([[33, 5.2], [28, 4.6], [24.8, 7], [23.6, 11], [24.8, 15], [23.6, 21]], { width: 0.7, banks: 'earth', bend: true })
  const homes = { clear: keep, wealth: 'modest', density: 0.6, trade: { house: 9, barn: 1 }, roofs: ['thatch', 'thatch', 'shingle'], paved: 'earth' }
  return {
    cols: 32, rows: 20, parts: [
      brook, road, lane, bridge(...crossing(road.course, brook.course), { kind: 'timber', width: 0.7, length: 1.5 }),
      plaza([[15.2, 7], [20.8, 6.6], [21, 9.2], [15.4, 9.2]], { kind: 'grass' }), well(17.4, 8.1), [[16, 7.4], [18.9, 7.3], [20.2, 7.2], [19.8, 8.5]].map(([x, y]) => tree(x, y, 0.42)),
      graveyard([[9.2, 3.2], [13, 3], [13.1, 7.4], [9, 7.6]]), temple(11.1, 5.2, { w: 1.5, d: 2.3, cover: 'lead', turn: 90, name: "St Osric's" }), tavern(18.6, 11.3, { turn: 180, cover: 'thatch', name: 'The Fallow Hart' }),
      built((change) => block([[2, 5.8], [8.4, 5.6], [8.6, 8.8], [2, 9]], { ...homes, fronts: [false, false, true, false], seed, change })),
      built((change) => block([[2.4, 9.85], [11.8, 10.6], [11.4, 14.2], [2.4, 13.8]], { ...homes, fronts: [true, false, false, false], seed: seed + 3, change })),
      built((change) => block([[15.4, 2], [20.6, 1.8], [20.6, 6], [14.6, 6.2]], { ...homes, fronts: [false, false, true, true], seed: seed + 6, change })),
      built((change) => block([[12.8, 10.6], [16.8, 10.1], [17, 13.8], [12.6, 14]], { ...homes, fronts: [true, false, false, false], seed: seed + 8, change })),
      farm(28, 7.7, { turn: 4 }), farm(6.4, 16.4), watermill(22.62, 13.2, { turn: -14 }), windmill(28.6, 14), haystack(27, 14.6), haystack(27.4, 15),
      fields([[25.8, 15.8], [30.4, 15.6], [30.6, 18.4], [25.6, 18.6]]), fields([[9.6, 15.2], [16, 15.4], [16.2, 18.4], [9.4, 18.2]], { seed: 5 }), fields([[1.8, 1.8], [8, 1.8], [7.8, 4.8], [1.6, 4.7]], { seed: 6 }), fields([[25.4, 11.2], [30.6, 10.8], [30.4, 12.4], [25.8, 12.6]], { seed: 8 }),
      orchard([[17.6, 15], [21.8, 14.8], [22, 18.2], [17.6, 18.4]]), trees([[21.6, 1.6], [24.6, 1.4], [24.4, 5], [22, 5.8]], { kind: ['oak', 'fir'], gap: 0.62 }), trees([[2, 14.8], [4, 15], [3.8, 17.4], [1.4, 17.2]], { gap: 0.66 }),
      note("St Osric's", [11.1, 2.6]), note('The Fallow Hart', [20.2, 12.9]), label('Osric’s Beck', brook.course, { kind: 'water', at: 0.7 }), note('to Harrowgate', [28.9, 10.7], { turn: -4 }),
      cartouche(27.1, 2.7, ['Withy End', 'and the farms about it'], { kind: 'scroll', pad: 0.45 }), scale(2, 18.2),
    ],
  }
}

// A town that grew inside its walls, about a market where four roads meet.
export function market({ seed = 11, keep = [], built = plainly } = {}) {
  const ring = [[8.4, 4.6], [15, 3.4], [23, 3.8], [29.4, 6.8], [31.2, 12.4], [29.4, 18.4], [23.6, 21.8], [15.4, 22], [9, 19.2], [6.4, 12.2]], centre = [18.4, 12.2]
  const ways = [[[19.4, -1], [19, 5], [18.6, 11]], [[18.2, 13.4], [17.4, 18], [18.4, 27]], [[-1, 13.4], [5, 12.4], [11, 12.9], [16, 12.4]], [[21, 12], [26, 12.6], [32, 11.6], [40, 12.4]]]
  const roads = ways.map((way) => street(way, { width: 0.72 })), square = box(...centre, 5.4, 3.6, -3), ditch = moat(ring, { gap: 0.55, width: 0.8 }), walls = wall(ring, { closed: true, gates: roads, cover: 'slate' })
  // The market has a side of its own for the guildhall, and the temple a green about it.
  const hall = guildhall(18.5, 9.3, { w: 2.5, d: 1.9, turn: -3, name: 'The Guildhall' }), green = box(24.4, 16.6, 4, 4.8, 32), minster = temple(24.4, 16.6, { w: 2.6, d: 3.6, turn: 32, name: 'The Minster' })
  // Each quarter between the roads is built for those who live there.
  const inner = inset(ring, 0.62)[0], kinds = [{ wealth: 'rich', density: 0.75, trade: 'market' }, { density: 0.85, trade: 'market' }, { density: 0.8 }, { wealth: 'poor', density: 0.92 }]
  const quarters = parted(inner, roads, [square, box(18.5, 9.3, 2.7, 2.2, -3)]).map((quarter, i) => built((change) => district(quarter, { ...kinds[i % 4], size: 15, squares: [green], clear: keep, change, seed })))
  return {
    cols: 38, rows: 26, parts: [
      ditch, plaza(inner, { kind: 'cobbles' }), roads, quarters, plaza(square), hall, town.market(square, { clear: [{ x: centre[0], y: centre[1], r: 0.8 }] }), fountain(...centre, 0.6), plaza(green, { kind: 'grass' }), minster,
      [[23.1, 14.3], [26.7, 16.2], [22.2, 18.4], [25.6, 19.2]].map(([x, y]) => tree(x, y, 0.36)), walls, roads.map((road) => bridge(...crossing(road.course, ditch.course), { length: 1.2, width: 0.76 })),
      fields([[1.7, 5.8], [5.4, 5.6], [4.6, 9.4], [1.6, 9.6]]), fields([[1.6, 14.6], [4.4, 14.4], [6.6, 19.2], [1.6, 19.6]], { seed: 3 }), fields([[32.6, 15.2], [36.2, 15], [36.2, 18], [31.8, 18]], { seed: 4 }), fields([[21, 23.6], [27.6, 23.4], [27.6, 24.6], [21, 24.6]], { seed: 9 }),
      farm(34.2, 8.4, { turn: 6 }), farm(10.5, 22.8, { turn: 194, cover: 'shingle' }), windmill(3.2, 11.5), orchard([[7.4, 1.5], [16.6, 1.5], [14.4, 1.9], [8.4, 2.7]]), orchard([[13.2, 23.6], [16.8, 23.9], [16.8, 24.8], [13.2, 24.8]], { seed: 2 }),
      trees([[30, 1.4], [36.8, 1.4], [36.6, 5.6], [31.6, 5]], { r: 0.3, gap: 0.68, kind: ['oak', 'fir'] }), trees([[1.4, 20.4], [5.6, 20.6], [5.4, 22], [1.4, 22]], { r: 0.3, gap: 0.68 }),
      note('The Guildhall', [18.5, 9.5]), note('The Minster', [24.5, 18.1]), note('Corn Market', [18.4, 14.36]),
      ...[['Northgate', [21.1, 3], 'middle'], ['Southgate', [19.7, 23.1], 'middle'], ['Westgate', [6.2, 11.1], 'end'], ['Eastgate', [32.7, 11.1], 'start']].map(([words, where, anchor]) => label(words, where, { size: 0.38, anchor })),
      cartouche(32.4, 21.4, ['Harrowgate', 'within the walls'], { kind: 'scroll' }), scale(2.2, 23.6), rose(3.6, 3.4, 0.95),
    ],
  }
}

// Warehouses, taverns and narrow lanes behind the quays of a port. Its harbour lies to the
// west, as it does for the port of that name on the map of the region.
export function port({ seed = 8, keep = [], built = plainly } = {}) {
  const shore = [[-1, 9.4], [7, 9], [15, 9.6], [22.6, 8.8], [22.8, 5.4], [33, 5]], front = quay(shore, { width: 0.85 }), dyke = canal([[14, 9], [14.4, 14], [13.6, 18], [14.4, 23]], { width: 1 }), square = box(21.4, 14.7, 3.8, 2.8, -4)
  const customs = townHall(26, 7.6, { turn: 180, w: 2.9, d: 2, name: 'The Custom House' }), lamp = tavern(11.2, 11.5, { turn: 180, w: 2, d: 2, name: 'The Drowned Lamp' })
  const high = [[-1, 15.6], [6, 15], [13, 15.5]], broad = [[15, 15.6], [22, 14.6], [28, 15.4], [34, 14.6]], span = (line) => bridge(...crossing(line, dyke.course), { length: 1.6, width: 0.62 })
  // The sides of a quarter that run off the sheet have no street on them.
  const row = { width: 0.85, kind: 'quay' }, towpath = { width: 0.5, kind: 'quay' }, common = { density: 0.95, trade: 'port', size: 12, clear: keep }
  const west = built((change) => district([[-1, 10.2], [7, 9.86], [13.2, 10.3], [13.3, 14], [12.6, 18], [13.3, 23], [-1, 23]], { ...common, streets: [{ line: high, width: 0.6 }], keep: [lamp], edges: [row, row, towpath, towpath, towpath, false, false], change, seed }))
  const east = built((change) => district([[15.6, 10.4], [22.4, 9.8], [23.6, 9.5], [23.7, 6.3], [33, 5.9], [33, 23], [15.3, 23], [14.6, 18], [15.4, 14]], { ...common, wealth: 'rich', streets: [{ line: broad, width: 0.6 }], keep: [customs], squares: [square], edges: [row, row, row, row, false, false, towpath, towpath, towpath], change, seed: seed + 4 }))
  return {
    cols: 32, rows: 22, ground: 'earth', parts: [
      water([[-1, -1], [33, -1], ...[...shore].reverse()]), dyke, front, west, east, span([[12.4, 15.5], [15.8, 15.6]]), span([[12.4, 10], [16.4, 9.9]]), town.market(square, { full: 1, clear: [{ x: 21.4, y: 14.7, r: 0.4 }] }), monument(21.4, 14.7, { size: 0.6 }),
      pier(3, 9.1, -92, { length: 4 }), pier(9.4, 9, -88, { length: 4.6, head: true }), pier(19.4, 9, -90, { length: 3.6 }), crane(6, 9.6, -90), crane(16.4, 9.9, -90), crane(29, 5.7, -90),
      ship(4, 6.6, -90, { length: 3 }), ship(8.3, 6.4, 92, { length: 2.6 }), ship(10.5, 6.4, -86, { length: 3.2 }), ship(18.4, 6.8, 90, { length: 2.4 }), ship(26, 3.9, 176, { length: 3.4 }), ship(14.6, 3.6, 24, { length: 3.2, sails: 'set' }), boat(12.8, 7.6, 60), boat(5.4, 3, -20), boat(21.4, 6, 95), boat(24, 2.2, 10), boat(14.1, 12.4, 82),
      note('Fish Quay', [3.2, 9.92], { turn: -2 }), note('The Drowned Lamp', [11.15, 10.24]), note('The Custom House', [26.1, 9.1]), label('Salt Dyke', dyke.course, { kind: 'water', at: 0.62, size: 0.4 }), note('Rope Market', [21.5, 16.5]),
      cartouche(26.9, 19.2, ['Saltmouth', 'the harbour quarter']), named(together(panel(5.2, 19.8, 7.4, 1.6, { kind: 'ruled' }), scale(2.2, 19.7)), 'the scale'), rose(29.2, 2.7, 0.9, { north: 90 }),
    ],
  }
}

// A castle above a river, with the village that grew up along the road to its gate. Both
// lay themselves out: the author draws the road, the water and the outline of the walls.
export function castle({ seed = 6, keep = [] } = {}) {
  const road = street([[-1, 14.4], [6, 13.4], [12, 13.4], [17, 10.4], [21.6, 8.7]], { kind: 'earth', width: 0.6 }), lane = street([[9.4, 13.5], [9, 8.4], [10.2, 3.4], [9.8, -1]], { kind: 'earth', width: 0.46 })
  const river = canal([[35, 17.4], [28, 18.4], [21, 17.8], [15, 20], [8, 19.4], [-1, 21]], { width: 1.3, banks: 'earth', bend: true })
  const hold = town.castle([[21.4, 4], [27, 2.8], [31.4, 5.6], [31.6, 11], [27.2, 14], [21.8, 13]], { ways: [{ line: [[17, 10.4], [21.6, 8.7], [26, 8]], width: 0.6 }], style: 'round', density: 0.9, clear: keep, seed })
  const below = town.village([[1, 1], [19, 1], [19.2, 9], [18.6, 16.4], [1, 17.6]], { lanes: [road, lane], green: 'pond', density: 0.85, farmed: 0.7, clear: [{ line: river.course, width: 2 }, ...keep], seed: seed + 3 })
  return {
    cols: 34, rows: 22, parts: [
      river, road, lane, below, hold, bridge(...crossing(road.line, hold.ditch.course), { kind: 'timber', width: 0.6, length: 1.15 }),
      trees([[20, 14.8], [32.6, 15], [32.6, 16.4], [20.4, 16.6]], { kind: ['oak', 'fir'], gap: 0.7 }), trees([[2, 20.6], [12, 20.4], [20, 19.4], [32, 19.6], [32.6, 21], [2, 21]], { gap: 0.72, seed: 3 }),
      label('River Tarn', river.course, { kind: 'water', at: 0.42 }), cartouche(28.4, 19.35, ['Tarnhold', 'and the village below it'], { kind: 'scroll', pad: 0.4 }), scale(2, 20.25),
    ],
  }
}

if (import.meta.filename && import.meta.filename === process.argv[1]) {
  const towns = { village, market, port, castle }, name = process.argv[2] ?? 'village'
  if (!towns[name]) throw new Error(`there is no such town as ${name}: choose from ${Object.keys(towns).join(', ')}`)
  process.stdout.write(townMap(towns[name]()))
}

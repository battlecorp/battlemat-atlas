# Map graphics reference

Find an object by its name or appearance. Each caption gives the style and function.
Follow a signature to its implementation, or open the [gallery examples](../examples/samples.mjs)
to see the exact arguments. Each picture is scaled to fit its space.

| Browse by subject | Paint examples | Ink examples |
| --- | --- | --- |
| [Ground, floors and paper](#ground-floors-and-paper) | Grass, earth, sand, crag, sea, boards, stone | Dungeon sheet, aged paper |
| [Trees, rocks and water](#trees-rocks-and-water) | Broadleaf, pine, stump, reeds, road, stream | Rubble, pool, fungi, dripstone |
| [Wild country](#wild-country) | Woodland, tundra, jungle, swamp, savanna, volcano, clearings | — |
| [Trees of every kind](#trees-of-every-kind) | Oak, birch, willow, palm, mangrove, acacia, dead and fallen trees | — |
| [Moving water](#moving-water) | Rapids, waterfall, shallows, stepping stones, footbridge, lava | — |
| [Broken rock](#broken-rock) | Rock shelf, ravine, fissure, scree, cave mouth | — |
| [Ground cover](#ground-cover) | Leaf litter, moss, brambles, mud, tracks | — |
| [Arranged scenes](#scenes-that-arrange-themselves) | Camp, market and temple from one layout | The same layouts |
| [Camps](#camps) | Three tents, palisade, lookout, torch | The same, cart, rack |
| [Markets](#markets) | Stalls with seven kinds of goods, fountain | Stall, fountain, well |
| [Ruins](#ruins) | Standing, broken and fallen columns, low walls, paving | The same |
| [Wild country in ink](#wild-country-in-ink) | — | Trees, undergrowth, ledges, ravines, scree, streams |
| [Heights and slopes](#heights-and-slopes) | Hills, ledges and snow from one field of heights, a mountain pass | The same ground, hatched |
| [Light and dark](#light-and-dark) | Camp at dusk and by night, a dark cellar, a taproom by candlelight | A wash of ink beyond the lamps |
| [Inside the buildings](#from-one-map-to-the-next) | Any house, tavern or temple of a town with its rooms, walls, doors and windows | The same rooms, and a cellar under them |
| [Ships and the sea](#ships-and-the-sea) | A brig boarded, a wreck on a reef, four ships from one function | Plans of every deck |
| [On deck](#on-deck) | Masts, sails, rigging, cannon, helm, capstan, anchor, hatches, boat, gangplank | The same |
| [Below deck](#below-deck) | Bulkheads, bars, bunks, hammocks, stove, laid tables | The same, cabin door |
| [Reefs and waves](#reefs-and-waves) | Waves, whirlpool, shoals, rocks, coral, wake, flotsam | The same |
| [Walls and doors](#walls-and-doors) | Rampart, tower, wooden, secret and iron doors | Arch, door, gate, secret and vault doors |
| [Rooms, passages and crossings](#rooms-passages-and-crossings) | Rectangular floor plans | Round rooms, caves, chasms, bridges |
| [Furniture](#furniture) | Round table, stool, chair, bookcase, rug | Desk, bed, bench, post |
| [Supplies and transport](#supplies-and-transport) | Keg, open chest, well, cart | Barrel, crate, tent, boat |
| [Weapons and training](#weapons-and-training) | Sword, shield, target, arena | — |
| [Fire and tavern details](#fire-and-tavern-details) | Campfire, brazier, fireplace, mug, cat | Fire symbol |
| [Crypts and treasure](#crypts-and-treasure) | Sarcophagus, statue, cobweb, gem | Coffin, niches, bones, hoard |
| [Lettering and shapes](#lettering-and-shapes) | Pin plate, label, banner, curve | Compass, notes, polygons, arcs |

A third style, **Atlas**, draws [maps of lands](#maps-of-lands), from a parish to a whole world.
A fourth, **Town**, draws [plans of towns](#towns), and can lay out their streets and houses for you.

| Browse the atlas | Examples |
| --- | --- |
| [Whole maps](#maps-of-lands) | Region, round world, parish, campaign map, treasure map |
| [High ground](#high-ground) | Mountain, range, volcano, hills, contours, hachures, scarp |
| [Seas, lakes and rivers](#seas-lakes-and-rivers) | Ragged coast, ripples, tinted shallows, tributary, waves |
| [Woods, fields and wastes](#woods-fields-and-wastes) | Seven kinds of tree, forest, plowland, marsh, dunes |
| [Roads, borders and color](#roads-borders-and-color) | Road, track, path, bridge, ford, border, long wall, wash |
| [Towns and landmarks](#towns-and-landmarks) | Village, city, keep, tower, ruin, standing stones, cave, camp |
| [Names and runes](#names-and-runes) | Lettering for realms, ranges, seas, rivers and towns |
| [Frames, titles and compasses](#frames-titles-and-compasses) | Frame, title scroll, compass, scale, squares, arrow, hand |
| [Ships and beasts](#ships-and-beasts) | Ship, sea serpent, whale, dragon, spider, web, birds |

| Browse the town | Examples |
| --- | --- |
| [Whole towns](#towns) | Market town inside its walls, village, harbor quarter of a port |
| [Districts and blocks](#districts-and-blocks) | Medieval, ruled and radial streets, built up from a boundary and a seed |
| [Villages and castles](#villages-and-castles) | Village along its lanes, castle with its keep, ward and moat |
| [Buildings](#buildings) | House, shop, tavern, warehouse, guildhall, temple, town hall, barn, shed |
| [Roofs](#roofs) | Gabled, hipped and pointed roofs, six coverings, dome, terrace, chimney |
| [Streets and squares](#streets-and-squares) | Street, steps, square, market stalls, fountain, well, monument |
| [Gardens and greens](#gardens-and-greens) | Trees, hedge, three gardens, orchard, graveyard, fields |
| [Walls and gates](#walls-and-gates) | Wall with towers, bastion, gatehouse |
| [Waterside](#waterside) | Harbor, canal, moat, quay, pier, crane, bridges, ships, shipyard |
| [Farms and mills](#farms-and-mills) | Farm, windmill, watermill, haystack, fence |

See also [using the drawings](#using-the-drawings), [geometry and helpers](#geometry-and-helpers)
and [when to add a drawing](#contributing-a-drawing).

## Using the drawings

**Paint** uses 70 pixels per cell. **Ink**, **Atlas** and **Town** use 50 pixels per cell.
Each style has its own entry point, such as `@battlecorp/battlemat-atlas/paint`.
The [library guide](../README.md) shows how to draw complete maps.

```js
import { paint, ink, rng } from '@battlecorp/battlemat-atlas'

const r = rng(7)
const grove = paint.fieldMap({
  cols: 12, rows: 8, ground: 'grass',
  body: paint.tree(3, 4, 1.3, r, { hue: 30 }) + paint.pine(7, 3, 1, r),
})

// Pass this callback as the furniture option to an ink sheet.
const furniture = () => ({
  under: ink.pool(4, 6, 1.5, 1),
  over: ink.desk(7, 4) + ink.papers(7.7, 4.4, 4),
})
```

- Positions start at the top left. `x` increases east and `y` south. Dimensions
  are in cells unless marked as pixels. A rectangle is `[x, y, w, h]` with its
  origin at the top left. A point is `[x, y]`. A list of points traces a path.
- Most props return SVG fragments. Concatenate them in drawing order. Shapes
  drawn later cover earlier ones. `turn` is clockwise in degrees.
- In Paint, `r` is a generator from [`rng(seed)`](../src/core/random.mjs#L3). Pass the function
  itself. In Ink, `r` means radius and `seed` is a number. Use a fixed seed to
  repeat a drawing.
- To put both styles in one picture, wrap them in Paint's `svg` and set Ink
  drawings in `<g transform="scale(1.4)">` to match its cells. For Ink's
  lettering and old paper, add `<defs>${fontFaces()}${paperDefs()}</defs>` too.
- `?` marks an optional argument. Braces show keys in a single options object.
  In the [sample code](../examples/samples.mjs), `p('tree', ...)` calls the Paint
  function `tree(...)`, `i('bed', ...)` calls the Ink function `bed(...)`,
  `a('range', ...)` calls the Atlas function `range(...)` and `t('house', ...)`
  calls the Town function `house(...)`.

## Ground, floors and paper

![Ten outdoor surfaces, stone and board floors, a dungeon sheet and aged paper](gallery/maps.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`fieldMap({ cols, rows, ground?, seed?, body?, plates?, lighting?, title?, vignette? })`](../src/paint/maps.mjs#L159) | Open country. Choose a `ground`: `grass` (default), `earth`, `sand`, `crag`, `tundra`, `jungle`, `swamp`, `savanna`, `volcanic` or `sea`. Pass an object like one in `GROUNDS` for a ground of your own. Put SVG in `body`. Set `vignette: false` for even edges. |
| Paint | [`floorPlan(cols, rows, rooms)`](../src/paint/maps.mjs#L38) | Union of floor rectangles. Returns `isFloor(x, y)` and merged boundary segments in `edges` for the stone map and mat walls. |
| Paint | [`stoneMap({ plan, seed?, under?, over?, doors?, plates?, lights?, lighting?, title? })`](../src/paint/maps.mjs#L66) | Flagstones, solid rock, cracks, moss and walls. Layer rugs in `under`, furniture in `over` and door artwork in `doors`. |
| Paint | [`boardsMap({ cols, rows, room, seed?, under?, over?, doors?, windows?, plates?, lights?, lighting?, title? })`](../src/paint/maps.mjs#L189) | Timber room. Each window is `[x, y, length, vertical]` and casts daylight. |
| Ink | [`sheet({ plan, shapes, furniture?, clearings?, labels?, margins?, lighting? })`](../src/ink/sheet.mjs#L267) | Complete ink map with hatching, wear, grid, doors, numbering and frame. `furniture()` returns `{ under, over }`. `margins()` returns SVG. |
| Ink | [`paper(width, height, seed?)`](../src/ink/sheet.mjs#L28) | Backing and overlays in **pixels**. Sandwich the artwork between `under` and `over`. |
| Ink | [`paperDefs(seed?)`](../src/ink/sheet.mjs#L19) | Grain, mottling, bleaching and edge filters for the SVG `<defs>`. Use the same seed as `paper`. |

Paint `plates` are pin cells `[x, y]`. Stone lights are `[x, y, radius]` and include
a brazier unless a fourth value is `false`. Board lights give a glow only.
Ink `clearings` reserve unhatched space using `{ x, y, w, h }` or `{ x, y, r }`.
Place numbers with `labels: { roomId: [x, y] }`, especially for numbered caves.

## Trees, rocks and water

![Broadleaf trees in green and autumn colors, pine, undergrowth, cliffs, water, fungi, nest and feather](gallery/terrain.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`tree(x, y, radius, r, { hue, kind }?)`](../src/paint/terrain.mjs#L10) | Broadleaf canopy seen from above. Set `hue` for autumn foliage or reduce the radius for bushes. See [other kinds](#trees-of-every-kind). |
| Paint | [`pine(x, y, radius, r)`](../src/paint/terrain.mjs#L46) | Conifer with tiers of pointed branches. |
| Paint | [`stump(x, y, size?)`](../src/paint/terrain.mjs#L71) | Cut trunk with growth rings. |
| Paint | [`logSeat(x, y, turn?, length?)`](../src/paint/terrain.mjs#L83) | Felled log for seating. |
| Paint | [`reeds(x, y, r, n?)`](../src/paint/terrain.mjs#L93) | Cluster of rushes. `n` controls stem count. |
| Paint | [`flowers(x, y, spread, r, color?)`](../src/paint/terrain.mjs#L69) | Small flower patch with fixed or randomly chosen petals. |
| Paint | [`flowerPatch(x, y, spread, r, color?)`](../src/paint/terrain.mjs#L61) | Same flowers with position and spread in **pixels**. |
| Paint | [`boulder(x, y, size, r, { hue, sat, light }?)`](../src/paint/terrain.mjs#L106) | Faceted rock. Adjust the stone's color, saturation and lightness. |
| Paint | [`rubble(x, y, r, n?, spread?)`](../src/paint/terrain.mjs#L128) | Scattered loose stones. Choose the count and extent. |
| Ink | [`rubble(x, y, radius, n, seed?, { dark }?)`](../src/ink/props.mjs#L45) | Heap of stone. Use `dark: true` for coal or slag. |
| Paint | [`snow(x, y, w, h, r)`](../src/paint/terrain.mjs#L259) | Irregular snow patch centered at `x, y`. Width and height arguments are approximate radii. |
| Paint | [`cliff(edge, cols, rows, r)`](../src/paint/terrain.mjs#L267) | Trace points from top to bottom. The drop, distant river and clouds are to the right. |
| Paint | [`road(points, width, r, { fill, edge, ruts, verge }?)`](../src/paint/terrain.mjs#L304) | Dirt road with wheel tracks, stones and grass. Disable ruts or verge independently. |
| Paint | [`stream(points, width?, { bank }?)`](../src/paint/terrain.mjs#L363) | Winding brook with a colored bank. |
| Paint | [`water(points, r, { bank, rushes, pads, rocks, murk }?)`](../src/paint/terrain.mjs#L332) | Closed pond. Set counts for rushes, lily pads and rocks. Raise `murk` toward 1 for a bog. |
| Ink | [`water(points, seed?, { density, shore }?)`](../src/ink/props.mjs#L89) | Closed shoreline with waves. Set wave density or hide the shore. |
| Ink | [`pool(cx, cy, rx, ry?, seed?, { rough, density, shore }?)`](../src/ink/props.mjs#L103) | Round or elliptical pool. Increase `rough` for an uneven bank. |
| Ink | [`mushroom(x, y, r)`](../src/ink/props.mjs#L124) | One cap. Radii over 0.3 show gills. |
| Ink | [`mushrooms(cx, cy, rx, ry, n, seed?)`](../src/ink/props.mjs#L129) | Scatter `n` caps in an ellipse. |
| Ink | [`dripstone(cx, cy, radius, n, seed?)`](../src/ink/props.mjs#L136) | Cluster of cave formations marked by rings and dots. |
| Ink | [`crystal(x, y, s?, turn?)`](../src/ink/props.mjs#L142) | Diamond split by a facet. `s` sets half the height. The current drawing stays upright even when `turn` is supplied. |
| Paint | [`nest(x, y, radius, r)`](../src/paint/terrain.mjs#L233) | Woven nest with three speckled eggs. |
| Paint | [`feather(x, y, turn?, color?)`](../src/paint/terrain.mjs#L254) | Single feather with a dark shaft. |

Use a smaller `tree` for shrubs. Mix `tree` and `pine` to vary the canopy.

## Wild country

![A river falls into a pool below a rock shelf, runs over rapids and passes under a footbridge, with a cave, scree and a ravine](gallery/wild-gorge.jpg)

Give a piece of ground and a kind of country, and `woodsOf` works out what grows and
lies on it. It returns a layout, which is plain data. `scene` draws it.

```js
import { rng, woodsOf } from '@battlecorp/battlemat-atlas/core'
import { fieldMap, road, scene } from '@battlecorp/battlemat-atlas/paint'

const r = rng(7)
const trail = { line: [[-1, 6], [5, 5], [15, 3]], width: 1.2 }
const wood = woodsOf([[-1, -1], [15, -1], [15, 10], [-1, 10]], { biome: 'woodland', paths: [trail], seed: 3 })
const art = scene(wood)
const svg = fieldMap({ cols: 14, rows: 9, ground: wood.ground, body: art.ground + road(trail.line, 1.1, r) + art.low + art.high })
```

- **What you place stays put.** Growth keeps off everything in `keep`, `paths` and `clear`.
- **Changes stay local.** Each thing gets its place and seed from the ground it stands on.
  Clear one corner, and the rest of the wood does not move.
- **More adds, and never reshuffles.** The trees at `density: 0.4` still stand at `0.8`.
- **The layout is yours to edit.** Filter or change `wood.things` before you draw them.

| Tundra | Jungle |
| --- | --- |
| ![Heath, boulders and old snow, with wolf tracks and a stream](gallery/wild-tundra.jpg) | ![Palms and broad trees over a pool below a waterfall](gallery/wild-jungle.jpg) |

| Swamp | Savanna |
| --- | --- |
| ![Boardwalks over mud and dark pools between mangroves and dead trees](gallery/wild-swamp.jpg) | ![Acacias around a waterhole with trodden mud and hoof tracks](gallery/wild-savanna.jpg) |

| Volcano |
| --- |
| ![Lava streams between charred trees, with stepping stones across](gallery/wild-volcano.jpg) |

[The source of these maps](../examples/wilds.mjs) shows how to set your own features among the growth.

The ground cover changes a place without moving it. This is one clearing drawn six times:

![The same clearing with leaf litter, moss, roots, brambles, mud and tracks](gallery/wild-clearing.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`woodsOf(area, { biome, density, age, keep, paths, clear, seed }?)`](../src/core/wilds.mjs#L35) | Layout of wild growth. `biome` is a name in `BIOMES`: `woodland`, `pinewood`, `tundra`, `jungle`, `swamp`, `savanna` or `volcanic`. `density` and `age` run from 0 to 1. Old trees are larger, and some have died or fallen. Returns `{ biome, ground, things }`. |
| Core | [`clearingOf(area, { glade, cover, … }?)`](../src/core/wilds.mjs#L67) | Layout of a wood with a clearing in it. `glade` is its outline. `cover` lists what lies there: `leaves`, `moss`, `roots`, `brambles`, `mud`, `tracks`. Takes the options of `woodsOf` too. |
| Core | [`blob(x, y, rx, ry?, { seed, rough, sides }?)`](../src/core/wilds.mjs#L30) | Outline with a wandering edge, for ponds, patches and glades. |
| Core | [`site(area, { keep, paths, clear, seed }?)`](../src/core/compose.mjs#L23) | Ground to arrange things on yourself. `free(place, room)` tests a place, `take(...things)` fills it, and `strew(gap, make, options)` finds places for many things. |
| Core | [`chosen(weights, luck)`](../src/core/compose.mjs#L72) | Pick a name from a table of weights such as `{ oak: 3, birch: 1 }`. |
| Paint | [`scene(...layouts)`](../src/paint/scenes.mjs#L50) | Draw layouts. Use the result as a string, or place its `ground`, `low` and `high` layers among your own drawings. Add things of your own as `{ svg, layer, x, y }`. `THINGS` lists the kinds it can draw. |

### Trees of every kind

![Oak, birch, willow, fir, palm, mangrove, acacia and dead tree, with a fallen tree, roots and a fern](gallery/wild-trees.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`tree(x, y, radius, r, { kind, hue }?)`](../src/paint/terrain.mjs#L10) | Set `kind` to `broadleaf` (default), `oak`, `birch`, `willow`, `fir`, `palm`, `mangrove`, `acacia` or `dead`. `hue` recolors the leaves. A dead tree with a `hue` is charred. |
| Paint | [`fallenTree(x, y, turn, length, r, { hue, moss }?)`](../src/paint/woods.mjs#L138) | Trunk with torn roots at one end and broken boughs at the other. Set `hue` if it still has its leaves. |
| Paint | [`roots(x, y, radius, r, { count, color }?)`](../src/paint/woods.mjs#L131) | Roots spreading from a trunk. Draw them before the tree. |
| Paint | [`fern(x, y, radius, r, { hue, light }?)`](../src/paint/woods.mjs#L153) | Fern, or any low plant with fronds. |

### Moving water

![Rapids, a waterfall, shallows, stepping stones, plank and rope bridges, and lava](gallery/wild-waters.jpg)

Draw a `stream` or some `water` first, and lay these over it.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`rapids(points, width, r, { white, rocks }?)`](../src/paint/rapids.mjs#L16) | White water along part of a stream, the way it runs. Use the stream's width. `rocks` is how many stand in each cell of its length. |
| Paint | [`waterfall(x, y, turn, width, r, { height, mist, rocks }?)`](../src/paint/rapids.mjs#L49) | Water going over an edge at `x, y`. It falls down the page at turn 0. `height` is its length on the page. |
| Paint | [`shallows(points, r, { bed, bank }?)`](../src/paint/rapids.mjs#L75) | Water you can wade, as an area. Lay it over a stream for a ford, or give it a `bank` to stand alone. |
| Paint | [`steppingStones(points, r, { size, gap, light, wet }?)`](../src/paint/rapids.mjs#L96) | Flat stones along a line, `gap` cells apart. |
| Paint | [`footbridge(from, to, r, { width, ropes, missing }?)`](../src/paint/rapids.mjs#L107) | Plank bridge between two points. Set `ropes: true` for a rope bridge. `missing` is the share of planks that are gone. |
| Paint | [`lava(points, width, r, { pool, crust }?)`](../src/paint/cover.mjs#L97) | Molten rock along a line, or over an area with `pool: true`. `crust` is how much of it has cooled. |

### Broken rock

![Rock shelves, ravines dry and with a torrent, a fissure with and without fire, scree and a cave mouth](gallery/wild-rocks.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`ledge(points, r, { side, drop, rough, hue, sat, light, stones, seed }?)`](../src/paint/rocks.mjs#L38) | Rock shelf along a line. The ground drops to the right of its direction, or to the left with `side: -1`. `drop` is the width of the face in cells. Above 0.7 it falls in two steps. |
| Paint | [`ravine(points, width, r, { floor, rough, hue, sat, light, seed }?)`](../src/paint/rocks.mjs#L56) | Cleft along a line. Add a third number to a point, from 0 to 1, to narrow it there. Set `floor: 'water'` for a torrent. |
| Paint | [`fissure(points, width, r, { glow, branches, seed }?)`](../src/paint/rocks.mjs#L76) | Crack that closes at both ends. Set `glow` to a color for fire below. |
| Paint | [`scree(area, r, { fall, size, density, hue, sat, light }?)`](../src/paint/rocks.mjs#L91) | Slope of loose stones. `fall` is the way down in degrees, with 90 toward the bottom of the page. |
| Paint | [`caveMouth(x, y, turn, width, r, { depth, hue, sat, light }?)`](../src/paint/rocks.mjs#L111) | Opening in a mass of rock. It faces down the page at turn 0. |

### Ground cover

![Leaf litter, moss, brambles, dry and wet mud, a verge, and tracks of boots, hooves, paws, claws and wheels](gallery/wild-cover.jpg)

Each of these takes an area, except for `verge` and `tracks`, which follow a line.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`leaves(area, r, { density, hues, size }?)`](../src/paint/cover.mjs#L21) | Fallen leaves. `hues` gives the two ends of their color range. |
| Paint | [`moss(area, r, { density, hue }?)`](../src/paint/cover.mjs#L36) | Cushions of moss that run together. |
| Paint | [`brambles(area, r, { density, berries, hue }?)`](../src/paint/cover.mjs#L45) | Arching thorny canes, with or without berries. |
| Paint | [`mud(area, r, { wet, color }?)`](../src/paint/cover.mjs#L60) | Bare mud. `wet` runs from 0, dried and cracked, to 1, with standing water. |
| Paint | [`tracks(points, r, { kind, stride, color, opacity, scale }?)`](../src/paint/cover.mjs#L83) | Prints along a line in the direction of travel: `boots`, `hooves`, `paws`, `claws` or `wheels`. |
| Paint | [`verge(points, r, { gap, stones, hue }?)`](../src/paint/cover.mjs#L109) | Grass and stones along the edge of water or a wood. |

## Scenes that arrange themselves

![Tents, stores and torches around a campfire in a wood, with a cart across the trail](gallery/scene-camp.jpg)

A camp, a market and a temple each work out where their parts go, and return a layout.
Paint and Ink draw the same layout, so a battle map and its pen copy always agree:

```js
import { box, campOf } from '@battlecorp/battlemat-atlas/core'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'

const trail = { kind: 'road', line: [[-1, 12], [8, 9], [11, 8]], width: 1.2 }
const camp = campOf(box(11, 7.5, 18, 12), { style: 'bandits', density: 0.8, paths: [trail], seed: 6 })
const battle = paint.fieldMap({ cols: 22, rows: 15, ground: 'grass', body: String(paint.scene(trail, camp)) })
const plan = ink.openSheet({ cols: 22, rows: 15, body: ink.scene(trail, camp) })
```

| The camp in ink | A temple in the jungle |
| --- | --- |
| ![The same camp as a pen drawing](gallery/plan-camp.jpg) | ![Broken columns and walls on a stepped floor, with ferns growing through](gallery/scene-temple.jpg) |

| Market day | The temple in ink |
| --- | --- |
| ![Rows of striped stalls around a statue and four braziers](gallery/scene-market.jpg) | ![The same temple as a pen drawing](gallery/plan-temple.jpg) |

[The source of these maps](../examples/scenes.mjs) combines camps, woods and things the
author placed by hand. The same file holds the pass and the lit camp further down.

- **What you place stays put.** Everything keeps off `keep`, `paths` and `clear`.
- **Ways stay open.** Nothing blocks a path into a camp, the front of a stall or the way from
  a temple's steps to its altar.
- **More adds, and never reshuffles.** Raise `density` and every tent or stall that stood
  still stands. Small stores may give way to a new one.
- **Worse only breaks.** Lower `condition` and more tents fall or columns break. None recovers.
- **Changes stay local.** A new building in one corner leaves the other corners as they were.

A thing in a layout is plain data, such as `{ kind: 'tent', x, y, turn, w, d, seed }`. You can
save it as JSON, change it, or add your own. Give one layout's `things` to another as `keep`,
and the two make room for each other. `THINGS` in each style lists the kinds it draws. Ink
leaves out kinds that only color the ground, such as moss.

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`campOf(area, { style, density, condition, hearth, paths, keep, clear, seed }?)`](../src/core/scenes.mjs#L43) | Camp about a fire. `style` is `bandits`, `soldiers` or `travellers`. `hearth` places the fire. Returns `{ area, hearth, entrances, things }`, with an entrance as `[x, y, heading]` for each path that comes in. |
| Core | [`marketOf(area, { style, density, wealth, middle, paving, aisle, paths, keep, clear, seed }?)`](../src/core/scenes.mjs#L113) | Market of stalls in `rows` or in a `ring`. `wealth` is `poor`, `modest` or `rich`, and sets the goods. `middle` is `well`, `fountain`, `statue` or `false`. `aisle` is the width of the walks. A stall has its `outline` and the strip in `front` of its counter. |
| Core | [`templeOf(x, y, { style, w, d, turn, condition, age, biome, keep, seed }?)`](../src/core/scenes.mjs#L151) | Temple about a point, `columned`, `round` or a `hall`. `condition` breaks it and `age` overgrows it. Its steps face down the page until you `turn` it. Returns `{ outline, floor, altar, entrance, way, things }`. |
| Core | [`entriesOf(area, paths)`](../src/core/compose.mjs#L52) | Where paths come into an area, each as `[x, y, heading]` with the heading inward in degrees. |
| Core | [`picture(layouts, drawn)`](../src/core/compose.mjs#L94) | Draw layouts in a style of your own. `drawn` maps each kind to `[layer, draw]`, where `draw(thing, r)` returns SVG and `layer` is `ground`, `low` or `high`. |
| Ink | [`scene(...layouts)`](../src/ink/scenes.mjs#L45) | Draw layouts in pen and ink. Works like `scene` in Paint. |
| Ink | [`openSheet({ cols, rows, ground, body, margins, grid, lighting, seed })`](../src/ink/scenes.mjs#L52) | A whole sheet of open ground, without rock around it. `body` can be a scene, and the grid then shows on its floors. `margins` holds lettering. |

### Camps

![Tents, a bedroll, a palisade, a lookout and a torch in both styles, with a cart and a rack in ink](gallery/kit-camps.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`tent(x, y, turn, r, { kind, w, d, color, trim, worn, down }?)`](../src/paint/camps.mjs#L22) | `ridge`, `bell` or `lean`, open down the page until turned. `worn` from 0 to 1 patches the canvas. `down: true` for a collapsed one. |
| Ink | [`shelter(x, y, turn?, { kind, w, d, down, seed }?)`](../src/ink/outdoors.mjs#L68) | The same tents in ink. |
| Paint / Ink | [`bedroll(x, y, turn, r, { color }?)`](../src/paint/camps.mjs#L58) · [`bedroll(x, y, turn?)`](../src/ink/outdoors.mjs#L80) | Bedroll with its pillow up the page. |
| Paint / Ink | [`palisade(points, r, { post, gone, color }?)`](../src/paint/camps.mjs#L65) · [`palisade(points, { post, gone, seed }?)`](../src/ink/outdoors.mjs#L82) | Sharpened posts along a line. `gone` is the share that is missing. |
| Paint / Ink | [`lookout(x, y, turn, r, { size, flag }?)`](../src/paint/camps.mjs#L78) · [`lookout(x, y, turn?, size?)`](../src/ink/outdoors.mjs#L84) | Raised platform with a ladder. `flag` is a color. |
| Paint / Ink | [`torch(x, y, { lit, reach }?)`](../src/paint/camps.mjs#L84) · [`torch(x, y, { lit }?)`](../src/ink/outdoors.mjs#L85) | Torch on a post. `reach` is how far its glow spreads. |
| Ink | [`cart(x, y, turn?)`](../src/ink/outdoors.mjs#L87) · [`rack(x, y, w?, turn?)`](../src/ink/outdoors.mjs#L88) | Cart with two shafts, and a rack of spears and swords. |

### Markets

![Stalls with fruit, bread, fish, cloth, pots, arms and potions, a blanket and a fountain in both styles, and an ink well](gallery/kit-market.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint / Ink | [`stall(x, y, turn, r, { w, d, goods, colors, awning }?)`](../src/paint/camps.mjs#L103) · [`stall(x, y, turn?, { w, d, seed }?)`](../src/ink/outdoors.mjs#L92) | Counter under a striped awning. `goods` is `fruit`, `bread`, `fish`, `cloth`, `pots`, `arms` or `potions`, as listed in `WARES`. `colors` is a pair. |
| Paint / Ink | [`blanket(x, y, turn, r, { w, d, goods, color }?)`](../src/paint/camps.mjs#L115) · [`blanket(x, y, turn?, { w, d, seed }?)`](../src/ink/outdoors.mjs#L96) | Goods laid out on a cloth. |
| Paint / Ink | [`fountain(x, y, radius, r, { hue, light }?)`](../src/paint/camps.mjs#L121) · [`fountain(x, y, r?)`](../src/ink/outdoors.mjs#L99) | Round basin with a jet. |
| Ink | [`well(x, y, r?)`](../src/ink/outdoors.mjs#L100) | Well with a beam across it. |

### Ruins

![Standing, broken and fallen columns, whole and low walls, paving and a stepped floor in both styles](gallery/kit-ruins.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint / Ink | [`column(x, y, radius, r, { state, turn, length, hue, sat, light }?)`](../src/paint/ruins.mjs#L15) · [`column(x, y, r?, { state, turn, length, seed }?)`](../src/ink/outdoors.mjs#L106) | `standing`, `broken` or `fallen`. A fallen one lies along `turn`. |
| Paint / Ink | [`stoneWall(points, width, r, { low, hue, sat, light }?)`](../src/paint/ruins.mjs#L75) · [`stoneWall(points, width?, { low }?)`](../src/ink/outdoors.mjs#L135) | Wall of blocks along a line. `low: true` for what is left of one. |
| Paint / Ink | [`paved(area, r, { kind, gone, bed, size, hue, sat, light }?)`](../src/paint/ruins.mjs#L43) · [`paved(area, { size, gone, seed }?)`](../src/ink/outdoors.mjs#L116) | Paving of `flags` or `cobbles` over any area. `gone` is the share of stones that are missing, and `bed` the color under them. |
| Paint / Ink | [`podium(area, { steps, tread, hue, sat, light }?)`](../src/paint/ruins.mjs#L68) · [`podium(area, { steps, tread }?)`](../src/ink/outdoors.mjs#L130) | Raised floor with steps down on all sides. |

### Wild country in ink

![Nine kinds of tree, undergrowth, a boulder, a log, ledges, ravines, a fissure, scree, a stream, a cave mouth and a scene in ink](gallery/kit-woods.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Ink | [`crown(x, y, r, { kind, seed }?)`](../src/ink/outdoors.mjs#L21) | Tree from above. `CROWNS` lists the kinds, which are those of `tree` in Paint. |
| Ink | [`sprig(x, y, r?, { kind, seed }?)`](../src/ink/outdoors.mjs#L40) | Undergrowth: `fern`, `bush`, `heath`, `tussock`, `reeds` or `flowers`. |
| Ink | [`boulder(x, y, r?, { seed }?)`](../src/ink/outdoors.mjs#L49) · [`log(x, y, turn?, length?, thick?)`](../src/ink/outdoors.mjs#L55) | Faceted stone, and a felled trunk. |
| Ink | [`ledge(points, { side, drop, rough, seed }?)`](../src/ink/rocks.mjs#L36) | Rock shelf with strokes down its face. The ground drops to the right of the line, or to the left with `side: -1`. |
| Ink | [`ravine(points, width, { floor, rough, seed }?)`](../src/ink/rocks.mjs#L45) · [`fissure(points, width?, { branches, seed }?)`](../src/ink/rocks.mjs#L54) | Black cleft, with `floor: 'water'` for a torrent, and a branching crack. |
| Ink | [`scree(area, { fall, size, seed }?)`](../src/ink/rocks.mjs#L62) · [`stream(points, width?, { seed }?)`](../src/ink/rocks.mjs#L75) | Loose stones, larger toward the way they `fall`, and a stream between its banks. |
| Ink | [`footbridge([ax, ay], [bx, by], { width, ropes, seed }?)`](../src/ink/outdoors.mjs#L58) | Planks from one place to another. `ropes: true` for a rope bridge. |
| Ink | [`caveMouth(x, y, turn?, width?, { depth, seed }?)`](../src/ink/rocks.mjs#L84) | Way into the rock. It opens down the page until you `turn` it. |

## Heights and slopes

![A road past a camp, over a timber bridge and between snowy ledges](gallery/scene-pass.jpg)

`terrain` works out how high the ground is everywhere, from the hills, ridges and valleys
you give it. Every style draws from that one field, so ledges, shadows and contours agree:

```js
import { reliefOf, terrain } from '@battlecorp/battlemat-atlas/core'
import { contours } from '@battlecorp/battlemat-atlas/atlas'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'

const road = { kind: 'road', line: [[-1, 9], [8, 7], [17, 4]], width: 1.2 }
const land = terrain([-1, -1, 17, 12], [
  { hill: [4, 3], r: 4.5, height: 3 },
  { ridge: [[9, 11], [17, 9]], breadth: 6, height: 3 },
  { valley: road.line, width: 1.6, edge: 1.4 },
], { seed: 4 })
const relief = reliefOf(land, { every: 1 })
const battle = paint.fieldMap({ cols: 16, rows: 11, body: String(paint.scene(relief, road)) })
const plan = ink.openSheet({ cols: 16, rows: 11, body: ink.scene(relief, road) })
const hills = contours(land, { step: 0.4 })
```

![The same ground as painted ledges, pen strokes and contours, with shade, a contour and snow in Paint and Ink](gallery/kit-relief.jpg)

Heights are in cells. Forms are applied in order. A `valley`, a `level` or a `tilt` lies exactly
where you put it. The others wander at their edges, as `rough` says.

| Form | What it does |
| --- | --- |
| `{ hill: [x, y], r, height }` | A rounded top, `r` cells from its middle to its foot. |
| `{ ridge: line, breadth, height }` | A long hill along a line. |
| `{ plateau: area, height, edge }` | A flat top with sides `edge` cells across. |
| `{ hollow: area, depth, edge }` | The same, sunk into the ground. |
| `{ valley: line, width, floor, edge }` | Cut down to the height `floor` along a line. |
| `{ level: area, at, edge }` | Made level at the height `at`, or at the height of its middle. |
| `{ tilt: degrees, rise }` | Rises by `rise` for each cell in that direction. |

`passOf` builds a whole mountain pass this way. Its road stays level all the way. Whatever you
put in `keep` or `clear` gets level ground of its own, as far as the bank of the road.

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`terrain(area, forms, { step, rough, seed }?)`](../src/core/terrain.mjs#L70) | Field of heights over an area or `[left, top, right, bottom]`. Read one with `reading(land, x, y)`. |
| Core | [`reliefOf(land, { every, from, steep, light, low, shade, contours, seed }?)`](../src/core/terrain.mjs#L121) | Ledges, slopes and shadows for `scene`, as `{ land, things }`. There is a ledge for each `every` cells of height where the slope is at least `steep`. `light` is the heading the light comes from, and shadows are longer the smaller `low` is. `contours` adds lines that far apart. |
| Core | [`passOf(area, { road, width, height, gorge, cave, snow, density, biome, every, light, low, keep, clear, seed }?)`](../src/core/pass.mjs#L30) | Road through mountains, with a `gorge` and its bridge, a `cave`, and `snow` from 0 to 1. Returns `{ land, road, gorge, bridges, cave, entrances, things, … }`. |
| Core | [`slopeAt(land, x, y)`](../src/core/terrain.mjs#L91) | How `steep` the ground is, in cells down for each cell along, and the `heading` of downhill in degrees. |
| Core | [`levels(land, level)`](../src/core/terrain.mjs#L94) | Smooth lines along one height, each as a `course`. Higher ground is on their right. |
| Core | [`above(land, level, value?)`](../src/core/terrain.mjs#L102) | Areas higher than a level. Pass `value(x, y)` to go by something else, such as where snow lies. |
| Core | [`raised(spines, { height, breadth, step, seed }?)`](../src/core/terrain.mjs#L21) | Field of heights around ridge lines, as `range` in Atlas uses. |
| Paint / Ink | [`shading(areas, { tone, cast, joined }?)`](../src/paint/relief.mjs#L14) · [`shading(areas, { tone, light, cast, joined, seed }?)`](../src/ink/relief.mjs#L15) | Shade over areas, with holes. `tone` runs from -1 for dark to 1 for sunlit. `cast: true` for a shadow with a firmer edge. |
| Paint / Ink | [`contour(points, { heavy, height }?)`](../src/paint/relief.mjs#L18) · [`contour(points, { heavy, height }?)`](../src/ink/relief.mjs#L36) | Line along one height. `height` is written on it. |
| Paint / Ink | [`snowfield(areas, r)`](../src/paint/relief.mjs#L25) · [`snowfield(areas, { seed }?)`](../src/ink/relief.mjs#L42) | Lying snow. Ink gives it a dotted edge. |

![The same pass in ink, with hatched ledges and a black gorge](gallery/plan-pass.jpg)

## Light and dark

| At dusk | By night |
| --- | --- |
| ![The camp of outlaws in the last light, with long shadows and the fire lit](gallery/scene-dusk.jpg) | ![The same camp in the dark, lit by its fire and four torches](gallery/scene-night.jpg) |

Every whole map in Paint, Ink and Town takes `lighting`. Leave it out, and the map looks as it always has.
`lightsOf` finds the fires and torches of a layout, and what stands in their way:

```js
import { AMBIENT, box, campOf, lightsOf, shadowsOf } from '@battlecorp/battlemat-atlas/core'
import { fieldMap, scene } from '@battlecorp/battlemat-atlas/paint'

const camp = campOf(box(9, 6, 16, 11), { density: 0.8, seed: 6 })
const byNight = fieldMap({ cols: 18, rows: 12, body: String(scene(camp)), lighting: { ambient: 'night', ...lightsOf(camp) } })
const atDusk = fieldMap({
  cols: 18, rows: 12,
  body: String(scene(camp, shadowsOf(camp, AMBIENT.dusk))),
  lighting: { ambient: 'dusk', ...lightsOf(camp) },
})
```

| Option | What it does |
| --- | --- |
| `ambient` | `day`, `dusk`, `night`, `indoors` or `dark`, or your own `{ color, dark }` with `dark` from 0 to 1. |
| `lights` | Each is `{ x, y, radius, bright, color, strength, height }` in cells. Light is full as far as `bright` and gone at `radius`. |
| `stands` | What blocks light: `{ line }` for a wall, or a thing with an `outline`, a radius `r` or a `width`. With `tall`, light passes over what is lower than the lamp and leaves a short shadow. |

Walls block light by themselves in `stoneMap`, `boardsMap` and Ink's `sheet`, and so do closed doors in `sheet`.
The `lights` that `stoneMap` and `boardsMap` already take join in. Ink shows the dark as a wash.

![A cellar in Paint and in Ink with two fires, a taproom by candlelight and a town street by night](gallery/kit-lights.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`lightsOf(...layouts)`](../src/core/light.mjs#L54) | The `{ lights, stands }` of some layouts. A lit fire, brazier, torch, lantern or stove counts, and so does anything with a `light` object of its own, such as `{ ...altar, light: { radius: 3 } }`. `lit: false` puts one out. |
| Core | [`shadowsOf(layouts, { light, low, tone }?)`](../src/core/light.mjs#L65) | Shadows that things throw in the sun, as a layout to draw with them. Pass an entry of `AMBIENT` for the sun at that time of day. |
| Core | [`seenFrom([x, y], reach, stands?, { into }?)`](../src/core/light.mjs#L87) | Area that can be seen or lit from a point. |
| Core | [`daylight(ambient?)`](../src/core/light.mjs#L32) | How much daylight there is outside, from 0 to 1. |
| Core | [`lightOver(lighting, { width, height, cell, stands, wash, glow })`](../src/core/light.mjs#L114) | The overlay that the whole maps use, for a map of your own. Sizes are in pixels. |
| Town | [`lampsOf(...parts, { share, seed }?)`](../src/town/lamps.mjs#L15) | Lamps at the doors of a district, village or castle, and the buildings that block them. `share` of 0 lights none. |

## Ships and the sea

![A sloop has grappled a brig, with planks laid across and a boat standing off](gallery/scene-boarding.jpg)

`shipOf` lays out a whole ship: her hull, each of her decks, and what stands on them. The
same layout serves for a fight on her upper deck and for a plan of what lies below:

```js
import { moved, shipOf, wakeOf } from '@battlecorp/battlemat-atlas/core'
import * as ink from '@battlecorp/battlemat-atlas/ink'
import * as paint from '@battlecorp/battlemat-atlas/paint'

const brig = shipOf({ style: 'brig', x: 13, y: 7, turn: -8, sails: 'set', seed: 12 })
const waves = { kind: 'waves', area: [[-1, -1], [27, -1], [27, 15], [-1, 15]], height: 0.4 }
const battle = paint.fieldMap({
  cols: 26, rows: 14, ground: 'sea',
  body: paint.scene(waves, wakeOf(brig)) + paint.scene(brig),
})

const { decks } = shipOf({ style: 'brig', sails: 'none', seed: 12 })
const plan = ink.openSheet({
  cols: 26, rows: 23,
  body: () => ink.scene(...decks.map((deck, i) => moved(deck, 13, 4.5 + i * 7))),
})
```

| Her decks in ink | The same brig after a storm |
| --- | --- |
| ![Plans of the upper deck, the berth deck and the hold, with letters at the ladders](gallery/plan-decks.jpg) | ![The brig in two on a reef, with her masts over the side and a whirlpool near by](gallery/scene-wreck.jpg) |

[The source of these maps](../examples/ships.mjs) draws one brig three times. It also shows how to
lay a plank from one ship to another.

- **Draw the sea first.** Put waves, reefs and wakes in one `scene` and the ships in the next.
- **Decks line up.** A mast, hatch or ladder stands at the same place on every deck it passes.
  `links` lists the ladders, each as `{ from, to, x, y }` with the decks counted from the top.
- **More only adds.** Raise `cargo` or `crew`, and every crate and hammock that was there stays.
- **Worse only breaks.** Lower `condition`, and masts go over the side and planks give way.
  Below a third she is in two.

These things you place by hand, among the others in a scene:

| Thing | What it is |
| --- | --- |
| `{ kind: 'waves', area, heading, height, seed }` | Waves over an area. They run toward `heading`, and break as `height` nears 1. |
| `{ kind: 'whirlpool', x, y, r, depth, spin, seed }` | A whirlpool. `spin: -1` turns it against the clock. |
| `{ kind: 'gangplank', line: [from, to], width }` · `{ kind: 'grapnel', line: [from, to] }` | A plank to cross by, and a rope with a hook at its far end. |
| `{ kind: 'skiff', x, y, w, d, turn, oars }` | A rowing boat, with its `oars` `in`, `out` or `false`. |

![A sloop and a cog under sail, a brig, a galleon, the brig at two stages of ruin, and three decks in ink](gallery/kit-ships.jpg)

| `style` | Length × beam, in cells of 5 ft | Shortest `length` | Masts | Guns on a side | Decks |
| --- | --- | --- | --- | --- | --- |
| `sloop` | 12 × 4 | 8 | 1 | 2 | Upper deck, hold |
| `cog` | 15 × 5.4 | 10 | 1 | None | Upper deck, hold |
| `brig` | 20 × 5.8 | 14 | 2 | 4 | Upper deck, berth deck, hold |
| `galleon` | 28 × 7.8 | 19 | 3 | 6 on each of two decks | Upper deck, gun deck, hold |

Give a `length`, and the beam and the guns follow from it. A `beam` can be as little as 2.6 cells.

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`shipOf({ style, x, y, turn, length, beam, guns, sails, cargo, crew, condition, seed }?)`](../src/core/ship.mjs#L61) | Ship about her own middle, with her bow to the east until you `turn` her. `style` is a name in `SHIPS`: `sloop`, `cog`, `brig` or `galleon`. `sails` are `furled`, `set` or `none`. `guns` is the number on a side of each gun deck, or as many of them as have room. `cargo`, `crew` and `condition` run from 0 to 1. Returns `{ outline, hulls, decks, links, things, … }`. A deck has its `name`, `outline`, `floor`, `rooms` and `things`. |
| Core | [`moved(layout, x, y, turn?)`](../src/core/compose.mjs#L60) | A layout, a thing or a list of points set down elsewhere, turned about `0, 0` and then moved. It looks as it did before. What only holds where it was is left out: the `land` of a pass, and the `rects`, `cols`, `rows` and `up` of a house. |
| Core | [`wakeOf(ship, { speed, way }?)`](../src/core/sea.mjs#L39) | Foam along a ship under way, and her wake. `way` is the course she has come by, if it was not straight. |
| Core | [`reefOf(area, { style, density, paths, keep, clear, seed }?)`](../src/core/sea.mjs#L19) | Reef of `rocks`, `coral` or `mixed`, as named in `REEFS`. `paths` are channels that stay open. |
| Core | [`flotsamOf(area, { density, cargo, paths, keep, clear, seed }?)`](../src/core/sea.mjs#L31) | What floats after a wreck. `density` is a number or a function of `x` and `y`. `cargo` is what there is besides planks, by weight. |

### On deck

![Cannon, helm, capstan, anchor, rope, lantern, boats, masts, spars, sails, rigging, hatches, ladders, planks, a hull and a hole, each in Paint and then in Ink](gallery/kit-deck.jpg)

In ink, whatever hangs overhead is dashed, so that the deck under it can still be read.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint / Ink | [`hull(outline, floor, r, { turn, level, wood, deck }?)`](../src/paint/ships.mjs#L24) · [`hull(outline, floor, { turn, level }?)`](../src/ink/ships.mjs#L19) | Hull from above. Planks run along `turn`. `level` below 0 is a deck inside her. |
| Paint / Ink | [`raisedDeck(area, r, { turn, rails, wood, deck }?)`](../src/paint/ships.mjs#L34) · [`raisedDeck(area, { turn, rails }?)`](../src/ink/ships.mjs#L24) | Quarterdeck or forecastle. `rails` are lines along its edge. |
| Paint / Ink | [`hole(area, r, { turn }?)`](../src/paint/ships.mjs#L41) · [`hole(area, { turn, seed }?)`](../src/ink/ships.mjs#L33) | Where planks have given way. |
| Paint / Ink | [`mast(x, y, radius, r, { state }?)`](../src/paint/ships.mjs#L82) · [`mast(x, y, r?, { state, seed }?)`](../src/ink/ships.mjs#L66) | `standing`, `broken`, or `below` where it passes through a lower deck. |
| Paint / Ink | [`spar(points, width, r, { broken }?)`](../src/paint/ships.mjs#L95) · [`spar(points, width?, { broken, seed }?)`](../src/ink/ships.mjs#L72) | Bowsprit, boom or fallen mast, from its thick end. |
| Paint / Ink | [`yard(points, r, { width, sail, belly, torn, canvas }?)`](../src/paint/ships.mjs#L106) · [`yard(points, { width, sail, belly, down }?)`](../src/ink/ships.mjs#L80) | Yard with its `sail` `furled`, `set` or `none`. A set sail fills by `belly` cells to the right of the line, or to the left if that is negative. `down: true` for one on the deck. |
| Paint / Ink | [`rigging(lines, ladders)`](../src/paint/ships.mjs#L126) · [`rigging(lines, ladders)`](../src/ink/ships.mjs#L90) | Stays, and rope ladders each as `[near, far, top]`. |
| Paint / Ink | [`hatch(x, y, turn?, { state, w, d }?)`](../src/paint/ships.mjs#L51) · [`hatch(x, y, turn?, { state, w, d }?)`](../src/ink/ships.mjs#L41) | `open` with a ladder down it, `grate` or `closed` (default). |
| Paint / Ink | [`ladder(x, y, turn?, { w, d }?)`](../src/paint/ships.mjs#L65) · [`ladder(x, y, turn?, { w, d }?)`](../src/ink/ships.mjs#L53) | Way up from here. |
| Paint / Ink | [`steps(x, y, turn?, { w, d, n }?)`](../src/paint/ships.mjs#L72) · [`steps(x, y, turn?, { w, d, n }?)`](../src/ink/ships.mjs#L58) | Flight of `n` steps down the page. |
| Paint / Ink | [`gangplank([ax, ay], [bx, by], r, { width }?)`](../src/paint/ships.mjs#L176) · [`gangplank([ax, ay], [bx, by], { width }?)`](../src/ink/ships.mjs#L120) | Planks to cross by. |
| Paint / Ink | [`grapnel([ax, ay], [bx, by])`](../src/paint/ships.mjs#L184) · [`grapnel([ax, ay], [bx, by])`](../src/ink/ships.mjs#L125) | Rope to a hook that has caught. |
| Paint / Ink | [`cannon(x, y, turn?, { size, metal, wood }?)`](../src/paint/ships.mjs#L139) · [`cannon(x, y, turn?, { size }?)`](../src/ink/ships.mjs#L95) | Gun on its carriage, pointing down the page. It is two cells long at `size: 1`. |
| Paint / Ink | [`helm(x, y, turn?)`](../src/paint/ships.mjs#L145) · [`helm(x, y, turn?)`](../src/ink/ships.mjs#L100) | Ship's wheel. |
| Paint / Ink | [`capstan(x, y, radius?)`](../src/paint/ships.mjs#L150) · [`capstan(x, y, r?)`](../src/ink/ships.mjs#L105) | Drum with six bars. |
| Paint / Ink | [`anchor(x, y, turn?, size?)`](../src/paint/ships.mjs#L155) · [`anchor(x, y, turn?, size?)`](../src/ink/ships.mjs#L107) | Anchor with its ring up the page. |
| Paint / Ink | [`coil(x, y, radius, r)`](../src/paint/ships.mjs#L160) · [`coil(x, y, r?, { seed }?)`](../src/ink/ships.mjs#L112) | Coil of rope. |
| Paint / Ink | [`lantern(x, y, { size, lit }?)`](../src/paint/ships.mjs#L189) · [`lantern(x, y, { size, lit }?)`](../src/ink/ships.mjs#L130) | Lantern, burning unless `lit: false`. |
| Paint / Ink | [`skiff(x, y, turn?, { length, beam, oars, color }?)`](../src/paint/ships.mjs#L165) · [`skiff(x, y, turn?, { length, beam, oars }?)`](../src/ink/ships.mjs#L114) | Rowing boat with its bow down the page. |

### Below deck

![Bulkhead, bars, windows, bunks, hammock, stove, two tables and the foot of a mast in both styles, with a cabin door in ink](gallery/kit-below.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint / Ink | [`bulkhead(points, { width, wood }?)`](../src/paint/ships.mjs#L196) · [`bulkhead(points, { width }?)`](../src/ink/ships.mjs#L134) | Wall of planks along a line. |
| Ink | [`cabinDoor(x, y, turn?, { w }?)`](../src/ink/ships.mjs#L136) | Door in a bulkhead. |
| Paint / Ink | [`bars(points, { gap }?)`](../src/paint/ships.mjs#L201) · [`bars(points, { gap }?)`](../src/ink/ships.mjs#L138) | Iron bars along a line, for a cell. |
| Paint / Ink | [`panes(points, { width, glass }?)`](../src/paint/ships.mjs#L206) · [`panes(points, { width }?)`](../src/ink/ships.mjs#L140) | Row of windows, as in a stern. |
| Paint / Ink | [`bunk(x, y, turn, r, { w, d, bare, color }?)`](../src/paint/ships.mjs#L211) · [`bunk(x, y, turn?, { w, d, bare }?)`](../src/ink/ships.mjs#L142) | Bed with its pillow up the page. `bare: true` for boards and straw. |
| Paint / Ink | [`hammock(x, y, turn, r, { w, d, color }?)`](../src/paint/ships.mjs#L217) · [`hammock(x, y, turn?, { w, d }?)`](../src/ink/ships.mjs#L148) | Slung hammock with its pillow up the page. |
| Paint / Ink | [`stove(x, y, turn, r, { w, d, lit }?)`](../src/paint/ships.mjs#L222) · [`stove(x, y, turn?, { w, d, lit }?)`](../src/ink/ships.mjs#L153) | Brick stove with its door down the page. |
| Paint / Ink | [`laidTable(x, y, turn, r, { w, d, laid }?)`](../src/paint/ships.mjs#L230) · [`laidTable(x, y, turn?, { w, d, laid }?)`](../src/ink/ships.mjs#L159) | Table, `bare` (default) or laid with `charts` or `supper`. |

### Reefs and waves

![Waves of three heights, a whirlpool, a reef, a shoal, rocks, coral, a wake and flotsam in both styles](gallery/kit-sea.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint / Ink | [`waves(area, r, { heading, height, density }?)`](../src/paint/sea.mjs#L20) · [`waves(area, { heading, height, density, seed }?)`](../src/ink/sea.mjs#L18) | Waves that run toward `heading`. Near a `height` of 1 they break. |
| Paint / Ink | [`whirlpool(x, y, radius, r, { depth, spin }?)`](../src/paint/sea.mjs#L77) · [`whirlpool(x, y, r?, { depth, spin, seed }?)`](../src/ink/sea.mjs#L48) | `depth` from 0 to 1. `spin: -1` turns it against the clock. |
| Paint / Ink | [`shoal(area, r, { color, depth }?)`](../src/paint/sea.mjs#L38) · [`shoal(area, { seed }?)`](../src/ink/sea.mjs#L31) | Bottom that shows through shallow water. |
| Paint / Ink | [`seaRock(x, y, radius, r, { awash, light }?)`](../src/paint/sea.mjs#L51) · [`seaRock(x, y, r?, { awash, seed }?)`](../src/ink/sea.mjs#L38) | Rock with foam about it. `awash: true` for one just under the water. |
| Paint / Ink | [`coral(x, y, radius, r, { form, tint, turn, awash }?)`](../src/paint/sea.mjs#L60) · [`coral(x, y, r?, { form, turn, seed }?)`](../src/ink/sea.mjs#L40) | `brain`, `fan` or `fingers`, as listed in `CORALS`. `tint` from 0 to 1 picks the color. |
| Paint / Ink | [`wake(points, width, r, { speed, outline, bow }?)`](../src/paint/sea.mjs#L91) · [`wake(points, width?, { speed, outline }?)`](../src/ink/sea.mjs#L57) | Wake along a line that ends at a stern. With the `outline` of the ship, foam runs along her sides. |
| Paint / Ink | [`flotsam(x, y, turn, r, { what, size }?)`](../src/paint/sea.mjs#L104) · [`flotsam(x, y, turn?, { what, size, seed }?)`](../src/ink/sea.mjs#L66) | Floating `plank`, `barrel`, `crate`, `spar` or `cloth`. |

## Walls and doors

![Stonework, ramparts, towers, stairs and single, double, secret, iron, barred and sealed doors](gallery/walls.jpg)

**Paint** draws the door on the background. To block sight, add a separate
wall segment across the opening on the mat.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`masonry(x, y, w, h, r, options?)`](../src/paint/terrain.mjs#L160) | Dressed stone wall or chimney. Options include `course`, `vertical`, `hue`, `sat` and `light`. |
| Paint | [`rampart(x, y, w, h, r, { merlons, lip, shadow, light }?)`](../src/paint/terrain.mjs#L169) | Castle wall with a walkway. Combine `n`, `s`, `e`, `w` in `merlons` to choose crenellated sides. |
| Paint | [`tower(x, y, w, h, r, { flag, flagTurn, flagAt, hatch }?)`](../src/paint/terrain.mjs#L207) | Battlements on all sides. Set flag color, angle and fractional height, or omit flag and hatch with `false`. |
| Paint | [`pennant(x, y, color?, turn?, length?)`](../src/paint/terrain.mjs#L196) | Forked flag streaming from a pole. |
| Paint | [`cobbles(x, y, w, h, r, { size, hue, light }?)`](../src/paint/terrain.mjs#L219) | Cobblestone paving with staggered rows. |
| Paint | [`stairs(x, y, w, h, up?, { hue, sat }?)`](../src/paint/props.mjs#L149) | Steps get lighter going **up**. Use `n`, `s`, `e` or `w`. |
| Paint | [`door(x, y, vertical, length?)`](../src/paint/props.mjs#L114) | Wooden door starting at a wall endpoint. Runs down if vertical, right otherwise. Lengths above one cell give two leaves. |
| Paint | [`secretDoor(x, y)`](../src/paint/props.mjs#L129) | One-cell stone slab along a horizontal wall. |
| Paint | [`ironDoor(x, y, along, open, length?)`](../src/paint/props.mjs#L135) | Single leaf hinged at `x, y`. Both the closed heading and the opening angle are degrees. For double doors, place a hinge at each end of the opening. |

**Ink** links belong to the draft returned by `floorPlan`. They connect
distinct adjacent regions. `o` is `'v'` for a vertical grid line or `'h'` for a
horizontal one. Use integer endpoints and a positive integer `len` (default 1).
Leave each edge to a single link. `sheet` draws the result and `wallPieces`
provides the corresponding sight barriers.

| Style | Function | Use and variations |
| --- | --- | --- |
| Ink | [`door(o, x, y, len?, more?)`](../src/ink/plan.mjs#L91) | Ordinary door. Lengths above one cell give two leaves. |
| Ink | [`arch(o, x, y, len?, more?)`](../src/ink/plan.mjs#L92) | Clear opening through the partition. Sight and movement pass through. |
| Ink | [`gate(o, x, y, len?, more?)`](../src/ink/plan.mjs#L93) | Parallel rails and bars. |
| Ink | [`secret(o, x, y, len?, more?)`](../src/ink/plan.mjs#L94) | Visually continuous wall with its own removable door segment. |
| Ink | [`vault(o, x, y, len?, more?)`](../src/ink/plan.mjs#L96) | Heavy black slab with pale seals. |
| Ink | [`link(kind, o, x, y, len?, more?)`](../src/ink/plan.mjs#L90) | Common form behind the five methods above. `kind` is the method name. |

## Rooms, passages and crossings

![Six region shapes, stairs and chute, wall geometry, grate, dais and chain](gallery/plans.jpg)

For Paint, combine rectangles with [the color floor plan](#ground-floors-and-paper).
For Ink, create the draft with `floorPlan`, then call the region and link methods on it.
Leave a one-cell margin. Caves can overlap other caves. Give each region a
unique `id`. `num` is the printed room number and `zone` groups related rooms.
See the [working plan](../examples/hall.mjs).

| Style | Function | Use and variations |
| --- | --- | --- |
| Ink | [`floorPlan(cols, rows)`](../src/ink/plan.mjs#L38) | Make a draft with region methods, links and `finish()`. |
| Ink | [`room(id, num, name, zone, rects, more?)`](../src/ink/plan.mjs#L65) | Join rectangles to form a room, including L-shaped or stepped layouts. |
| Ink | [`round(id, num, name, zone, cx, cy, r, more?)`](../src/ink/plan.mjs#L68) | Circular chamber around a grid corner. |
| Ink | [`corridor(id, rects, more?)`](../src/ink/plan.mjs#L70) | Unnumbered passage built from one or more rectangles. |
| Ink | [`cave(id, num, name, zone, shapes, more?)`](../src/ink/plan.mjs#L72) | Combine rectangles and `{ e: [cx, cy, rx, ry] }` ellipses. The outline follows a rough, smoothed edge. |
| Ink | [`chasm(id, name, zone, spans, more?)`](../src/ink/plan.mjs#L80) | A pit specified by inclusive column ranges per row, e.g. `{ 2: [5, 8], 3: [5, 8] }`. Sight crosses the gap. |
| Ink | [`bridge(id, num, name, zone, rect, more?)`](../src/ink/plan.mjs#L76) | East–west plank bridge with rope rails. Claim it **before** the chasm. Connect the ends to rooms with links. |
| Ink | [`finish()`](../src/ink/plan.mjs#L99) | Finalize once. Returns regions, links, walls and queries including `isFloor(x, y)` and `unreachable([x, y])`. |
| Ink | [`outlines(plan)`](../src/ink/shapes.mjs#L66) | Compute the floor and chasm contours shared by the SVG and wall geometry. |
| Ink | [`wallPieces(plan, shapes)`](../src/ink/walls.mjs#L201) | Return segments with `id`, `kind`, `start` and `end`, including jambs, partitions and individually removable doors. The sample overlays walls in red and a door in green. |
| Ink | [`grate(x, y, w, h)`](../src/ink/props.mjs#L143) | Gridded metal cover. |
| Ink | [`dais(x, y, w, h, steps?)`](../src/ink/props.mjs#L149) | Raised platform with nested steps. |
| Ink | [`chain(a, b)`](../src/ink/props.mjs#L154) | Draw a chain between two points. |

Region options in `more` include [stairs and chutes](../src/ink/sheet.mjs).
`stairs: [[4, 3, 6, 4, 'E']]` narrows going **down** toward the east. Use
uppercase `N`, `S`, `E` or `W`. `chute: [[5, 2, 4, 6]]` draws a southward
slope with chevrons. Both options take lists.

## Furniture

![Tables, seating, shelving, rug, bed, posts and pillars in both styles](gallery/furniture.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`table(x, y, w, h, { wood }?)`](../src/paint/props.mjs#L67) | Planked table. `wood` sets the top color. |
| Paint | [`roundTable(x, y, radius?, on?)`](../src/paint/props.mjs#L79) | Round table. Insert SVG in `on` with coordinates relative to the center. |
| Paint | [`bench(x, y, w, h)`](../src/paint/props.mjs#L103) | Wooden bench sized to a rectangle. |
| Paint | [`stool(x, y)`](../src/paint/props.mjs#L89) | Round wooden seat. |
| Paint | [`chair(x, y, turn?)`](../src/paint/props.mjs#L94) | Chair with its back to the north at zero degrees. |
| Paint | [`bookshelf(x, y, w, h, r)`](../src/paint/props.mjs#L162) | Case of colored books seen from above. |
| Paint | [`shelf(x, y, w, h, r)`](../src/paint/props.mjs#L177) | Shelf holding jars, pots and bundles. |
| Paint | [`rug(x, y, w, h, color?, { trim, fringe }?)`](../src/paint/props.mjs#L426) | Woven rug with border, medallions and optional fringe. |
| Ink | [`table(x, y, w, h, options?)`](../src/ink/props.mjs#L10) | Long seam along the tabletop. Accepts pen style and rotation. |
| Ink | [`bench(x, y, w, h, options?)`](../src/ink/props.mjs#L12) | Simple seat using pen rectangle options. |
| Ink | [`desk(x, y, w?, h?)`](../src/ink/props.mjs#L13) | Writing desk with paper and an inkpot. |
| Ink | [`bed(x, y, w, h, options?)`](../src/ink/props.mjs#L38) | Pillow and blanket face left or up according to the longer side. Options style the frame. |
| Ink | [`shelf(x, y, w, h)`](../src/ink/props.mjs#L15) | Ticks along the shelf suggest books, scrolls or jars. |
| Ink | [`pillar(x, y, r?)`](../src/ink/props.mjs#L21) | Solid round column. |
| Ink | [`post(x, y, s?)`](../src/ink/props.mjs#L22) | Solid square support with side length `s`. |
| Paint | [`pillar(x, y)`](../src/paint/props.mjs#L416) | Stone column on a square plinth. |

## Supplies and transport

![Crates, barrels, sacks, chests, hay, handcart, trough, bucket, well, signs, tent and boat](gallery/supplies.jpg)

For painted `crate`, `barrel`, `keg` and `chest`, pass the **cell** coordinates.
The center is `(x + 0.5, y + 0.5)`. Ink crates and chests start at the top
left. Ink barrels center directly on `x, y`.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`crate(x, y, size?, turn?)`](../src/paint/props.mjs#L6) | Cross-braced box. `size` sets side length. |
| Paint | [`barrel(x, y, size?)`](../src/paint/props.mjs#L19) | Upright barrel. `size` sets radius. |
| Paint | [`keg(x, y, turn?)`](../src/paint/props.mjs#L35) | Cask on its side with a tap. |
| Paint | [`sack(x, y, turn?, color?)`](../src/paint/props.mjs#L206) | Tied bag with configurable cloth. |
| Ink | [`crate(x, y, s?, turn?)`](../src/ink/props.mjs#L42) | Square box with diagonal braces. |
| Ink | [`barrel(x, y, r?)`](../src/ink/props.mjs#L41) | Cask marked with concentric rings. |
| Ink | [`sack(x, y, r?, seed?)`](../src/ink/props.mjs#L43) | Rough outline and tie mark. |
| Ink | [`chest(x, y, turn?)`](../src/ink/props.mjs#L40) | Small coffer with a lock. The lock stays fixed when the rectangles rotate. |
| Paint | [`chest(x, y, turn?, { open }?)`](../src/paint/props.mjs#L46) | Banded chest. `open: true` reveals coins. |
| Paint | [`haybale(x, y, turn, r, w?, h?)`](../src/paint/props.mjs#L194) | Bound straw bale centered on `x, y`. |
| Ink | [`straw(x, y, seed?)`](../src/ink/props.mjs#L167) | Scattered stalks. |
| Paint | [`cart(x, y, turn, r)`](../src/paint/props.mjs#L247) | Handcart loaded with hay and sacks. |
| Paint | [`trough(x, y, w, h)`](../src/paint/props.mjs#L217) | Wooden water trough. |
| Paint | [`bucket(x, y)`](../src/paint/props.mjs#L211) | Round pail of water. |
| Paint | [`well(x, y, r)`](../src/paint/props.mjs#L229) | Stone ring with windlass and bucket. |
| Paint | [`signpost(x, y, turn?)`](../src/paint/props.mjs#L266) | Two wooden direction signs. |
| Ink | [`placard(x, y, turn?)`](../src/ink/props.mjs#L173) | Small sign with an angled board. |
| Ink | [`tent(x, y, w, h, turn?)`](../src/ink/props.mjs#L155) | Ridge tent with center seam. |
| Ink | [`boat(x, y, turn?)`](../src/ink/props.mjs#L156) | Rowboat with two thwarts. |

## Weapons and training

![Sword, spear, shield, helmet, weapon rack, straw dummy, archery target, rope ring and stadium](gallery/training.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`sword(x, y, turn?, length?)`](../src/paint/props.mjs#L303) | Straight blade with crossguard. |
| Paint | [`spear(x, y, turn?, length?)`](../src/paint/props.mjs#L314) | Long shaft with metal point. |
| Paint | [`shield(x, y, color?, size?)`](../src/paint/props.mjs#L293) | Round shield with painted rim and boss. `size` sets radius. |
| Paint | [`helmet(x, y, turn?)`](../src/paint/props.mjs#L322) | Metal helm with crest. |
| Paint | [`weaponRack(x, y, w, r)`](../src/paint/props.mjs#L329) | Row of spears, swords and axes for a north wall. |
| Paint | [`dummy(x, y, turn, r)`](../src/paint/props.mjs#L349) | Straw training dummy with a shield. Pass cell coordinates. |
| Paint | [`archeryTarget(x, y, r)`](../src/paint/props.mjs#L365) | Target on straw with embedded arrows. Pass cell coordinates. |
| Paint | [`ropeRing(x, y, radius, r)`](../src/paint/props.mjs#L383) | Sparring circle with posts, rope and raked sand. |
| Paint | [`stands({ cols, rows, cx, cy, rx, ry, r, gates?, box?, keepClear? })`](../src/paint/terrain.mjs#L375) | Oval arena with benches, aisles and spectators. Use rectangles for the gates, box seat and crowd exclusions. |

## Fire and tavern details

![Unlit and lit fires, fireplace, brazier, glow, candle, cat and tableware](gallery/hearth.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`campfire(x, y, r, { lit }?)`](../src/paint/props.mjs#L277) | Stone fire ring with logs. Set `lit: true` to light it. |
| Paint | [`brazier(x, y)`](../src/paint/props.mjs#L406) | Glowing coals in an iron bowl. |
| Paint | [`fireplace(x, y, w, h, r)`](../src/paint/props.mjs#L591) | Hearth in an east wall, open to the west. Allow room on the left for its stone apron. |
| Ink | [`fire(x, y, r?)`](../src/ink/props.mjs#L104) | Circular hearth symbol with radiating strokes. |
| Paint | [`glow(x, y, radius?)`](../src/paint/props.mjs#L413) | Warm radial light. Use map `lights` to clip the glow to the floor. |
| Paint | [`candle(x, y)`](../src/paint/props.mjs#L579) | Single lit candle. Add a glow separately for ambient light. |
| Paint | [`cat(x, y, turn?, fur?)`](../src/paint/props.mjs#L581) | Curled cat with configurable fur color. |
| Paint | [`mug(x, y, turn?)`](../src/paint/props.mjs#L567) | Handled tankard. |
| Paint | [`dish(x, y, food?)`](../src/paint/props.mjs#L571) | Plate with a colored serving of food. |
| Paint | [`bottle(x, y, color?)`](../src/paint/props.mjs#L575) | Bottle seen from above. |
| Paint | [`urn(x, y, color?, size?)`](../src/paint/props.mjs#L559) | Jar with a dark opening. Size is in pixels. |

## Crypts and treasure

![Altars, statues, burial chambers, webs, remains, jewels, currency, scales and papers](gallery/dungeon.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`altar(x, y, w, h, cloth?)`](../src/paint/props.mjs#L485) | Stone table with candles, bowl and colored cloth. |
| Paint | [`statue(x, y, turn?)`](../src/paint/props.mjs#L468) | Robed figure holding a sword. |
| Paint | [`sarcophagus(x, y, w, h, { ajar }?)`](../src/paint/props.mjs#L451) | Stone coffin with a cross. Give `ajar` a signed angle in degrees to shift and rotate the lid. |
| Paint | [`pedestal(x, y, jewel?)`](../src/paint/props.mjs#L499) | Round plinth with a colored jewel. |
| Ink | [`altar(x, y, w, h)`](../src/ink/props.mjs#L28) | Rectangular altar with inset border and cross. |
| Ink | [`statue(x, y, r?)`](../src/ink/props.mjs#L23) | Star inside a circle. |
| Ink | [`coffin(x, y, w, h, turn?)`](../src/ink/props.mjs#L31) | Tapered stone coffin with the head to the north at zero degrees. |
| Ink | [`niches(from, to, y, skip?)`](../src/ink/props.mjs#L161) | Row of skulls at half-cell offsets from `from` through `to` inclusive. Exclude open intervals with `skip: [[a, b]]`. |
| Paint | [`cobweb(x, y, sx, sy, size?)`](../src/paint/props.mjs#L507) | Corner web. Each sign is `1` or `-1` to choose the quadrant. |
| Paint | [`cocoon(x, y, turn?, length?)`](../src/paint/props.mjs#L519) | Wrapped bundle with silk strands. |
| Paint | [`skull(x, y, turn?)`](../src/paint/props.mjs#L533) | Small skull for floor scatter. |
| Paint | [`bones(x, y, r, n?, { head, spread }?)`](../src/paint/props.mjs#L539) | Scatter bones with an optional skull. `head` defaults to true. |
| Ink | [`web(x, y, r, from?, to?, seed?)`](../src/ink/props.mjs#L109) | Complete web or angular sector in degrees. |
| Ink | [`cocoon(x, y, turn, len?)`](../src/ink/props.mjs#L123) | Oval silk bundle. |
| Ink | [`skullMark(x, y, r?)`](../src/ink/props.mjs#L58) | Small circular skull symbol. |
| Ink | [`bones(x, y, n, seed?, spread?)`](../src/ink/props.mjs#L59) | Scatter `n` bones and one skull. |
| Ink | [`bone(x, y, len, turn)`](../src/ink/props.mjs#L54) | One bone at a specific angle. |
| Ink | [`coins(x, y, rx, ry, n, seed?)`](../src/ink/props.mjs#L66) | Scatter `n` coins inside an ellipse. |
| Paint | [`coins(x, y, radius, r, n?)`](../src/paint/props.mjs#L546) | Gold pieces with shadows and highlights. |
| Paint | [`gem(x, y, color?, size?)`](../src/paint/props.mjs#L555) | Faceted stone. `size` is half the side of its square in pixels before rotation. |
| Ink | [`hoard(x, y, rx, ry, seed?)`](../src/ink/props.mjs#L76) | Mound with an irregular boundary, coins and crests. |
| Ink | [`scales(x, y, s?)`](../src/ink/props.mjs#L166) | Two pans and a balance beam. `s` scales the symbol. |
| Ink | [`papers(x, y, n, seed?)`](../src/ink/props.mjs#L174) | Scatter `n` sheets at different angles. |
| Ink | [`skull(x, y, size, { fill }?)`](../src/ink/sheet.mjs#L216) | Large title ornament. Use `skullMark` for a smaller map icon. |

## Lettering and shapes

![Pin plate, labels, title ribbon, compass, margin notes, text and drawing primitives](gallery/marks.jpg)

Use [paint/drawing.mjs](../src/paint/drawing.mjs) for the low-level Paint helpers.
The Ink pen's `options` can include `w` (stroke width in pixels), `fill`,
`ink`, `opacity`, `dash` and `cap`. The path settings `waver`, `step` and
`seed` control the pen's irregularity. Use `waver: 0` to suppress the extra
wobble between vertices. Pass trusted SVG strings and escape special XML
characters in text.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`plate(x, y)`](../src/paint/drawing.mjs#L102) | Disc under a lesson pin, centered in its cell. |
| Paint | [`outline(x, y, w, h, { color, dash, opacity }?)`](../src/paint/drawing.mjs#L123) | Dashed chalk rectangle. |
| Paint | [`label(x, y, text, options?)`](../src/paint/drawing.mjs#L109) | Map lettering. Options are `size`, `color`, `opacity`, `rotate`, `anchor` and pixel `spacing`. |
| Paint | [`banner(text, cols)`](../src/paint/drawing.mjs#L113) | Title ribbon in the upper right, positioned using the map width. |
| Ink | [`compass(x, y)`](../src/ink/sheet.mjs#L226) | Eight-point compass rose. Reserve a clearing of radius 3.75. |
| Ink | [`notes(list)`](../src/ink/sheet.mjs#L242) | Italic margin notes. Each object needs `x`, `y` and `words`. Optional `size`, `anchor`, `turn`, `ink`, `opacity`, `font` and `spacing`. |
| Ink | [`text(x, y, words, options?)`](../src/ink/pen.mjs#L160) | Choose `font` from `fell`, `sc`, `title`, `hand` or `uncial`. Supports `size`, `anchor`, `ink`, `turn`, `spacing` in cells, `halo`, `opacity` and `italic`. |
| Paint | [`dot(x, y, radius, attrs?)`](../src/paint/drawing.mjs#L68) | Circle with raw SVG attributes. All dimensions in pixels. |
| Paint | [`at(x, y, turn, body)`](../src/paint/drawing.mjs#L70) | Translate SVG to a cell position and rotate around the local origin. |
| Paint | [`curve(pts, closed?)`](../src/paint/drawing.mjs#L77) | Smooth path data through **pixel** points. Set `closed` for an outline. |
| Ink | [`path(points, options?)`](../src/ink/pen.mjs#L39) | SVG path data through cell points. Configure `closed`, `waver`, `step` and `seed`. |
| Ink | [`line(points, options?)`](../src/ink/pen.mjs#L64) | Connected strokes, optionally dashed. |
| Ink | [`poly(points, options?)`](../src/ink/pen.mjs#L65) | Closed polygon with stroke and optional fill. |
| Ink | [`rect(x, y, w, h, options?)`](../src/ink/pen.mjs#L70) | Rectangle. `turn` rotates around the center. |
| Ink | [`circle(cx, cy, r, options?)`](../src/ink/pen.mjs#L82) | Ring or disc. Add `ry` for an ellipse, `rough` for irregularity or `n` to set the vertex count. |
| Ink | [`arc(cx, cy, r, from, to, options?)`](../src/ink/pen.mjs#L83) | Portion of a circle. Angles are **radians**. |
| Ink | [`blot(x, y, r, options?)`](../src/ink/pen.mjs#L85) | Ink dot. Set `ink`, `opacity`, `squash` and `turn`. |
| Ink | [`group(body, extra?)`](../src/ink/pen.mjs#L89) | Wrap SVG in a group. `extra` supplies raw attributes. |
| Ink | [`quill(points, width?)`](../src/ink/pen.mjs#L96) | SVG path data for a pen stroke that swells and thins. Fill it with ink. `width` is a number, a list of widths from end to end or a function of the position from 0 to 1, in pixels. |
| Ink | [`flick(a, b, width?, bend?)`](../src/ink/pen.mjs#L111) | Path data for a quick stroke that starts at full width and tapers to nothing. `bend` bows it by a fraction of its length. |

## Maps of lands

![A region of mountains, woods, rivers, roads and towns, with a title scroll, compass and scale](gallery/chart-region.jpg)

Atlas draws geographic maps in pen and ink, in the manner of the maps in
J. R. R. Tolkien's books. Mountains stand up from the page with their shaded side
to the east, forests are crowds of small trees, lines follow the shore out to sea,
and names run in red along the things they name. The lands and names shown here are original.

Atlas drawings return **parts**. Pass `chart` a list of parts in any order.
It sorts them into layers, draws standing things from the farthest to the nearest,
and adds the paper and frame. The [library guide](../README.md#maps-of-lands) has a complete example.

- **Placed things stay put.** A mountain, a town or a name is drawn exactly where you set it.
- **Strewn things give way.** The trees of a forest, the peaks of a range, hills, marsh
  and waves keep to the land or the sea. They leave room for roads, rivers, places and names.
- **Lines are shared.** The spine of a range can also carry its name. Rivers, roads and
  borders keep their line as `course`, for a bridge to cross or a name to follow. A tributary
  takes the river it joins as `into`.
- **High ground has three drawings.** Pass the same spines to `range` for peaks seen from
  the side, or to `contours` or `hachures` for slopes seen from above.
- **Edits stay local.** Chance depends on where a thing stands, so a new forest doesn't rearrange the old ones.

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`chart({ cols, rows, parts?, inset?, frame?, round?, aged?, seed? })`](../src/atlas/chart.mjs#L48) | Complete map as SVG. `frame` is a [kind of frame](#frames-titles-and-compasses), its options, or `false` for none. `inset` is the margin in cells, as one number or `[left, top, right, bottom]`. Use `round: true` for a circular map and `aged: false` for clean paper. |
| Atlas | [`clashes(parts, field?)`](../src/atlas/part.mjs#L171) | List the placed things and names that overlap, cross a shore or run off the [field](#frames-titles-and-compasses), and by how many cells. Print it while you arrange a map. |

![A round world of three continents inside a rim of runes](gallery/chart-world.jpg)

| Handout | Parish | Campaign |
| --- | --- | --- |
| ![A mountain above a cold shore, a red dragon, a trail to a hidden door and red runes](gallery/chart-handout.jpg) | ![Farms, woods, lanes and a village, tinted by hand](gallery/chart-parish.jpg) | ![Contour lines, two realms marked by colored borders, beacons and lettered squares](gallery/chart-campaign.jpg) |

[charts.mjs](../examples/charts.mjs) contains the source of all five. Start from the nearest one.

In the tables below, a line is a list of points. An area is an outline that doesn't repeat its
first point. Most drawings also take `ink`, and those with an element of chance take `seed`.
For forests, hills and other strewn ground, a few corners are enough. They are rounded off.

### High ground

![Peaks with three kinds of shading, ranges, volcano, hills, contour lines, hachures and a scarp](gallery/atlas-relief.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`mountain(x, y, w?, h?, { shade }?)`](../src/atlas/relief.mjs#L65) | One peak with its foot at `x, y`. `shade` is `hatch` (default), `solid` or `bare`. |
| Atlas | [`range(spines, { height, breadth, taper, shade }?)`](../src/atlas/relief.mjs#L113) | Peaks along a line, with lesser ones to either side. Pass one spine or a list. Set `taper: 0` to keep the ends as high as the middle. |
| Atlas | [`volcano(x, y, w?, h?, { smoke, shade }?)`](../src/atlas/relief.mjs#L79) | Broken cone with smoke drifting east. Set `smoke: false` for a dead one. |
| Atlas | [`hill(x, y, w?, h?)`](../src/atlas/relief.mjs#L142) | One rounded hill. |
| Atlas | [`hills(area, { size, height, gap }?)`](../src/atlas/relief.mjs#L156) | Hills over an area. `height` is a fraction of their width. |
| Atlas | [`contours(spines, { height, breadth, step }?)`](../src/atlas/relief.mjs#L196) | Contour lines around the spines, one for each `step` of `height`. Heavier on the shaded side. Takes a field from [`terrain`](#heights-and-slopes) in place of spines. |
| Atlas | [`hachures(spines, { breadth, steps, gap }?)`](../src/atlas/relief.mjs#L214) | Slopes drawn as short strokes that run downhill. Takes a field too. |
| Atlas | [`spurs(x, y, r?, { count }?)`](../src/atlas/relief.mjs#L179) | Return the spines of a lone mountain for `range`, `contours` or `hachures`. |
| Atlas | [`scarp(line, { side, drop }?)`](../src/atlas/relief.mjs#L164) | Edge of a cliff or gorge. The ground falls to the right of the line, or to the left with `side: -1`. |

For `contours` and `hachures`, a point of a spine can carry a third number: its height as a
fraction of the whole.

### Seas, lakes and rivers

![Coasts with ripples and tinted shallows, waves, a lake, a river and a tributary](gallery/atlas-waters.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`coast(points, { rough }?)`](../src/atlas/waters.mjs#L13) | Return an area with a ragged shore through a few points. Three or four make an islet. `rough` runs from 0 to about 1. Let the outline run off the map where the land does. |
| Atlas | [`sea(lands, { lines, gap, width, tint }?)`](../src/atlas/waters.mjs#L55) | Shore of one or more areas of land, with ripples that follow it. `tint` colors the shallows. A chart without a `sea` is all land. |
| Atlas | [`waves(area, { size, gap }?)`](../src/atlas/waters.mjs#L118) | Waves strewn over open water. |
| Atlas | [`lake(area, { lines, gap, width }?)`](../src/atlas/waters.mjs#L73) | Water inside an area, with ripples along its shore. |
| Atlas | [`river(points, { width, wander, into }?)`](../src/atlas/waters.mjs#L90) | River from source to mouth. `width` is in pixels, as one number or `[source, mouth]`. Run the last point past the shore to open a mouth there. `into` takes another river and ends this one in its stream, narrower than the river it joins. |

### Woods, fields and wastes

![Seven kinds of tree, plain, mixed and tinted forests, fields, grass, marsh, dunes and stony waste](gallery/atlas-growth.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`tree(x, y, size?, { kind }?)`](../src/atlas/growth.mjs#L90) | One tree. `kind` is `oak` (default), `beech`, `fir`, `poplar`, `willow`, `palm` or `dead`. |
| Atlas | [`forest(area, { kind, size, gap, tint }?)`](../src/atlas/growth.mjs#L98) | Trees over an area. Give a list of kinds for mixed stands. `tint` adds a wash of color. |
| Atlas | [`tuft(x, y, size?)`](../src/atlas/growth.mjs#L111) | One tuft of grass or sedge. |
| Atlas | [`grass(area, { size, gap }?)`](../src/atlas/growth.mjs#L117) | Tufts scattered over open country. |
| Atlas | [`marsh(area, { size, gap }?)`](../src/atlas/growth.mjs#L119) | Sedge and standing water. |
| Atlas | [`dunes(area, { size, gap }?)`](../src/atlas/growth.mjs#L125) | Low heaps of sand. |
| Atlas | [`waste(area, { gap }?)`](../src/atlas/growth.mjs#L133) | Dust and loose stones. |
| Atlas | [`fields(area, { size }?)`](../src/atlas/growth.mjs#L157) | Hedged fields plowed in different directions. `size` is roughly the cells in each. |

### Roads, borders and color

![Three kinds of road, a bridge and a ford, four kinds of border, a long wall and washes of color](gallery/atlas-ways.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`road(points, { kind, wander }?)`](../src/atlas/ways.mjs#L17) | Dashed `track` (default), double `road` or dotted `path`. |
| Atlas | [`bridge(x, y, turn?, { length, breadth }?)`](../src/atlas/ways.mjs#L50) | Bridge that carries a road with heading `turn`. Pass `...crossing(road.course, river.course)` for all three. |
| Atlas | [`ford(x, y, turn?, { length }?)`](../src/atlas/ways.mjs#L62) | Stepping stones, placed the same way. |
| Atlas | [`border(points, { kind, rough }?)`](../src/atlas/ways.mjs#L31) | `chain` (default), `dots`, `dashes` or `double`. It isn't cut off at the shore, so end it there. |
| Atlas | [`rampart(points, { every }?)`](../src/atlas/ways.mjs#L38) | Long wall with a tower every so many cells. |
| Atlas | [`wash(area, color?, { band, strength }?)`](../src/atlas/ways.mjs#L73) | Transparent color over land and ink, as far as the shore. Name a pigment (`woad`, `verdigris`, `ochre`, `madder`, `umber` or `plum`) or give any SVG color. `band` colors only that many cells inside the edge. |

### Towns and landmarks

![Dwellings, strongholds, ruins, stones, barrow, cave, camp, beacon, mill, named places and a custom cairn](gallery/atlas-places.jpg)

Each symbol stands with its foot at `x, y`. `size` is roughly its height in cells.

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`place(symbol, x, y, name, { size, side, gap, kind, letters, with }?)`](../src/atlas/places.mjs#L127) | Any symbol below with its name beside it, e.g. `place(keep, 17, 9, 'Harrowgate', { side: 's' })`. `side` is `e` (default), `w`, `n`, `s` or a corner such as `ne`. `size` is the symbol's and `letters` the size of its name. `with` holds options for the symbol. Other options style the [label](#names-and-runes). |
| Atlas | [`dot(x, y, r?, { ring }?)`](../src/atlas/places.mjs#L11) | Dot for a place too small to draw, with an optional circle. |
| Atlas | [`house(x, y, size?, { flip }?)`](../src/atlas/places.mjs#L21) | One dwelling. |
| Atlas | [`village(x, y, size?)`](../src/atlas/places.mjs#L26) | Three houses. |
| Atlas | [`town(x, y, size?)`](../src/atlas/places.mjs#L27) | Houses around a spire. |
| Atlas | [`city(x, y, size?)`](../src/atlas/places.mjs#L58) | Walled city with a gate and towers. |
| Atlas | [`keep(x, y, size?)`](../src/atlas/places.mjs#L53) | Castle with two towers and a gate. |
| Atlas | [`tower(x, y, size?, { roof }?)`](../src/atlas/places.mjs#L48) | Lone tower with battlements or a pointed roof. |
| Atlas | [`ruin(x, y, size?)`](../src/atlas/places.mjs#L69) | Broken walls. |
| Atlas | [`stones(x, y, size?, { count }?)`](../src/atlas/places.mjs#L76) | Ring of standing stones. |
| Atlas | [`barrow(x, y, size?)`](../src/atlas/places.mjs#L85) | Grave mound with a stone door. |
| Atlas | [`cave(x, y, size?, { mine }?)`](../src/atlas/places.mjs#L93) | Cave mouth. `mine: true` adds timber props. |
| Atlas | [`camp(x, y, size?)`](../src/atlas/places.mjs#L100) | Three tents. |
| Atlas | [`beacon(x, y, size?, { fire }?)`](../src/atlas/places.mjs#L106) | Lit beacon. `fire` sets the color of the flames. |
| Atlas | [`mill(x, y, size?)`](../src/atlas/places.mjs#L112) | Windmill. |
| Atlas | [`sketch(x, y, size, { fill }?)`](../src/atlas/part.mjs#L95) | Pens for a [symbol of your own](#a-symbol-of-your-own). |

#### A symbol of your own

`sketch` returns pens that work in units of the symbol's size. A point is `[across, up]`
from its foot, so `[0, 1]` is its top. Pass the strokes to `stand`, and the symbol works
anywhere the others do, including in `place`.

```js
import { sketch, stand, place } from '@battlecorp/battlemat-atlas/atlas'

const cairn = (x, y, size = 0.6) => {
  const pen = sketch(x, y, size)
  return stand(x, y, size, size, pen.face([[-0.4, 0], [0, 0.9], [0.4, 0]]) + pen.line([[-0.2, 0.4], [0.2, 0.4]]))
}
const parts = [place(cairn, 12, 7, 'the Old Stone', { side: 's', kind: 'note' })]
```

| Pen | Draws |
| --- | --- |
| `face(points)` | A flat surface, which hides what is behind it. `body(points)` has a smooth edge. |
| `dark(points)` | A surface that is all ink, such as a doorway. |
| `line(points, w?)` | Straight strokes from point to point, `w` times as heavy as usual. |
| `curve(points, width?)` | One stroke curved through the points. `width` is in pixels, or a list of widths along it. |
| `shade(a, b, c, d, n)` | `n` strokes from the line `a` to `b` toward the line `c` to `d`. |
| `at(point)` | Nothing. It returns the point in cells, for other drawings. |

### Names and runes

![Lettering for realms, regions, woods, seas, cities, towns, notes, titles, ranges and rivers, and two lines of runes](gallery/atlas-lettering.jpg)

The ink of the map breaks off around a name, and strewn trees keep clear of it. If its
letters are spread wide, the country shows between them.

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`label(words, where, { kind, size, spacing, turn, at, spread, lift }?)`](../src/atlas/lettering.mjs#L134) | Name at a point, or along a line. `kind` is `realm`, `region`, `range`, `wood`, `sea`, `water`, `city`, `town` (default), `note` or `title`. Any setting in [`HANDS`](../src/atlas/lettering.mjs) can be overridden. At a point, `turn` tilts the name and `\n` starts a new row. On a line, `at` is how far along it the middle of the name is, from 0 to 1, and `spread` stretches the letters over that fraction of it. A name longer than its line runs on past the ends. |
| Atlas | [`runes(words, where, { size, spacing, weight, turn, spread }?)`](../src/atlas/lettering.mjs#L196) | Old English runes, placed like a label. Spell out numbers. |

`size` is in cells. By default it is 1.4 for a `title`, 0.95 for a `realm`, 0.9 for a `sea`, 0.62 for
a `region`, 0.56 for a `range` or `wood`, 0.52 for a `city`, 0.42 for `water`, 0.4 for a `town` and
0.34 for a `note`.

`lift` moves a name up from its line by that many times the size of its letters. At `-0.3` the line
runs through the middle of them. From 0 up they stand clear of the line and all its bends, as
`water` names do. At about `-1` they hang below it. Two numbers set it for a line that runs across
the sheet and for one that runs up and down. A `range` has `[-1.1, -2.7]`, so its name hangs at the
feet of the peaks or stands beside them.

### Frames, titles and compasses

![Four frames, three panels, a title, four compasses, a scale, squares, an arrow and a pointing hand](gallery/atlas-margins.jpg)

For `squares` and `scaled` frames, `every` sets the spacing in cells. Use a positive
finite number. Fractions such as `0.5` work. The default is 2 cells for a grid and 1 for a scaled frame.

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`frame(field, { kind, round, every, words }?)`](../src/atlas/marginalia.mjs#L25) | `ruled` (default), `plain`, `scaled` with a checkered band or `runes` with `words` around it. `chart` draws it from its own `frame` option. |
| Atlas | [`fieldOf(cols, rows, inset?, round?)`](../src/atlas/marginalia.mjs#L11) | Return the space inside a chart's frame as `[left, top, right, bottom]` for `squares` and `clashes`. |
| Atlas | [`panel(x, y, w, h, { kind }?)`](../src/atlas/marginalia.mjs#L63) | Blank panel centered on `x, y`. Choose `notched` (default), `ruled` or `scroll`. |
| Atlas | [`cartouche(x, y, rows, { kind, pad }?)`](../src/atlas/marginalia.mjs#L87) | Title in a panel that fits it. A row is a string or `[words, settings]`. The first row is the title. |
| Atlas | [`rose(x, y, r?, { points, north, letters, runic, ring }?)`](../src/atlas/marginalia.mjs#L102) | Compass with 4, 8 (default) or 16 points. `north` turns it by degrees and `runic: true` letters it in runes. |
| Atlas | [`scaleBar(x, y, { every, count, step, words, size }?)`](../src/atlas/marginalia.mjs#L124) | `count` lengths of `every` cells to the right of `x, y`, each worth `step` of the unit in `words`. |
| Atlas | [`squares(field, { every, named, opacity }?)`](../src/atlas/marginalia.mjs#L137) | Lettered and numbered squares for reckoning distance. |
| Atlas | [`pointer(x, y, turn?, { length, words, size }?)`](../src/atlas/marginalia.mjs#L151) | Fletched arrow to somewhere off the map. Its head is at `x, y` and `turn` is clockwise from east. |
| Atlas | [`hand(x, y, turn?, { size }?)`](../src/atlas/marginalia.mjs#L165) | Pointing hand with its fingertip at `x, y`. |
| Atlas | [`atop(part)`](../src/atlas/part.mjs#L84) | Lay a drawing over everything, including the frame, to decorate the margins. |

### Ships and beasts

![Ship, sea serpent, whale, two dragons, birds, spider and two webs](gallery/atlas-beasts.jpg)

`flip: true` turns a ship, serpent, whale or dragon to face the other way. `fill` colors its body.

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`ship(x, y, size?, { flip, fill }?)`](../src/atlas/beasts.mjs#L24) | Ship under sail, bound east. |
| Atlas | [`serpent(x, y, size?, { coils, flip, fill }?)`](../src/atlas/beasts.mjs#L35) | Sea serpent in any number of coils. |
| Atlas | [`whale(x, y, size?, { flip, fill }?)`](../src/atlas/beasts.mjs#L60) | Whale, spouting. |
| Atlas | [`dragon(x, y, size?, { flip, fire, fill }?)`](../src/atlas/beasts.mjs#L71) | Dragon in flight, facing west. Set `fire: false` to put out the flames. |
| Atlas | [`spider(x, y, size?, { turn }?)`](../src/atlas/beasts.mjs#L108) | Spider seen from above. |
| Atlas | [`web(x, y, r?, { from, to, threads }?)`](../src/atlas/beasts.mjs#L123) | Complete web, or a corner between two angles in degrees. |
| Atlas | [`birds(x, y, size?, { count }?)`](../src/atlas/beasts.mjs#L137) | Distant flock. |

### Atlas parts and geometry

Use these to add your own drawings to a chart or a plan of a town. From the bottom up, the layers of
a part are `shoals`, `sea`, `land`, `shore`, `banks`, `water`, `ground`, `ways`, `shade`, `marks`, `wash`,
`panels`, `names` and `over`. [part.mjs](../src/atlas/part.mjs) says what goes in each and how a part asks
for room. It also exports `LAND`, `SEA`, `RED` and `TINTS`. The Atlas entry point includes the
[shared geometry](#shared-geometry) as well.

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`stand(x, y, w, h, svg)`](../src/atlas/part.mjs#L79) | Drawing that stands on the ground at `x, y` and is sorted by depth with the rest. |
| Atlas | [`strewn(parts, loose?)`](../src/atlas/part.mjs#L109) | Turn standing drawings into strewn ones that keep to `land` (default) or `sea` and give way. |
| Atlas | [`part(layers)`](../src/atlas/part.mjs#L54) | Make a part from SVG sorted by layer. |
| Atlas | [`together(...parts)`](../src/atlas/part.mjs#L65) | Join parts into one. Opens up lists and skips false values. |
| Atlas | [`named(part, name)`](../src/atlas/part.mjs#L82) | Give a part one name, by which `clashes` knows all of it. Use it to join a drawing and its label. |
| Atlas | [`settled(part)`](../src/atlas/part.mjs#L145) | Standing drawings that remain once the strewn ones have given way. |
| Atlas | [`standing(marks?)`](../src/atlas/part.mjs#L112) | SVG of standing drawings from the farthest to the nearest. |
| Atlas | [`shadow(shade?, marks?)`](../src/atlas/part.mjs#L58) | The shade of standing drawings, on the ground under all of them. |
| Atlas | [`trace(points, closed?)`](../src/atlas/geometry.mjs#L10) | SVG path data straight through points on the warped sheet. |

## Towns

![A market town inside a wall and a moat, with a guildhall on the market square and a domed minster on a green](gallery/town-market.jpg)

Town draws plans from above, in the manner of old surveyors' plans. Each slope of a roof is shaded
by how it faces the light, which comes from the northwest. A cell is 50 pixels and stands for
**thirty feet**, or six cells of a Paint battle map, so a house front of 0.85 cells is about
25 feet wide.

Town drawings return [parts](#atlas-parts-and-geometry), as Atlas drawings do. Pass them to `townMap` in
any order. Names, scales, compasses and titles come from Atlas.

```js
import { district, temple, townMap } from '@battlecorp/battlemat-atlas/town'
import { label } from '@battlecorp/battlemat-atlas/atlas'

const boundary = [[2, 2], [22, 2], [22, 15], [2, 15]]
const minster = temple(12, 7, { name: 'The Minster' })
const oldTown = district(boundary, {
  density: 0.8, wealth: 'modest', roofs: 'terracotta', streets: 'medieval', seed: 42,
  keep: [minster],
  change: [{ at: [5, 5], kind: 'tavern', name: 'The Bell' }],
})
const svg = townMap({ cols: 24, rows: 17, parts: [oldTown, label('The Minster', [12, 9])] })
```

- **Placed things stay put.** `keep` takes buildings that are already there, and the district is
  built around them. `clear` takes ground to leave open, such as a river or a yard.
- **Any lot can be changed.** Name a place in `change` to put another building there, give it
  another roof, or leave it empty. The neighbors stay as they were.
- **Edits stay local.** Chance depends on where a thing stands. Clearing a corner of one block
  leaves the other blocks alone.
- **A town is also data.** A district keeps its `streets`, `blocks`, `lots` and `buildings`, so
  you can hang signs, count households or send a party from door to door.

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`townMap({ cols, rows, parts?, ground?, inset?, frame?, aged?, lighting?, seed? })`](../src/town/map.mjs#L47) | Complete map as SVG. `ground` is `meadow` (default), `heath`, `earth`, `snow` or `parchment`. The other options work as they do in [`chart`](#maps-of-lands). |

| Village | Port |
| --- | --- |
| ![Thatched cottages along a road, a green with a well, a church in its graveyard, farms and mills by a stream](gallery/town-village.jpg) | ![Warehouses, taverns and narrow lanes behind a stone quay, with ships at the piers](gallery/town-port.jpg) |

[towns.mjs](../examples/towns.mjs) contains the source of all three. Start from the nearest one.

### Districts and blocks

![A block built three ways, and three districts with medieval, ruled and radial streets](gallery/town-blocks.jpg)

A district is a boundary, cut up by streets into blocks. Each block is parted into lots with
their fronts on the street. Buildings stay inside their block, keep off each other and off the
alleys, and have a way from their door to the street.

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`district(boundary, options?)`](../src/town/blocks.mjs#L255) | Quarter of a town with its streets, lots and buildings. See the options below. |
| Town | [`block(outline, { fronts, ...options }?)`](../src/town/blocks.mjs#L227) | One block. `fronts` says which sides are on a street, as a list of `true`, `false` or `{ width, kind }`. All of them are, by default. |
| Town | [`streetsOf(area, { pattern, size, squares, spare, seed }?)`](../src/town/layout.mjs#L62) | Return the streets of a district as a list of `{ line, width, kind }`, to change and pass on as `streets`. None runs through a `spare` area. |

| Option | Default | What it sets |
| --- | --- | --- |
| `streets` | `'medieval'` | `medieval`, `grid` or `radial`, or a list of your own. Each is a line, a [`street`](#streets-and-squares) or `{ line, width, kind }`. A street of kind `quay` attracts warehouses. |
| `lanes` | `'medieval'` | How the ground between your own streets is cut up further: `medieval`, `grid`, or `false` to leave it whole. |
| `size` | `18` | Approximate area of a block in square cells. Must be positive and finite. |
| `squares` | `[]` | Areas to leave open. Streets lead to them and buildings face them. |
| `edges` | `true` | Whether a street runs around the outside. `false` puts gardens there. A list sets each side in turn. |
| `density` | `0.75` | How closely it is built, from 0 to 1. |
| `wealth` | `'modest'` | `poor`, `modest` or `rich`. Sets the size of the lots, the roofs and the gardens. |
| `roofs` | by `wealth` | One [covering](#roofs) or a list to choose from. |
| `trade` | `'homes'` | `homes`, `market`, `port` or `farms`, or how often to build each kind, such as `{ house: 3, shop: 1 }`. |
| `keep` | `[]` | Buildings that are already there. They can come from another district. |
| `clear` | `[]` | Ground to leave open: an area, `{ x, y, w, h }`, `{ x, y, r }`, `{ line, width }`, or a canal or road. |
| `change` | `[]` | Lots to build otherwise, each `{ at: [x, y] }` with a `kind`, `roof`, `cover` or `name`, or with `empty: true`. Throws if there is no lot there. |
| `alleys` | `true` | Whether an alley leads to the middle of each block. |
| `paved` | `'cobbles'` | `cobbles`, `flags` or `earth`. |
| `seed` | `1` | Any number. |

A block takes the same options from `density` down. Both keep their `lots`, `alleys` and `buildings`,
and `at(x, y)` returns the building that stands there, or `null`. A district also keeps its `streets`,
`squares` and `blocks`.

### Villages and castles

![A walled castle with a moat above a village along two lanes, with a river below](gallery/town-castle.jpg)

Give `village` and `castle` a piece of ground and the ways through it. They place the
buildings, and keep them as data on the result:

```js
const road = street([[-1, 14], [12, 13.4], [21.6, 8.7]], { kind: 'earth', width: 0.6 })
const hold = castle([[21, 4], [31, 4], [31, 13], [21, 13]], { ways: [road], style: 'round', seed: 6 })
const below = village([[1, 1], [19, 1], [19, 17], [1, 17]], { lanes: [road], density: 0.8, seed: 9 })
```

![Two villages and two castles](gallery/town-compounds.jpg)

| Function | Use and variations |
| --- | --- |
| [`village(area, { lanes, density, wealth, green, church, farmed, keep, clear, seed }?)`](../src/town/compounds.mjs#L41) | Houses along `lanes`, with gardens behind them. Without lanes it has one along its longer side. `green` has a `pond`, a `well` or `trees`, or is `false`. `farmed` from 0 to 1 sets how much of the outlying ground has farms and fields. Has `buildings`, `farms`, `streets`, `green`, `church` and `at(x, y)`. |
| [`castle(area, { ways, style, density, ditch, garden, keep, clear, seed }?)`](../src/town/compounds.mjs#L103) | Walls along the outline, with a gate wherever one of `ways` crosses them. `style: 'round'` has round towers with roofs, and `square` has open ones. The keep stands as far from the gates as it can. `ditch: false` for no moat. Has `walls`, `keep`, `buildings`, `ward`, `gates` and `at(x, y)`. |

### Buildings

![House, shop, tavern, warehouse, guildhall, temple, town hall, barn and shed from above, and an awning](gallery/town-buildings.jpg)

Each building stands around `x, y` with its front to the south. `turn` is clockwise in degrees. `w` is its width along the
street and `d` its depth, in cells. All of them also take `roof` (`gabled`, `hipped`, `pyramid`, `thatched`, `tiled` or
`slated`), `cover` (a [covering](#roofs)), `name` and `seed`. A building keeps its `outline`, `front`, `door` and `cover`.

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`house(x, y, { w, d, turn, roof, cover, name, seed }?)`](../src/town/buildings.mjs#L160) | Dwelling with a chimney or two. 0.85 by 1.2 cells. |
| Town | [`shop(x, y, options?)`](../src/town/buildings.mjs#L161) | Shop with an awning and a sign over the street. 0.95 by 1.25 cells. |
| Town | [`tavern(x, y, options?)`](../src/town/buildings.mjs#L162) | Inn around a yard with casks in it. 1.75 by 1.8 cells. |
| Town | [`warehouse(x, y, options?)`](../src/town/buildings.mjs#L163) | Store with roof lights, crates and a hoist over the door. 1.5 by 2.3 cells. |
| Town | [`guildhall(x, y, options?)`](../src/town/buildings.mjs#L164) | Great roof with dormers, a porch and a flag. 2.2 by 1.75 cells. |
| Town | [`temple(x, y, options?)`](../src/town/buildings.mjs#L165) | Nave and arms under a dome, behind a porch of columns. 2 by 2.8 cells. |
| Town | [`townHall(x, y, options?)`](../src/town/buildings.mjs#L166) | Two wings around a forecourt, for a court or a customs house. 2.9 by 2 cells. |
| Town | [`barn(x, y, options?)`](../src/town/buildings.mjs#L167) | Barn with a wide door. 1.15 by 1.9 cells. |
| Town | [`shed(x, y, options?)`](../src/town/buildings.mjs#L168) | Outhouse. 0.55 by 0.6 cells. |
| Town | [`raise(kind, lot, { roof, cover, name, tall, seed }?)`](../src/town/buildings.mjs#L139) | Any of these on four corners of any shape, clockwise with the front from the first to the second. `tall` sets the length of its shadow, in cells. |
| Town | [`awning([a, b], deep?, { colors, stripes }?)`](../src/town/buildings.mjs#L59) | Striped cloth over a shop front. |
| Town | [`lotAt(x, y, w, d, turn?)`](../src/town/buildings.mjs#L153) | Four corners of a lot around `x, y`. |
| Town | [`kindOf(kind)`](../src/town/buildings.mjs#L129) | Range of widths and depths of a kind of building, its height, and how it is laid out. |
| Town | [`shadeOf(pieces, tall)`](../src/town/buildings.mjs#L31) | Shadow of some convex areas of one height, for the `shade` of a [mark](#atlas-parts-and-geometry). |

### Roofs

![Gabled, hipped and pointed roofs in six coverings, a dome, a round roof, a terrace, a chimney, a dormer and a flag](gallery/town-roofs.jpg)

These return SVG for buildings of your own. `COVERS` lists the coverings: `terracotta`, `slate`, `thatch`, `shingle`,
`lead` and `copper`.

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`roof(corners, { shape, cover, ridge, into, seed }?)`](../src/town/roofs.mjs#L80) | Roof over four corners. `shape` is `gabled` (default), `hipped` or `pyramid`. `ridge` runs `back` from the front or `across` it, by default the longer way. `into` runs the front end that many cells into another roof. |
| Town | [`dome(x, y, r, { cover, ribs, lantern }?)`](../src/town/roofs.mjs#L100) | Dome on a drum. |
| Town | [`cone(x, y, r, { cover, sides }?)`](../src/town/roofs.mjs#L111) | Pointed roof of a round tower. `sides: 8` makes it octagonal. |
| Town | [`terrace(outline, { fill }?)`](../src/town/roofs.mjs#L119) | Flat roof inside a parapet. |
| Town | [`chimney(x, y, turn?, size?)`](../src/town/roofs.mjs#L126) | Chimney with its shadow. `turn` is in radians. |
| Town | [`dormer(x, y, fall, cover?, size?)`](../src/town/roofs.mjs#L131) | Gabled window on a slope that falls toward `fall`, in radians. |
| Town | [`flag(x, y, color?, size?)`](../src/town/roofs.mjs#L136) | Flag on a staff. |

### Streets and squares

![Cobbled, flagged and earth streets, steps, two squares, a market, a stall, a fountain, a well and a monument](gallery/town-streets.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`street(points, { width, kind, bend, seed }?)`](../src/town/streets.mjs#L54) | Street or road on its own. `kind` is `cobbles` (default), `flags` or `earth`. It keeps its line as `course`. Set `bend: false` for straight runs. |
| Town | [`steps(points, { width, tread }?)`](../src/town/streets.mjs#L59) | Steps up a lane, from the foot to the top. |
| Town | [`plaza(area, { kind, seed }?)`](../src/town/streets.mjs#L70) | Open place of `flags` (default), `cobbles`, `earth` or `grass`. |
| Town | [`market(area, { full, gap, clear, seed }?)`](../src/town/streets.mjs#L120) | Rows of stalls with walks between them. `full` is the fraction of pitches taken. Keeps its `stalls`. |
| Town | [`stall(x, y, { turn, w, d, colors, seed }?)`](../src/town/streets.mjs#L109) | Market stall under a striped tilt, with its counter to the south. |
| Town | [`fountain(x, y, r?)`](../src/town/streets.mjs#L90) | Fountain with an eight-sided basin. |
| Town | [`well(x, y, { size, turn }?)`](../src/town/streets.mjs#L98) | Well with a beam and bucket. |
| Town | [`monument(x, y, { size, tiers, turn, color }?)`](../src/town/streets.mjs#L103) | Statue on a stepped plinth. |
| Town | [`paving(line, width, { kind, seed }?)`](../src/town/streets.mjs#L39) | SVG of the stones or ruts along a street. |

### Gardens and greens

![Four kinds of tree, a copse, a hedge, three gardens, an orchard, a graveyard and fields](gallery/town-greens.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`tree(x, y, r?, { kind, hue, seed }?)`](../src/town/greens.mjs#L34) | One tree. `kind` is `oak` (default), `fruit`, `fir` or `bare`. `hue` is any `#rrggbb` color. |
| Town | [`trees(area, { r, gap, kind, hue, rows, seed }?)`](../src/town/greens.mjs#L40) | Trees over an area. They give way to whatever is placed there. Give a list of kinds for mixed stands. |
| Town | [`hedge(line, { width, hue, seed }?)`](../src/town/greens.mjs#L51) | Clipped hedge. |
| Town | [`garden(area, { kind, seed }?)`](../src/town/greens.mjs#L90) | `kitchen` beds (default), a `lawn`, or `formal` walks around a pond. |
| Town | [`orchard(area, { r, gap, hue, seed }?)`](../src/town/greens.mjs#L95) | Fruit trees in rows. |
| Town | [`graveyard(area, { wall, seed }?)`](../src/town/greens.mjs#L98) | Rows of graves with a few yews. |
| Town | [`fields(area, { size, hedged, seed }?)`](../src/town/greens.mjs#L118) | Strips of plowland in different crops. `size` is the square cells in each. Keeps its `strips`. |

### Walls and gates

![Round and square towers, a gatehouse, a bastion, three walls around a town and an open stretch of wall](gallery/town-walls.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`wall(points, { closed, gates, towers, every, r, cover, width, side, height }?)`](../src/town/walls.mjs#L62) | Wall with a walk behind its battlements. `gates` takes streets, and opens a gate wherever one crosses, or `{ at: [x, y], name, width }`. `towers` is `round` (default), `square`, `bastion` or `false`. They stand at the corners and `every` so many cells between them. `cover` roofs them. The battlements are to the left, or to the right with `side: -1`. Keeps its `gates` and `towers`. |
| Town | [`gate(x, y, turn?, { width, deep, r, cover, name }?)`](../src/town/walls.mjs#L42) | Gatehouse between two towers, for a street with heading `turn`, clockwise from the east. |
| Town | [`turret(x, y, r?, { kind, cover, turn, name }?)`](../src/town/walls.mjs#L25) | `round` (default) or `square` tower with battlements, or with a roof if it has a `cover`. |
| Town | [`bastion(x, y, turn?, { size, guns }?)`](../src/town/walls.mjs#L33) | Arrow-shaped platform for cannons. `turn` is clockwise from the north. |

### Waterside

![Open water, canals, a moat, bridges, a quay, a pier, a crane, ships, a boat and a shipyard](gallery/town-waterside.jpg)

`turn` is clockwise from the east in degrees.

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`water(area, { edge, seed }?)`](../src/town/waterside.mjs#L27) | Harbor, pond or broad river that deepens away from its banks. |
| Town | [`canal(points, { width, banks, closed, bend, seed }?)`](../src/town/waterside.mjs#L39) | Canal or stream between banks of `stone` (default) or `earth`. Two that meet run together. `bend: true` makes it curve. |
| Town | [`moat(area, { gap, width, banks, seed }?)`](../src/town/waterside.mjs#L54) | Water all around a wall, `gap` cells outside it. |
| Town | [`quay(points, { width, side, goods, seed }?)`](../src/town/waterside.mjs#L60) | Stone quay along the edge of the water, which is to the left of the line, or to the right with `side: -1`. `goods` is how much waits there, from 0 to 1. |
| Town | [`pier(x, y, turn?, { length, width, head }?)`](../src/town/waterside.mjs#L79) | Timber pier from the shore. `head: true` adds a landing at the end. |
| Town | [`crane(x, y, turn?, { size }?)`](../src/town/waterside.mjs#L89) | Harbor crane with its jib toward `turn`. |
| Town | [`bridge(x, y, turn?, { length, width, kind, houses, seed }?)`](../src/town/waterside.mjs#L98) | `stone` (default) or `timber` bridge. Pass `...crossing(street.course, canal.course)` for the first three. `houses: true` builds along both sides. |
| Town | [`ship(x, y, turn?, { length, beam, masts, sails, color, seed }?)`](../src/town/waterside.mjs#L118) | Ship with its bow toward `turn`. `sails` is `furled` (default), `set` or `false`. |
| Town | [`boat(x, y, turn?, { length, oars, color }?)`](../src/town/waterside.mjs#L140) | Rowing boat. |
| Town | [`shipyard(x, y, turn?, { length, seed }?)`](../src/town/waterside.mjs#L148) | Slip with a hull in frame, a shed and timber. `x, y` is the foot of the slip. |

### Farms and mills

![A farm around its yard, a windmill, a watermill, a haystack and a fence](gallery/town-outskirts.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`farm(x, y, { turn, w, d, cover, fenced, seed }?)`](../src/town/outskirts.mjs#L32) | House, barn, shed and hay around a yard, with the gate to the south. |
| Town | [`windmill(x, y, { size, turn, cover }?)`](../src/town/outskirts.mjs#L44) | Windmill with its sails spread. |
| Town | [`watermill(x, y, { turn, w, d, cover, seed }?)`](../src/town/outskirts.mjs#L58) | Mill with its wheel in the stream on its eastern side. |
| Town | [`haystack(x, y, r?)`](../src/town/outskirts.mjs#L23) | Round stack of hay. |
| Town | [`fence(points, { every, ink }?)`](../src/town/outskirts.mjs#L16) | Post-and-rail fence. |

## From one map to the next

These four maps make one journey. The port was drawn to match its name and shore on the map of
the country. The tavern and the cellar take their walls from the building in the port.

| A country, in Atlas | Saltmouth, a port on its coast, in Town |
| --- | --- |
| ![Harrowmark, with Saltmouth on its western shore](gallery/chart-region.jpg) | ![Saltmouth, with a tavern called The Drowned Lamp on the quay](gallery/town-port.jpg) |

| The Drowned Lamp, in Paint | The cellar under it, in Ink |
| --- | --- |
| ![The tavern by night, with a taproom, a kitchen and a back room around its yard](gallery/scene-tavern.jpg) | ![A plan of the cellars, with a secret door to a passage and a boat under the quay](gallery/plan-cellar.jpg) |

`houseOf` takes any building of a town and gives you the inside of it. A cell in Town is thirty
feet and one in Paint or Ink is five, so each wing becomes a room six times the size:

```js
import { houseOf } from '@battlecorp/battlemat-atlas/core'
import { fieldMap, scene } from '@battlecorp/battlemat-atlas/paint'
import { district } from '@battlecorp/battlemat-atlas/town'

const quarter = district([[2, 2], [22, 2], [22, 15], [2, 15]], {
  seed: 42, change: [{ at: [5, 5], kind: 'tavern', name: 'The Bell' }],
})
const bell = houseOf(quarter.buildings.find(({ name }) => name === 'The Bell'), {
  floor: ['boards', 'flags'],
})
const [x, y] = bell.rooms[0].at
const svg = fieldMap({
  cols: bell.cols + 2, rows: bell.rows + 2, ground: 'earth',
  body: scene(bell, { kind: 'table', x, y, w: 2, d: 1, laid: 'supper' }),
})
```

- **It is square with the grid.** The building is turned so that its front runs along the grid, no
  matter how it stands in the town. Walls go to whole cells. In the example towns none is
  more than about a cell from where the town has it.
- **You can walk through all of it.** Every room has a door, and the front door is where it is in the
  town. Name more places in `doors`, and each gets a door in the nearest wall.
- **What is around it comes along.** `bell.up(place)` says where a place in the town is on this
  map. Use it for the street, the quay or the roofs next door.
- **Floors line up.** `rooms[0].rects` is what [`floorPlan`](#rooms-passages-and-crossings) takes, so a
  cellar can have the same walls. Put the trapdoor and the ladder as far from `x` and `y` on
  both maps.

[The source of the tavern and the cellar](../examples/journey.mjs) shows all of this. Its
[tests](../test/journey.test.mjs) check that the maps agree.

![A house, a tavern and a temple from the inside in Paint and in Ink, with floorboards and a timbered wall in both](gallery/kit-rooms.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`houseOf(building, { x, y, times, turn, doors, windows, floor, walls, width }?)`](../src/core/house.mjs#L109) | Inside of a building, with its top left corner at `x, y`. `windows` is how many cells of wall there are to each, or 0 for none. `floor` is `boards` (default), `flags` or `cobbles`, or a list with one for each wing. `walls` are `timber` (default) or `stone`. `turn` it by quarters. Returns `{ x, y, cols, rows, rooms, door, doors, windows, up, things }`. |
| Core | [`closeUp(from, { times, to, turn }?)`](../src/core/house.mjs#L15) | Function that takes a place, or lists of them, to a map `times` as large, 6 unless you say. What was at `from` is at `to` there. |
| Core | [`postsOf(lines, { every }?)`](../src/core/house.mjs#L23) | Where the posts of a timbered wall stand, each as `[x, y, heading]`. |
| Paint / Ink | [`boards(area, r, { turn, wide, color }?)`](../src/paint/rooms.mjs#L15) · [`boards(area, { turn, wide, edge }?)`](../src/ink/rooms.mjs#L12) | Floorboards over an area of any shape. |
| Paint / Ink | [`timberWall(lines, { width, plaster, wood }?)`](../src/paint/rooms.mjs#L28) · [`timberWall(lines, { width }?)`](../src/ink/rooms.mjs#L19) | Timbered wall along a line, or a list of lines that join. |

You can place each of its parts in a scene yourself:

| Thing | What it is |
| --- | --- |
| `{ kind: 'boards', area, turn, wide }` · `{ kind: 'paving', area, laid }` | A floor of boards, or one `laid` with `flags` or `cobbles`. |
| `{ kind: 'wall', of: 'timber', line, width }` | A timbered wall, or one of stone without the `of`. It stops light. |
| `{ kind: 'door', x, y, w, turn }` · `{ kind: 'panes', line, width }` | A door and a row of windows. Leave a gap in the wall for them. |

## Geometry and helpers

Import these helpers from the entry point for the corresponding style.
Paint exports `CELL`, `FONT` and `DEFS`. Its drawing
module also exports `whole`, a transparent rectangle for sizing filter bounds.
The Ink pen defines `CELL`, `WALL`, `INK`, `PAPER` and `FLOOR`. Ink props
export the wash color `WASH`. Both drawing modules define `TAU` as a full turn
in radians.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`svg(cols, rows, body)`](../src/paint/drawing.mjs#L56) | Wrap fragments in a complete SVG with the Paint map filters, gradients and patterns. |
| Paint | [`px(cells)`](../src/paint/drawing.mjs#L5) | Convert cells to pixels rounded to one decimal. |
| Paint | [`inPx(pts)`](../src/paint/drawing.mjs#L86) | Convert a list of points from cells to pixels. |
| Paint | [`f(n)`](../src/paint/drawing.mjs#L65) | Round an SVG number to one decimal. |
| Paint | [`pick(r, list)`](../src/paint/drawing.mjs#L67) | Select a random item using the supplied generator. |
| Paint | [`cast(turn?, dx?, dy?)`](../src/paint/drawing.mjs#L72) | Compensate for rotation so shadows keep the same direction. Offsets in pixels. |
| Paint | [`along(pts, step?)`](../src/paint/drawing.mjs#L88) | Sample a polyline in cells. Returns `[x, y, heading]` with heading in radians. |
| Ink | [`rectCells([x, y, w, h])`](../src/ink/plan.mjs#L19) | Enumerate cells in a rectangle. |
| Ink | [`ellipseCells([cx, cy, rx, ry])`](../src/ink/plan.mjs#L24) | Enumerate cells with centers in the ellipse. |
| Ink | [`standing(plan, sizes?)`](../src/ink/plan.mjs#L235) | Validate placement with `place(what, room, [x, y], size?)` and inspect `problems`. A size is a side length in cells or a name in the size table. See [the hall](../examples/hall.mjs). |
| Ink | [`pt(x, y)`](../src/ink/pen.mjs#L21) | Convert cell coordinates to pixels on the warped sheet. |
| Ink | [`f(n)`](../src/ink/pen.mjs#L19) | Round to one decimal. |
| Ink | [`rectPoints(x, y, w, h, turn?)`](../src/ink/pen.mjs#L66) | Four rectangle corners rotated about the center. |
| Ink | [`ringPoints(cx, cy, rx, ry?, options?)`](../src/ink/pen.mjs#L71) | Ellipse or arc vertices. Set the count `n`, angles `from` and `to` in radians, `rough` and `seed`. |
| Ink | [`polar(cx, cy, r, a)`](../src/ink/pen.mjs#L119) | Offset point at radius `r` and angle `a` in radians. |
| Ink | [`deg(d)`](../src/ink/pen.mjs#L120) | Convert degrees to radians. |
| Ink | [`soften(points, free, rounds?)`](../src/ink/pen.mjs#L124) | Smooth selected corners of a loop. A flag in `free` controls each point. |
| Ink | [`withSheet(draw)`](../src/ink/pen.mjs#L31) | Run a drawing callback with a fresh count of clip IDs. `sheet` does this automatically. |
| Ink | [`nextClip()`](../src/ink/pen.mjs#L32) | Get a distinct sequence number for a clip ID inside a sheet. |
| Ink | [`fontFaces(fonts?)`](../src/ink/pen.mjs#L154) | Embed bundled typefaces in SVG definitions for custom lettering. Defaults to `fell`, `sc` and `title`. |
| Ink | [`fontFile(font, italic?)`](../src/ink/pen.mjs#L153) | Bytes of a bundled WOFF2 font. |
| Ink | [`letters(words, { font, italic }?)`](../src/ink/letters.mjs#L57) | Split words into `{ letter, width }` with widths in ems. Counts an entity such as `&amp;` as one letter. |
| Ink | [`measure(words, { size, spacing, font, italic }?)`](../src/ink/letters.mjs#L68) | Width in cells of words set with `text`. |

### Shared geometry

Every style can use these from `@battlecorp/battlemat-atlas/core`. Points, lines and areas are in cells.
Atlas also exports the functions that work on lines and fields, and Ink exports `hash` and `noise`.

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`rng(seed)`](../src/core/random.mjs#L3) | Generator of repeatable random numbers from 0 to 1. |
| Core | [`idOf(kind, text)`](../src/core/random.mjs#L13) | ID for a mask or clip, from the text of what it holds. |
| Core | [`hash(x, y, s?)`](../src/core/random.mjs#L24) | Repeatable value at an integer lattice point, with optional seed. |
| Core | [`noise(x, y, s?)`](../src/core/random.mjs#L31) | Smooth noise interpolated across lattice points. |
| Core | [`seedAt(x, y, seed?)`](../src/core/random.mjs#L37) | Seed for whatever stands at a point. |
| Core | [`mix(a, b, t)`](../src/core/geometry.mjs#L10) | Point a fraction `t` of the way from `a` to `b`. |
| Core | [`smooth(points, { closed, step }?)`](../src/core/geometry.mjs#L16) | Curve through points, as more points. |
| Core | [`flowing(points, { step }?)`](../src/core/geometry.mjs#L39) | The same for a line that may be a ring. One that ends where it began has no corner there. |
| Core | [`ragged(points, { closed, rough, step, ease, seed }?)`](../src/core/geometry.mjs#L51) | Break a line into bays and headlands, without letting it cross itself. `ease` rounds them off, and leaves out any that turn back on themselves. |
| Core | [`craggy(points, { rough, step, seed }?)`](../src/core/geometry.mjs#L70) | Roughen a line as rock breaks. A closed line stays closed. |
| Core | [`rounded(area)`](../src/core/geometry.mjs#L196) | Round off an outline of a few corners. |
| Core | [`course(points)`](../src/core/geometry.mjs#L125) | Measure a line. Returns its `length`, `at(distance)` as `[x, y, heading]` in radians and points `every(step)`. |
| Core | [`beside(points, off, step?)`](../src/core/geometry.mjs#L142) | Line that runs beside another, `off` cells to the right of its way, or to the left if `off` is negative. |
| Core | [`crossing(a, b)`](../src/core/geometry.mjs#L171) | First place line `a` crosses line `b`, as `[x, y, heading]` in degrees. Throws if they never meet. |
| Core | [`meeting(a, b)`](../src/core/geometry.mjs#L170) | Same as `crossing`, but returns `null` if they never meet. |
| Core | [`meetings(a, b)`](../src/core/geometry.mjs#L162) | Every place where line `a` crosses line `b`, each as `[x, y, heading]` in degrees. |
| Core | [`nearest(points, [x, y])`](../src/core/geometry.mjs#L148) | Nearest place on a line, as `[x, y, distance]`. |
| Core | [`inside(area, x, y)`](../src/core/geometry.mjs#L179) | Whether a point lies in an area. |
| Core | [`bounds(points)`](../src/core/geometry.mjs#L188) | Box around points, as `[left, top, right, bottom]`. |
| Core | [`scatter(area, gap, { squash, seed, stray }?)`](../src/core/geometry.mjs#L202) | Points spread over an area. They stay the same when its outline changes. |
| Core | [`field([left, top, right, bottom], step, value?)`](../src/core/geometry.mjs#L216) | Lattice of values such as heights. |
| Core | [`reading(field, x, y)`](../src/core/geometry.mjs#L224) | Value of a field at any point. |
| Core | [`isolines(field, level)`](../src/core/geometry.mjs#L266) | Lines along which a field has one value. |
| Core | [`soundings(shores, reach, step?)`](../src/core/geometry.mjs#L233) | Field of distances from the nearest shore, negative on land. |
| Core | [`box(x, y, w, h, turn?)`](../src/core/polygon.mjs#L34) | Rectangle around its middle, as an area. |
| Core | [`round(x, y, rx, ry?, sides?)`](../src/core/polygon.mjs#L39) | Circle or ellipse, as an area. |
| Core | [`laid(points, x, y, turn?)`](../src/core/polygon.mjs#L31) | Set down points drawn around their own middle at `x, y`, turned clockwise in degrees. |
| Core | [`extent(area)`](../src/core/polygon.mjs#L17) | Square cells that an area covers. |
| Core | [`centre(area)`](../src/core/polygon.mjs#L20) | Middle of an area, where it would balance. |
| Core | [`turning(area)`](../src/core/polygon.mjs#L15) | Twice the area, positive if its outline runs clockwise. |
| Core | [`clockwise(area)`](../src/core/polygon.mjs#L18) | The same outline, turned to run clockwise. |
| Core | [`convex(area)`](../src/core/polygon.mjs#L27) | Whether an area has no hollows. |
| Core | [`hull(points)`](../src/core/polygon.mjs#L42) | Smallest convex area around some points. |
| Core | [`lie(area)`](../src/core/polygon.mjs#L81) | How an area lies, as the `[heading, length, width]` of the smallest box around it. |
| Core | [`reach(area, [x, y], heading)`](../src/core/polygon.mjs#L55) | Distance from a point to the outline in one direction, and the index of the side it meets. |
| Core | [`strokes(area, heading, gap)`](../src/core/polygon.mjs#L69) | Parallel lines that hatch an area, each as two points. |
| Core | [`pieces(area)`](../src/core/polygon.mjs#L108) | Cut an area into convex pieces. |
| Core | [`common(a, b)`](../src/core/polygon.mjs#L93) | Area that two convex areas share. |
| Core | [`overlap(a, b)`](../src/core/polygon.mjs#L125) | Square cells that two areas share. |
| Core | [`meets(a, b)`](../src/core/polygon.mjs#L133) | Whether two areas overlap. |
| Core | [`holds(outer, inner)`](../src/core/polygon.mjs#L138) | Whether one area lies inside another. |
| Core | [`offEdge(area, [x, y])`](../src/core/polygon.mjs#L140) | Distance from a point to the outline of an area. |
| Core | [`between(a, b)`](../src/core/polygon.mjs#L149) | Distance between two areas, 0 if they meet. |
| Core | [`misses(line, width, areas)`](../src/core/polygon.mjs#L151) | Whether a line keeps at least `width` cells from each of some areas. |
| Core | [`groundOf(thing)`](../src/core/polygon.mjs#L159) | Areas that something takes up. Accepts an area, `{ x, y, w, h }`, `{ x, y, r }`, `{ line, width }`, or anything with an `outline` or an `area`. |
| Core | [`severed(area, line)`](../src/core/polygon.mjs#L172) | Cut an area in two along a line, as `[right, left]`. |
| Core | [`within(area, line)`](../src/core/polygon.mjs#L178) | Runs of a line that lie inside an area. |
| Core | [`parted(area, ways?, taken?, { step, least }?)`](../src/core/polygon.mjs#L292) | Return the ground left between ways (`{ line, width }`) after removing the areas in `taken`. Enclosed cutouts split the surrounding ground into separate outlines. |
| Core | [`inset(area, by, options?)`](../src/core/polygon.mjs#L326) | Areas left inside an outline once `by` cells are taken off all around. |
| Core | [`around(area, by, step?)`](../src/core/polygon.mjs#L329) | Outline `by` cells outside an area, with rounded corners. |
| Core | [`plain(points, by?, closed?)`](../src/core/polygon.mjs#L199) | Leave out the points of a line that lie within `by` cells of it. |
| Core | [`blend(a, b, t)`](../src/core/color.mjs#L3) | Color a fraction `t` of the way from one to another, each as `#rrggbb`. |
| Core | [`hullOf(length, beam, { stern, fullest, entry, points }?)`](../src/core/ship.mjs#L24) | Outline of a hull from above, with its bow to the east. |
| Core | [`breadthAt(t, { stern, fullest, entry }?)`](../src/core/ship.mjs#L19) | Breadth of a hull so far along it, as a fraction of its beam. |

## Contributing a drawing

1. **Reuse** a drawing when its shape and options fit. A shrub can use a small
   `tree` with a different hue. Look in every style before creating another prop.
2. **Extend** an existing primitive for a variation on the same object. The
   `open` option on `chest` is one example. Preserve the default appearance
   and existing call sites.
3. **Add a shared primitive** for a distinct object that other maps could use.
   Choose the style and module by purpose. Export new drawings through
   `src/paint.mjs`, `src/ink.mjs`, `src/atlas/chart.mjs` or `src/town.mjs`,
   and geometry that any style could use through `src/core.mjs`. Keep
   style-specific units and anchoring explicit.
4. **Keep one-off artwork local** to an adventure. A particular dungeon's title,
   clues or arrangement of symbols can live in its map module. Move a drawing
   into the library when other adventures can use it independently.

When the library changes, update the relevant table, link the implementation
and add a labeled example to [samples.mjs](../examples/samples.mjs).
Use a fixed seed for randomized examples. For a helper that produces data
only, document its result and list it among the helpers in
[the graphics tests](../test/graphics.test.mjs).

After [setting up Chromium](../README.md#development), run these
commands at the repository root.

```sh
npm run gallery
npm test
```

To draw only some of the pictures, give the start of their names, as in
`npm run gallery -- town- hearth`.
Inspect the changed pictures in [gallery/](gallery/) and commit them with
the reference so readers can browse on GitHub. The gallery command renders
the documentation images and refreshes the source line links in this file.
It works without local game builds.

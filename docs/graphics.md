# Map graphics reference

Find a drawing by name or image. Captions identify the style and function.
Each signature links to its implementation. See the [gallery examples](../examples/samples.mjs)
for exact arguments. Images scale to fit the page.

| Browse by subject | Paint examples | Ink examples |
| --- | --- | --- |
| [Ground, floors and paper](#ground-floors-and-paper) | Grass, earth, sand, crag, sea, boards, stone | Dungeon sheet, aged paper |
| [Trees, rocks and water](#trees-rocks-and-water) | Broadleaf, pine, stump, reeds, road, stream | Rubble, pool, fungi, dripstone |
| [Wild country](#wild-country) | Woodland, tundra, jungle, swamp, savanna, volcano, clearings | — |
| [Tree types](#tree-types) | Oak, birch, willow, palm, mangrove, acacia, dead and fallen trees | — |
| [Moving water](#moving-water) | Rapids, waterfall, shallows, stepping stones, footbridge, lava | — |
| [Broken rock](#broken-rock) | Rock shelf, ravine, fissure, scree, cave mouth | — |
| [Ground cover](#ground-cover) | Leaf litter, moss, brambles, mud, tracks | — |
| [Scene layouts](#scene-layouts) | Camp, market and temple | Same layouts in ink |
| [Camps](#camps) | Three tents, palisade, lookout, torch | Same props plus cart and rack |
| [Markets](#markets) | Stalls with seven kinds of goods, fountain | Stall, fountain, well |
| [Ruins](#ruins) | Standing, broken and fallen columns, low walls, paving | The same |
| [Wild country in ink](#wild-country-in-ink) | — | Trees, undergrowth, ledges, ravines, scree, streams |
| [Heights and slopes](#heights-and-slopes) | Hills, ledges and snow from one height field, mountain pass | Same terrain with hatching |
| [Light and dark](#light-and-dark) | Camp at dusk and at night, dark cellar, candlelit taproom | Ink wash outside the lamplight |
| [Building interiors](#maps-at-different-scales) | Rooms, walls, doors and windows for any Town house, tavern or temple | Same rooms and a cellar below |
| [Ships and the sea](#ships-and-the-sea) | Boarding a brig, wreck on a reef, four ships from one function | Plans of every deck |
| [On deck](#on-deck) | Masts, sails, rigging, cannon, helm, capstan, anchor, hatches, boat, gangplank | The same |
| [Below deck](#below-deck) | Bulkheads, bars, bunks, hammocks, stove, laid tables | Same props plus cabin door |
| [Reefs and waves](#reefs-and-waves) | Waves, whirlpool, shoals, rocks, coral, wake, flotsam | The same |
| [Walls and doors](#walls-and-doors) | Rampart, tower, wooden, secret and iron doors | Arch, door, gate, secret and vault doors |
| [Rooms, passages and crossings](#rooms-passages-and-crossings) | Rectangular floor plans | Round rooms, caves, chasms, bridges |
| [Furniture](#furniture) | Round table, stool, chair, bookcase, rug | Desk, bed, bench, post |
| [Supplies and transport](#supplies-and-transport) | Keg, open chest, well, cart | Barrel, crate, tent, boat |
| [Weapons and training](#weapons-and-training) | Sword, shield, target, arena | — |
| [Fire and tavern details](#fire-and-tavern-details) | Campfire, brazier, fireplace, mug, cat | Fire symbol |
| [Crypts and treasure](#crypts-and-treasure) | Sarcophagus, statue, cobweb, gem | Coffin, niches, bones, hoard |
| [Lettering and shapes](#lettering-and-shapes) | Pin plate, label, banner, curve | Compass, notes, polygons, arcs |

**Atlas** draws [regional and world maps](#regional-and-world-maps), from a parish to a world.
**Town** draws [town plans](#towns) and can generate streets and houses.

| Atlas | Examples |
| --- | --- |
| [Complete maps](#regional-and-world-maps) | Region, round world, parish, campaign map, treasure map |
| [High ground](#high-ground) | Mountain, range, volcano, hills, contours, hachures, scarp |
| [Seas, lakes and rivers](#seas-lakes-and-rivers) | Ragged coast, ripples, tinted shallows, tributary, waves |
| [Woods, fields and wastes](#woods-fields-and-wastes) | Seven kinds of tree, forest, plowland, marsh, dunes |
| [Roads, borders and color](#roads-borders-and-color) | Road, track, path, bridge, ford, border, long wall, wash |
| [Towns and landmarks](#towns-and-landmarks) | Village, city, keep, tower, ruin, standing stones, cave, camp |
| [Names and runes](#names-and-runes) | Lettering for realms, ranges, seas, rivers and towns |
| [Frames, titles and compasses](#frames-titles-and-compasses) | Frame, title scroll, compass, scale, squares, arrow, hand |
| [Ships and beasts](#ships-and-beasts) | Ship, sea serpent, whale, dragon, spider, web, birds |

| Town | Examples |
| --- | --- |
| [Complete towns](#towns) | Walled market town, village, port district |
| [Districts and blocks](#districts-and-blocks) | Medieval, grid and radial streets from a boundary and seed |
| [Villages and castles](#villages-and-castles) | Village lanes, castle with keep, ward and moat |
| [Buildings](#buildings) | House, shop, tavern, warehouse, guildhall, temple, town hall, barn, shed |
| [Roofs](#roofs) | Gabled, hipped and pointed roofs, six coverings, dome, terrace, chimney |
| [Streets and squares](#streets-and-squares) | Street, steps, square, market stalls, fountain, well, monument |
| [Gardens and greens](#gardens-and-greens) | Trees, hedge, three gardens, orchard, graveyard, fields |
| [Walls and gates](#walls-and-gates) | Wall with towers, bastion, gatehouse |
| [Waterside](#waterside) | Harbor, canal, moat, quay, pier, crane, bridges, ships, shipyard |
| [Farms and mills](#farms-and-mills) | Farm, windmill, watermill, haystack, fence |

See also [using the drawings](#using-the-drawings), [geometry and helpers](#geometry-and-helpers)
and [contributing a drawing](#contributing-a-drawing).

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

- **Coordinates** start at the top left. `x` increases east and `y` increases south.
  Use cells unless a function specifies pixels. A point is `[x, y]`, a path is
  a list of points and a rectangle is `[x, y, w, h]` measured from its top left.
  `turn` is clockwise in degrees unless otherwise noted.
- **Drawing order** matters. Most props return SVG fragments. Concatenate them
  in order so later shapes cover earlier ones.
- **Seeds** make drawings repeatable. In Paint, pass the function returned by
  [`rng(seed)`](../src/core/random.mjs#L3) as `r`. In Ink, `r` is a radius and `seed` is a number.
- **Combining styles** requires matching cell sizes. Wrap both styles in Paint's
  `svg` and put Ink drawings inside `<g transform="scale(1.4)">`. For Ink
  lettering and aged paper, add `<defs>${fontFaces()}${paperDefs()}</defs>`.
- **Signatures** mark optional arguments with `?`. Braces group keys in one options object.

The [gallery code](../examples/samples.mjs) uses these shortcuts.

| Style | Example call | Drawing function |
| --- | --- | --- |
| Paint | `p('tree', ...)` | `tree(...)` |
| Ink | `i('bed', ...)` | `bed(...)` |
| Atlas | `a('range', ...)` | `range(...)` |
| Town | `t('house', ...)` | `house(...)` |

## Ground, floors and paper

![Ten outdoor surfaces, stone and board floors, a dungeon sheet and aged paper](gallery/maps.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`fieldMap({ cols, rows, ground?, seed?, body?, plates?, lighting?, title?, vignette? })`](../src/paint/maps.mjs#L159) | Outdoor map. Set `ground` to `grass` (default), `earth`, `sand`, `crag`, `tundra`, `jungle`, `swamp`, `savanna`, `volcanic`, `sea` or a custom object modeled on `GROUNDS`. Pass SVG in `body`. Set `vignette: false` for even edges. |
| Paint | [`floorPlan(cols, rows, rooms)`](../src/paint/maps.mjs#L38) | Merges floor rectangles. Returns `isFloor(x, y)` and merged boundary segments in `edges` for the stone map and mat walls. |
| Paint | [`stoneMap({ plan, seed?, under?, over?, doors?, plates?, lights?, lighting?, title? })`](../src/paint/maps.mjs#L66) | Flagstones, solid rock, cracks, moss and walls. Layer rugs in `under`, furniture in `over` and door artwork in `doors`. |
| Paint | [`boardsMap({ cols, rows, room, seed?, under?, over?, doors?, windows?, plates?, lights?, lighting?, title? })`](../src/paint/maps.mjs#L189) | Timber room. Each window is `[x, y, length, vertical]` and casts daylight. |
| Ink | [`sheet({ plan, shapes, furniture?, clearings?, labels?, margins?, lighting?, grid?, numbers?, border?, fonts? })`](../src/ink/sheet.mjs#L267) | Complete ink map with hatching, wear and doors. `furniture()` returns `{ under, over }`. `margins()` returns SVG. Set `grid`, `numbers` or `border` to false to omit each decoration. With `numbers: false`, supply `fonts` only for custom labels. |
| Ink | [`paper(width, height, seed?)`](../src/ink/sheet.mjs#L28) | Background and overlays in **pixels**. Place artwork between `under` and `over`. |
| Ink | [`paperDefs(seed?)`](../src/ink/sheet.mjs#L19) | Grain, mottling, bleaching and edge filters for the SVG `<defs>`. Use the same seed as `paper`. |

- In Paint, `plates` lists pin cells `[x, y]`. In `stoneMap`, each light is
  `[x, y, radius]`. Add `false` as the fourth value to omit the brazier.
  In `boardsMap`, lights add only a glow.
- In Ink, `clearings` reserves unhatched areas with `{ x, y, w, h }` or `{ x, y, r }`.
  Use `labels: { roomId: [x, y] }` to position room numbers, especially in caves.

## Trees, rocks and water

![Broadleaf trees in green and autumn colors, pine, undergrowth, cliffs, water, fungi, nest and feather](gallery/terrain.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`tree(x, y, radius, r, { hue, kind }?)`](../src/paint/terrain.mjs#L10) | Broadleaf canopy from above. Set `hue` for autumn foliage or reduce the radius for shrubs. See [tree types](#tree-types). |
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
| Ink | [`crystal(x, y, s?, turn?)`](../src/ink/props.mjs#L142) | Faceted diamond. `s` sets half the height. The crystal stays upright even if you specify `turn`. |
| Paint | [`nest(x, y, radius, r)`](../src/paint/terrain.mjs#L233) | Woven nest with three speckled eggs. |
| Paint | [`feather(x, y, turn?, color?)`](../src/paint/terrain.mjs#L254) | Single feather with a dark shaft. |

Mix `tree` and `pine` to vary the canopy.

## Wild country

![A river falls into a pool below a rock shelf, runs over rapids and passes under a footbridge, with a cave, scree and a ravine](gallery/wild-gorge.jpg)

`woodsOf` generates vegetation and terrain features for an area and biome.
It returns a plain data object that you can edit before drawing it with `scene`.

```js
import { rng, woodsOf } from '@battlecorp/battlemat-atlas/core'
import { fieldMap, road, scene } from '@battlecorp/battlemat-atlas/paint'

const r = rng(7)
const trail = { line: [[-1, 6], [5, 5], [15, 3]], width: 1.2 }
const wood = woodsOf([[-1, -1], [15, -1], [15, 10], [-1, 10]], { biome: 'woodland', paths: [trail], seed: 3 })
const art = scene(wood)
const svg = fieldMap({ cols: 14, rows: 9, ground: wood.ground, body: art.ground + road(trail.line, 1.1, r) + art.low + art.high })
```

- Use `keep`, `paths` and `clear` to keep vegetation off existing objects, paths and clearings.
- Position determines each object's seed. Clearing one corner leaves the rest of the woods unchanged.
- Raising `density: 0.4` to `0.8` adds trees without moving existing ones.
- Filter or edit `wood.things` before rendering.

| Tundra | Jungle |
| --- | --- |
| ![Heath, boulders and old snow, with wolf tracks and a stream](gallery/wild-tundra.jpg) | ![Palms and broad trees over a pool below a waterfall](gallery/wild-jungle.jpg) |

| Swamp | Savanna |
| --- | --- |
| ![Boardwalks over mud and dark pools between mangroves and dead trees](gallery/wild-swamp.jpg) | ![Acacias around a waterhole with trodden mud and hoof tracks](gallery/wild-savanna.jpg) |

| Volcano |
| --- |
| ![Lava streams between charred trees, with stepping stones across](gallery/wild-volcano.jpg) |

[wilds.mjs](../examples/wilds.mjs) shows how to combine generated vegetation with manually placed features.

These six versions of one clearing differ only in ground cover.

![The same clearing with leaf litter, moss, roots, brambles, mud and tracks](gallery/wild-clearing.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`woodsOf(area, { biome, density, age, keep, paths, clear, seed }?)`](../src/core/wilds.mjs#L35) | Choose a `biome` from `BIOMES` (`woodland`, `pinewood`, `tundra`, `jungle`, `swamp`, `savanna` or `volcanic`). `density` and `age` range from 0 to 1. Older trees are larger and some are dead or fallen. Returns `{ biome, ground, things }`. |
| Core | [`clearingOf(area, { glade, cover, … }?)`](../src/core/wilds.mjs#L67) | Accepts all `woodsOf` options. `glade` outlines the clearing and `cover` lists its ground cover (`leaves`, `moss`, `roots`, `brambles`, `mud`, `tracks`). |
| Core | [`blob(x, y, rx, ry?, { seed, rough, sides }?)`](../src/core/wilds.mjs#L30) | Irregular outline for ponds, patches and clearings. |
| Core | [`site(area, { keep, paths, clear, seed }?)`](../src/core/compose.mjs#L23) | Custom layout tools. `free(place, room)` checks available space, `take(...things)` reserves it and `strew(gap, make, options)` finds positions for multiple objects. |
| Core | [`chosen(weights, luck)`](../src/core/compose.mjs#L72) | Pick a name from a table of weights such as `{ oak: 3, birch: 1 }`. |
| Paint | [`scene(...layouts)`](../src/paint/scenes.mjs#L50) | Use the result as an SVG string or combine its `ground`, `low` and `high` layers with your own drawings. Add custom objects as `{ svg, layer, x, y }`. `THINGS` lists supported kinds. |

<a id="trees-of-every-kind"></a>

### Tree types

![Oak, birch, willow, fir, palm, mangrove, acacia and dead tree, with a fallen tree, roots and a fern](gallery/wild-trees.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`tree(x, y, radius, r, { kind, hue }?)`](../src/paint/terrain.mjs#L10) | Set `kind` to `broadleaf` (default), `oak`, `birch`, `willow`, `fir`, `palm`, `mangrove`, `acacia` or `dead`. `hue` recolors the leaves. A dead tree with a `hue` is charred. |
| Paint | [`fallenTree(x, y, turn, length, r, { hue, moss }?)`](../src/paint/woods.mjs#L138) | Trunk with torn roots at one end and broken boughs at the other. Set `hue` if it still has its leaves. |
| Paint | [`roots(x, y, radius, r, { count, color }?)`](../src/paint/woods.mjs#L131) | Roots spreading from a trunk. Draw them before the tree. |
| Paint | [`fern(x, y, radius, r, { hue, light }?)`](../src/paint/woods.mjs#L153) | Fern, or any low plant with fronds. |

### Moving water

![Rapids, a waterfall, shallows, stepping stones, plank and rope bridges, and lava](gallery/wild-waters.jpg)

Draw `stream` or `water` first, then add these features.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`rapids(points, width, r, { white, rocks }?)`](../src/paint/rapids.mjs#L16) | Trace the rapids downstream using the stream's width. `rocks` sets the number of rocks per cell along the stream. |
| Paint | [`waterfall(x, y, turn, width, r, { height, mist, rocks }?)`](../src/paint/rapids.mjs#L49) | Waterfall starting at `x, y`. At `turn` 0 it flows down the page. `height` sets its length on the map. |
| Paint | [`shallows(points, r, { bed, bank }?)`](../src/paint/rapids.mjs#L75) | Wading area. Draw it over a stream for a ford or add a `bank` to use it on its own. |
| Paint | [`steppingStones(points, r, { size, gap, light, wet }?)`](../src/paint/rapids.mjs#L96) | Flat stones along a line, `gap` cells apart. |
| Paint | [`footbridge(from, to, r, { width, ropes, missing }?)`](../src/paint/rapids.mjs#L107) | Plank bridge between two points. Set `ropes: true` for a rope bridge. `missing` sets the fraction of missing planks. |
| Paint | [`lava(points, width, r, { pool, crust }?)`](../src/paint/cover.mjs#L97) | Lava flow along a line or a pool with `pool: true`. `crust` controls how much has cooled. |

### Broken rock

![Rock shelves, ravines dry and with a torrent, a fissure with and without fire, scree and a cave mouth](gallery/wild-rocks.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`ledge(points, r, { side, drop, rough, hue, sat, light, stones, seed }?)`](../src/paint/rocks.mjs#L38) | Rock shelf with a drop to the right of the line, or left with `side: -1`. `drop` sets the face width in cells. Values above 0.7 produce two steps. |
| Paint | [`ravine(points, width, r, { floor, rough, hue, sat, light, seed }?)`](../src/paint/rocks.mjs#L56) | Ravine along a line. Add a third coordinate from 0 to 1 to narrow the ravine at that point. Set `floor: 'water'` for a torrent. |
| Paint | [`fissure(points, width, r, { glow, branches, seed }?)`](../src/paint/rocks.mjs#L76) | Crack that closes at both ends. Set `glow` to a color for fire below. |
| Paint | [`scree(area, r, { fall, size, density, hue, sat, light }?)`](../src/paint/rocks.mjs#L91) | Loose stones on a slope. `fall` sets the downhill direction in degrees. 90 points down the page. |
| Paint | [`caveMouth(x, y, turn, width, r, { depth, hue, sat, light }?)`](../src/paint/rocks.mjs#L111) | Cave entrance in rock. At `turn` 0 it faces down the page. |

### Ground cover

![Leaf litter, moss, brambles, dry and wet mud, a verge, and tracks of boots, hooves, paws, claws and wheels](gallery/wild-cover.jpg)

`verge` and `tracks` follow a line. The other functions take an area.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`leaves(area, r, { density, hues, size }?)`](../src/paint/cover.mjs#L21) | Fallen leaves. `hues` sets the endpoints of the color range. |
| Paint | [`moss(area, r, { density, hue }?)`](../src/paint/cover.mjs#L36) | Overlapping patches of moss. |
| Paint | [`brambles(area, r, { density, berries, hue }?)`](../src/paint/cover.mjs#L45) | Arching thorny canes, with or without berries. |
| Paint | [`mud(area, r, { wet, color }?)`](../src/paint/cover.mjs#L60) | Mud. `wet` ranges from 0 (dry and cracked) to 1 (standing water). |
| Paint | [`tracks(points, r, { kind, stride, color, opacity, scale }?)`](../src/paint/cover.mjs#L83) | Tracks follow the line in the direction of travel. Choose `boots`, `hooves`, `paws`, `claws` or `wheels`. |
| Paint | [`verge(points, r, { gap, stones, hue }?)`](../src/paint/cover.mjs#L109) | Grass and stones along the edge of water or a wood. |

<a id="scenes-that-arrange-themselves"></a>

## Scene layouts

![Tents, stores and torches around a campfire in a wood, with a cart across the trail](gallery/scene-camp.jpg)

`campOf`, `marketOf` and `templeOf` calculate object positions and return a layout.
Draw it in both Paint and Ink to keep the battle map and pen drawing aligned.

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

[scenes.mjs](../examples/scenes.mjs) combines generated camps and woods with manually
placed objects. It also includes the mountain pass and camp lighting examples below.

- Use `keep`, `paths` and `clear` to protect existing objects and reserve open space.
- Layouts keep camp entrances, stall fronts and the route from temple steps to altar clear.
- Increasing `density` preserves existing tents and stalls. New ones may displace small supplies.
- Lowering `condition` can collapse more tents or break more columns. Existing damage remains.
- Adding a building in one corner leaves the other corners unchanged.

Each entry in `things` is a plain object such as `{ kind: 'tent', x, y, turn, w, d, seed }`.
Save entries as JSON, edit them or add your own. To avoid overlaps, pass one layout's
`things` as `keep` when generating the next. Each style lists supported kinds in `THINGS`.
Ink skips objects that only color the ground, such as moss.

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`campOf(area, { style, density, condition, hearth, paths, keep, clear, seed }?)`](../src/core/scenes.mjs#L43) | Camp around a fire. Set `style` to `bandits`, `soldiers` or `travellers`. `hearth` positions the fire. Returns `{ area, hearth, entrances, things }` with one `[x, y, heading]` per incoming path. |
| Core | [`marketOf(area, { style, density, wealth, middle, paving, aisle, paths, keep, clear, seed }?)`](../src/core/scenes.mjs#L113) | Stalls in `rows` or a `ring`. `wealth` (`poor`, `modest` or `rich`) determines the goods. Set `middle` to `well`, `fountain`, `statue` or `false`. `aisle` sets walkway width. Each stall includes its `outline` and the strip in `front` of the counter. |
| Core | [`templeOf(x, y, { style, w, d, turn, condition, age, biome, keep, seed }?)`](../src/core/scenes.mjs#L151) | Temple centered at the given point. Choose `columned`, `round` or `hall`. `condition` controls damage and `age` controls overgrowth. Steps face down the page by default. Use `turn` to rotate. Returns `{ outline, floor, altar, entrance, way, things }`. |
| Core | [`entriesOf(area, paths)`](../src/core/compose.mjs#L52) | Path entrances as `[x, y, heading]`. The heading points inward in degrees. |
| Core | [`picture(layouts, drawn)`](../src/core/compose.mjs#L94) | Draw layouts in a style of your own. `drawn` maps each kind to `[layer, draw]`, where `draw(thing, r)` returns SVG and `layer` is `ground`, `low` or `high`. |
| Ink | [`scene(...layouts)`](../src/ink/scenes.mjs#L45) | Draw layouts in pen and ink. Works like `scene` in Paint. |
| Ink | [`openSheet({ cols, rows, ground, body, margins, grid, lighting, seed, fonts })`](../src/ink/scenes.mjs#L52) | Open terrain without surrounding rock. Pass a scene as `body` to show the grid on floors. Use `margins` for lettering or `fonts: []` to omit embedded fonts. |

### Camps

![Tents, a bedroll, a palisade, a lookout and a torch in both styles, with a cart and a rack in ink](gallery/kit-camps.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`tent(x, y, turn, r, { kind, w, d, color, trim, worn, down }?)`](../src/paint/camps.mjs#L22) | Choose `ridge`, `bell` or `lean`. The entrance faces down the page by default. `worn` (0 to 1) controls canvas patches. Set `down: true` to collapse the tent. |
| Ink | [`shelter(x, y, turn?, { kind, w, d, down, seed }?)`](../src/ink/outdoors.mjs#L68) | The same tents in ink. |
| Paint / Ink | [`bedroll(x, y, turn, r, { color }?)`](../src/paint/camps.mjs#L58) · [`bedroll(x, y, turn?)`](../src/ink/outdoors.mjs#L80) | Bedroll with the pillow at the top. |
| Paint / Ink | [`palisade(points, r, { post, gone, color }?)`](../src/paint/camps.mjs#L65) · [`palisade(points, { post, gone, seed }?)`](../src/ink/outdoors.mjs#L82) | Sharpened posts along a line. `gone` sets the fraction of missing posts. |
| Paint / Ink | [`lookout(x, y, turn, r, { size, flag }?)`](../src/paint/camps.mjs#L78) · [`lookout(x, y, turn?, size?)`](../src/ink/outdoors.mjs#L84) | Raised platform with a ladder. `flag` is a color. |
| Paint / Ink | [`torch(x, y, { lit, reach }?)`](../src/paint/camps.mjs#L84) · [`torch(x, y, { lit }?)`](../src/ink/outdoors.mjs#L85) | Torch on a post. `reach` sets the glow radius. |
| Ink | [`cart(x, y, turn?)`](../src/ink/outdoors.mjs#L87) · [`rack(x, y, w?, turn?)`](../src/ink/outdoors.mjs#L88) | Two-shaft cart and a rack of spears and swords. |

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
| Paint / Ink | [`column(x, y, radius, r, { state, turn, length, hue, sat, light }?)`](../src/paint/ruins.mjs#L15) · [`column(x, y, r?, { state, turn, length, seed }?)`](../src/ink/outdoors.mjs#L106) | Choose `standing`, `broken` or `fallen`. `turn` sets the direction of a fallen column. |
| Paint / Ink | [`stoneWall(points, width, r, { low, hue, sat, light }?)`](../src/paint/ruins.mjs#L75) · [`stoneWall(points, width?, { low }?)`](../src/ink/outdoors.mjs#L135) | Stone blocks along a line. Set `low: true` for a ruined wall. |
| Paint / Ink | [`paved(area, r, { kind, gone, bed, size, hue, sat, light }?)`](../src/paint/ruins.mjs#L43) · [`paved(area, { size, gone, seed }?)`](../src/ink/outdoors.mjs#L116) | Pave an area with `flags` or `cobbles`. `gone` sets the fraction of missing stones and `bed` sets the underlying color. |
| Paint / Ink | [`podium(area, { steps, tread, hue, sat, light }?)`](../src/paint/ruins.mjs#L68) · [`podium(area, { steps, tread }?)`](../src/ink/outdoors.mjs#L130) | Raised floor with steps down on all sides. |

### Wild country in ink

![Nine kinds of tree, undergrowth, a boulder, a log, ledges, ravines, a fissure, scree, a stream, a cave mouth and a scene in ink](gallery/kit-woods.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Ink | [`crown(x, y, r, { kind, seed }?)`](../src/ink/outdoors.mjs#L21) | Tree canopy. `CROWNS` lists the same kinds as Paint's `tree`. |
| Ink | [`sprig(x, y, r?, { kind, seed }?)`](../src/ink/outdoors.mjs#L40) | Choose `fern`, `bush`, `heath`, `tussock`, `reeds` or `flowers` for undergrowth. |
| Ink | [`boulder(x, y, r?, { seed }?)`](../src/ink/outdoors.mjs#L49) · [`log(x, y, turn?, length?, thick?)`](../src/ink/outdoors.mjs#L55) | Faceted stone and a felled trunk. |
| Ink | [`ledge(points, { side, drop, rough, seed }?)`](../src/ink/rocks.mjs#L37) | Rock shelf with strokes down its face. The ground drops to the right of the line, or to the left with `side: -1`. |
| Ink | [`ravine(points, width, { floor, rough, seed }?)`](../src/ink/rocks.mjs#L46) · [`fissure(points, width?, { branches, seed }?)`](../src/ink/rocks.mjs#L55) | Dark ravine and branching crack. Set `floor: 'water'` for a torrent in the ravine. |
| Ink | [`scree(area, { fall, size, seed }?)`](../src/ink/rocks.mjs#L63) · [`stream(points, width?, { seed }?)`](../src/ink/rocks.mjs#L76) | Loose stones that grow larger downhill (in the direction of `fall`) and a stream with banks. |
| Ink | [`footbridge([ax, ay], [bx, by], { width, ropes, seed }?)`](../src/ink/outdoors.mjs#L58) | Plank bridge between two points. Set `ropes: true` for a rope bridge. |
| Ink | [`caveMouth(x, y, turn?, width?, { depth, seed }?)`](../src/ink/rocks.mjs#L85) | Cave entrance. It faces down the page at `turn` 0. |

## Heights and slopes

![A road past a camp, over a timber bridge and between snowy ledges](gallery/scene-pass.jpg)

`terrain` calculates a height field from hills, ridges and valleys.
Reuse the field across styles to align ledges, shadows and contours.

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

`terrain` applies forms in order and measures height in cells. `rough` varies the
edges of all forms except `valley`, `level` and `tilt`, which follow the input exactly.

| Form | What it does |
| --- | --- |
| `{ hill: [x, y], r, height }` | Rounded hill with a radius of `r` cells from center to base. |
| `{ ridge: line, breadth, height }` | Long hill following a line. |
| `{ plateau: area, height, edge }` | Flat top with slopes `edge` cells wide. |
| `{ hollow: area, depth, edge }` | Flat-bottomed depression with slopes `edge` cells wide. |
| `{ valley: line, width, floor, edge }` | Cut a valley along a line down to elevation `floor`. |
| `{ level: area, at, edge }` | Flatten the area at elevation `at` or at its center's elevation. |
| `{ tilt: degrees, rise }` | Raise the ground by `rise` per cell in the specified direction. |

`passOf` generates a mountain pass with a level road. It also levels areas in
`keep` and `clear` up to the road bank.

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`terrain(area, forms, { step, rough, seed }?)`](../src/core/terrain.mjs#L70) | Height field for an area or `[left, top, right, bottom]`. Read the elevation at a point with `reading(land, x, y)`. |
| Core | [`reliefOf(land, { every, from, steep, light, low, shade, contours, seed }?)`](../src/core/terrain.mjs#L121) | Returns ledges, slopes and shadows as `{ land, things }` for `scene`. `every` sets the vertical spacing of ledges on slopes of at least `steep`. `light` sets the direction the light comes from. Lower `low` values lengthen shadows. `contours` sets the contour interval. |
| Core | [`passOf(area, { road, width, height, gorge, cave, snow, density, biome, every, light, low, keep, clear, seed }?)`](../src/core/pass.mjs#L30) | Mountain road with an optional bridged `gorge` and `cave`. `snow` controls snow cover from 0 to 1. Returns `{ land, road, gorge, bridges, cave, entrances, things, … }`. |
| Core | [`slopeAt(land, x, y)`](../src/core/terrain.mjs#L91) | Returns `steep` (vertical drop per horizontal cell) and `heading` (downhill direction in degrees). |
| Core | [`levels(land, level)`](../src/core/terrain.mjs#L94) | Smooth contours at one elevation, each a `course` with higher ground on the right. |
| Core | [`above(land, level, value?)`](../src/core/terrain.mjs#L102) | Areas above a given elevation. Pass `value(x, y)` to apply the threshold to another measure, such as snow cover. |
| Core | [`raised(spines, { height, breadth, step, seed }?)`](../src/core/terrain.mjs#L21) | Height field around ridge lines, used by Atlas `range`. |
| Paint / Ink | [`shading(areas, { tone, cast, joined }?)`](../src/paint/relief.mjs#L14) · [`shading(areas, { tone, light, cast, joined, seed }?)`](../src/ink/relief.mjs#L15) | Shading for areas with or without holes. `tone` ranges from -1 (dark) to 1 (sunlit). Set `cast: true` for a sharper shadow. |
| Paint / Ink | [`contour(points, { heavy, height }?)`](../src/paint/relief.mjs#L18) · [`contour(points, { heavy, height }?)`](../src/ink/relief.mjs#L36) | Contour line labeled with `height`. |
| Paint / Ink | [`snowfield(areas, r)`](../src/paint/relief.mjs#L25) · [`snowfield(areas, { seed }?)`](../src/ink/relief.mjs#L42) | Snow cover. Ink adds a dotted outline. |

![The same pass in ink, with hatched ledges and a black gorge](gallery/plan-pass.jpg)

## Light and dark

| At dusk | By night |
| --- | --- |
| ![The camp of outlaws in the last light, with long shadows and the fire lit](gallery/scene-dusk.jpg) | ![The same camp in the dark, lit by its fire and four torches](gallery/scene-night.jpg) |

Paint, Ink and Town maps accept an optional `lighting` object. Omit it for the
default appearance. `lightsOf` finds light sources such as fires and torches
and identifies objects that block their light.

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
| `ambient` | Choose `day`, `dusk`, `night`, `indoors`, `dark` or a custom `{ color, dark }` with `dark` from 0 to 1. |
| `lights` | Each source takes `{ x, y, radius, bright, color, strength, height }`. Distances use cells. Light stays at full strength through `bright` and fades to zero at `radius`. |
| `stands` | Use `{ line }` for walls or supply objects with an `outline`, radius `r` or `width`. Set `tall` to specify height. Light passes over objects lower than the lamp, leaving short shadows. |

Walls automatically block light in `stoneMap`, `boardsMap` and Ink's `sheet`.
Closed doors also block light in `sheet`. Both Paint maps include any lights
passed in `lights`. Ink uses a wash for dark areas.

![A cellar in Paint and in Ink with two fires, a taproom by candlelight and a town street by night](gallery/kit-lights.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`lightsOf(...layouts)`](../src/core/light.mjs#L54) | Returns `{ lights, stands }` for the layouts. Sources include lit fires, braziers, torches, lanterns, stoves and objects with a `light` property such as `{ ...altar, light: { radius: 3 } }`. Set `lit: false` to disable a source. |
| Core | [`shadowsOf(layouts, { light, low, tone }?)`](../src/core/light.mjs#L65) | Returns a layout of sun shadows to draw with the objects. Pass an `AMBIENT` entry to set the sun's position for a time of day. |
| Core | [`seenFrom([x, y], reach, stands?, { into }?)`](../src/core/light.mjs#L87) | Area visible or lit from a point. |
| Core | [`daylight(ambient?)`](../src/core/light.mjs#L32) | Outdoor daylight level from 0 to 1. |
| Core | [`lightOver(lighting, { width, height, cell, stands, wash, glow })`](../src/core/light.mjs#L114) | Applies the standard map lighting overlay to a custom map. Dimensions use pixels. |
| Town | [`lampsOf(...parts, { share, seed }?)`](../src/town/lamps.mjs#L15) | Door lamps and buildings that block light in a district, village or castle. Set `share` to 0 to leave all lamps off. |

## Ships and the sea

![A sloop grappling a brig, with gangplanks between the ships and a boat nearby](gallery/scene-boarding.jpg)

`shipOf` generates a hull, decks and their contents. Use the same layout for
an upper-deck battle map and plans of the lower decks.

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

| Deck plans in Ink | The same brig after a storm |
| --- | --- |
| ![Upper deck, berth deck and hold with letters marking the ladders](gallery/plan-decks.jpg) | ![The brig split in two on a reef, with fallen masts overboard and a nearby whirlpool](gallery/scene-wreck.jpg) |

[ships.mjs](../examples/ships.mjs) draws the same brig three ways and shows how
to connect two ships with a gangplank.

- Draw waves, reefs and wakes in one `scene`, then ships in a second `scene`.
- Masts, hatches and ladders align across decks. `links` lists each ladder as
  `{ from, to, x, y }`, with decks numbered from the top.
- Increasing `cargo` or `crew` preserves existing crates and hammocks.
- Lowering `condition` adds damage, including fallen masts and broken planks.
  Below one third, the hull splits in two.

You can also place these objects directly in a scene.

| Scene object | Description |
| --- | --- |
| `{ kind: 'waves', area, heading, height, seed }` | Waves travel toward `heading` and break as `height` approaches 1. |
| `{ kind: 'whirlpool', x, y, r, depth, spin, seed }` | Use `spin: -1` for a counterclockwise whirlpool. |
| `{ kind: 'gangplank', line: [from, to], width }` · `{ kind: 'grapnel', line: [from, to] }` | A plank for crossing between ships and a rope with a hook at the far end. |
| `{ kind: 'skiff', x, y, w, d, turn, oars }` | Rowboat with `oars` set to `in`, `out` or `false`. |

![A sloop and a cog under sail, a brig, a galleon, the brig at two stages of ruin, and three decks in ink](gallery/kit-ships.jpg)

| `style` | Length × beam (5 ft cells) | Minimum `length` | Masts | Guns per side | Decks |
| --- | --- | --- | --- | --- | --- |
| `sloop` | 12 × 4 | 8 | 1 | 2 | Upper deck, hold |
| `cog` | 15 × 5.4 | 10 | 1 | None | Upper deck, hold |
| `brig` | 20 × 5.8 | 14 | 2 | 4 | Upper deck, berth deck, hold |
| `galleon` | 28 × 7.8 | 19 | 3 | 6 on each of two decks | Upper deck, gun deck, hold |

By default, `length` determines beam and gun count. The minimum `beam` is 2.6 cells.

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`shipOf({ style, x, y, turn, length, beam, guns, sails, cargo, crew, condition, seed }?)`](../src/core/ship.mjs#L61) | Ship centered at `x, y` with the bow facing east at `turn` 0. Choose a `style` from `SHIPS` (`sloop`, `cog`, `brig` or `galleon`). Set `sails` to `furled`, `set` or `none`. `guns` sets the count per side on each gun deck, limited by space. `cargo`, `crew` and `condition` range from 0 to 1. Returns `{ outline, hulls, decks, links, things, … }`. Each deck includes `name`, `outline`, `floor`, `rooms` and `things`. |
| Core | [`moved(layout, x, y, turn?)`](../src/core/compose.mjs#L60) | Rotates a layout, object or point list around `0, 0`, then translates it without changing its appearance. Omits location-specific data such as a pass's `land` and a house's `rects`, `cols`, `rows` and `up`. |
| Core | [`wakeOf(ship, { speed, way }?)`](../src/core/sea.mjs#L39) | Foam along a moving ship and its wake. Pass the ship's previous course as `way` for a curved wake. |
| Core | [`reefOf(area, { style, density, paths, keep, clear, seed }?)`](../src/core/sea.mjs#L19) | Choose `rocks`, `coral` or `mixed` from `REEFS`. `paths` reserves open channels. |
| Core | [`flotsamOf(area, { density, cargo, paths, keep, clear, seed }?)`](../src/core/sea.mjs#L31) | Floating wreckage. `density` takes a number or a function of `x` and `y`. `cargo` sets the relative weights of debris types besides planks. |

### On deck

![Cannon, helm, capstan, anchor, rope, lantern, boats, masts, spars, sails, rigging, hatches, ladders, planks, a hull and a hole, each in Paint and then in Ink](gallery/kit-deck.jpg)

Ink uses dashed lines for overhead objects so the deck remains visible.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint / Ink | [`hull(outline, floor, r, { turn, level, wood, deck }?)`](../src/paint/ships.mjs#L24) · [`hull(outline, floor, { turn, level }?)`](../src/ink/ships.mjs#L19) | Hull from above. Planks follow `turn`. Negative `level` values indicate interior decks. |
| Paint / Ink | [`raisedDeck(area, r, { turn, rails, wood, deck }?)`](../src/paint/ships.mjs#L34) · [`raisedDeck(area, { turn, rails }?)`](../src/ink/ships.mjs#L24) | Quarterdeck or forecastle. `rails` are lines along its edge. |
| Paint / Ink | [`hole(area, r, { turn }?)`](../src/paint/ships.mjs#L41) · [`hole(area, { turn, seed }?)`](../src/ink/ships.mjs#L33) | Hole in the deck from broken planks. |
| Paint / Ink | [`mast(x, y, radius, r, { state }?)`](../src/paint/ships.mjs#L82) · [`mast(x, y, r?, { state, seed }?)`](../src/ink/ships.mjs#L66) | `standing`, `broken`, or `below` where it passes through a lower deck. |
| Paint / Ink | [`spar(points, width, r, { broken }?)`](../src/paint/ships.mjs#L95) · [`spar(points, width?, { broken, seed }?)`](../src/ink/ships.mjs#L72) | Bowsprit, boom or fallen mast, from its thick end. |
| Paint / Ink | [`yard(points, r, { width, sail, belly, torn, canvas }?)`](../src/paint/ships.mjs#L106) · [`yard(points, { width, sail, belly, down }?)`](../src/ink/ships.mjs#L80) | Set `sail` to `furled`, `set` or `none`. A set sail curves `belly` cells to the right of the yard line (left for negative values). Use `down: true` for a yard on deck. |
| Paint / Ink | [`rigging(lines, ladders)`](../src/paint/ships.mjs#L126) · [`rigging(lines, ladders)`](../src/ink/ships.mjs#L90) | Stays and rope ladders. Specify each ladder as `[near, far, top]`. |
| Paint / Ink | [`hatch(x, y, turn?, { state, w, d }?)`](../src/paint/ships.mjs#L51) · [`hatch(x, y, turn?, { state, w, d }?)`](../src/ink/ships.mjs#L41) | Hatch set to `open` with a ladder down, `grate` or `closed` (default). |
| Paint / Ink | [`ladder(x, y, turn?, { w, d }?)`](../src/paint/ships.mjs#L65) · [`ladder(x, y, turn?, { w, d }?)`](../src/ink/ships.mjs#L53) | Ladder to the deck above. |
| Paint / Ink | [`steps(x, y, turn?, { w, d, n }?)`](../src/paint/ships.mjs#L72) · [`steps(x, y, turn?, { w, d, n }?)`](../src/ink/ships.mjs#L58) | Flight of `n` steps down the page. |
| Paint / Ink | [`gangplank([ax, ay], [bx, by], r, { width }?)`](../src/paint/ships.mjs#L176) · [`gangplank([ax, ay], [bx, by], { width }?)`](../src/ink/ships.mjs#L120) | Plank walkway between two points. |
| Paint / Ink | [`grapnel([ax, ay], [bx, by])`](../src/paint/ships.mjs#L184) · [`grapnel([ax, ay], [bx, by])`](../src/ink/ships.mjs#L125) | Rope with an attached grappling hook. |
| Paint / Ink | [`cannon(x, y, turn?, { size, metal, wood }?)`](../src/paint/ships.mjs#L139) · [`cannon(x, y, turn?, { size }?)`](../src/ink/ships.mjs#L95) | Gun on a carriage facing down the page. At `size: 1` it measures two cells. |
| Paint / Ink | [`helm(x, y, turn?)`](../src/paint/ships.mjs#L145) · [`helm(x, y, turn?)`](../src/ink/ships.mjs#L100) | Ship's wheel. |
| Paint / Ink | [`capstan(x, y, radius?)`](../src/paint/ships.mjs#L150) · [`capstan(x, y, r?)`](../src/ink/ships.mjs#L105) | Drum with six bars. |
| Paint / Ink | [`anchor(x, y, turn?, size?)`](../src/paint/ships.mjs#L155) · [`anchor(x, y, turn?, size?)`](../src/ink/ships.mjs#L107) | Anchor with the ring at the top. |
| Paint / Ink | [`coil(x, y, radius, r)`](../src/paint/ships.mjs#L160) · [`coil(x, y, r?, { seed }?)`](../src/ink/ships.mjs#L112) | Coil of rope. |
| Paint / Ink | [`lantern(x, y, { size, lit }?)`](../src/paint/ships.mjs#L189) · [`lantern(x, y, { size, lit }?)`](../src/ink/ships.mjs#L130) | Lantern lit by default. Set `lit: false` to extinguish it. |
| Paint / Ink | [`skiff(x, y, turn?, { length, beam, oars, color }?)`](../src/paint/ships.mjs#L165) · [`skiff(x, y, turn?, { length, beam, oars }?)`](../src/ink/ships.mjs#L114) | Rowboat with the bow facing down the page. |

### Below deck

![Bulkhead, bars, windows, bunks, hammock, stove, two tables and the foot of a mast in both styles, with a cabin door in ink](gallery/kit-below.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint / Ink | [`bulkhead(points, { width, wood }?)`](../src/paint/ships.mjs#L196) · [`bulkhead(points, { width }?)`](../src/ink/ships.mjs#L134) | Wall of planks along a line. |
| Ink | [`cabinDoor(x, y, turn?, { w }?)`](../src/ink/ships.mjs#L136) | Door in a bulkhead. |
| Paint / Ink | [`bars(points, { gap }?)`](../src/paint/ships.mjs#L201) · [`bars(points, { gap }?)`](../src/ink/ships.mjs#L138) | Iron bars along a line for a prison cell. |
| Paint / Ink | [`panes(points, { width, glass }?)`](../src/paint/ships.mjs#L206) · [`panes(points, { width }?)`](../src/ink/ships.mjs#L140) | Row of windows, such as stern windows. |
| Paint / Ink | [`bunk(x, y, turn, r, { w, d, bare, color }?)`](../src/paint/ships.mjs#L211) · [`bunk(x, y, turn?, { w, d, bare }?)`](../src/ink/ships.mjs#L142) | Bed with the pillow at the top. Use `bare: true` for boards and straw. |
| Paint / Ink | [`hammock(x, y, turn, r, { w, d, color }?)`](../src/paint/ships.mjs#L217) · [`hammock(x, y, turn?, { w, d }?)`](../src/ink/ships.mjs#L148) | Hanging hammock with the pillow at the top. |
| Paint / Ink | [`stove(x, y, turn, r, { w, d, lit }?)`](../src/paint/ships.mjs#L222) · [`stove(x, y, turn?, { w, d, lit }?)`](../src/ink/ships.mjs#L153) | Brick stove with the door facing down the page. |
| Paint / Ink | [`laidTable(x, y, turn, r, { w, d, laid }?)`](../src/paint/ships.mjs#L230) · [`laidTable(x, y, turn?, { w, d, laid }?)`](../src/ink/ships.mjs#L159) | Table, `bare` (default) or laid with `charts` or `supper`. |

### Reefs and waves

![Waves of three heights, a whirlpool, a reef, a shoal, rocks, coral, a wake and flotsam in both styles](gallery/kit-sea.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint / Ink | [`waves(area, r, { heading, height, density }?)`](../src/paint/sea.mjs#L20) · [`waves(area, { heading, height, density, seed }?)`](../src/ink/sea.mjs#L18) | Waves travel toward `heading` and break as `height` approaches 1. |
| Paint / Ink | [`whirlpool(x, y, radius, r, { depth, spin }?)`](../src/paint/sea.mjs#L77) · [`whirlpool(x, y, r?, { depth, spin, seed }?)`](../src/ink/sea.mjs#L48) | `depth` ranges from 0 to 1. Set `spin: -1` for counterclockwise rotation. |
| Paint / Ink | [`shoal(area, r, { color, depth }?)`](../src/paint/sea.mjs#L38) · [`shoal(area, { seed }?)`](../src/ink/sea.mjs#L31) | Seabed visible through shallow water. |
| Paint / Ink | [`seaRock(x, y, radius, r, { awash, light }?)`](../src/paint/sea.mjs#L51) · [`seaRock(x, y, r?, { awash, seed }?)`](../src/ink/sea.mjs#L38) | Rock surrounded by foam. Set `awash: true` to submerge it just below the surface. |
| Paint / Ink | [`coral(x, y, radius, r, { form, tint, turn, awash }?)`](../src/paint/sea.mjs#L60) · [`coral(x, y, r?, { form, turn, seed }?)`](../src/ink/sea.mjs#L40) | Choose `brain`, `fan` or `fingers` from `CORALS`. `tint` (0 to 1) sets the color. |
| Paint / Ink | [`wake(points, width, r, { speed, outline, bow }?)`](../src/paint/sea.mjs#L91) · [`wake(points, width?, { speed, outline }?)`](../src/ink/sea.mjs#L57) | Wake along a line ending at the stern. Pass the ship's `outline` to add foam along its sides. |
| Paint / Ink | [`flotsam(x, y, turn, r, { what, size }?)`](../src/paint/sea.mjs#L104) · [`flotsam(x, y, turn?, { what, size, seed }?)`](../src/ink/sea.mjs#L66) | Floating `plank`, `barrel`, `crate`, `spar` or `cloth`. |

## Walls and doors

![Stonework, ramparts, towers, stairs and single, double, secret, iron, barred and sealed doors](gallery/walls.jpg)

**Paint** draws doors on the background. To block sight, add a separate
wall segment across each opening on the mat.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`masonry(x, y, w, h, r, options?)`](../src/paint/terrain.mjs#L160) | Dressed stone wall or chimney. Options include `course`, `vertical`, `hue`, `sat` and `light`. |
| Paint | [`rampart(x, y, w, h, r, { merlons, lip, shadow, light }?)`](../src/paint/terrain.mjs#L169) | Castle wall with a walkway. Combine `n`, `s`, `e`, `w` in `merlons` to choose crenellated sides. |
| Paint | [`tower(x, y, w, h, r, { flag, flagTurn, flagAt, hatch }?)`](../src/paint/terrain.mjs#L207) | Battlements on all sides. Set the flag's color, angle and fractional height. Use `false` to omit the flag or hatch. |
| Paint | [`pennant(x, y, color?, turn?, length?)`](../src/paint/terrain.mjs#L196) | Forked flag streaming from a pole. |
| Paint | [`cobbles(x, y, w, h, r, { size, hue, light }?)`](../src/paint/terrain.mjs#L219) | Cobblestone paving with staggered rows. |
| Paint | [`stairs(x, y, w, h, up?, { hue, sat }?)`](../src/paint/props.mjs#L149) | Steps get lighter going **up**. Use `n`, `s`, `e` or `w`. |
| Paint | [`door(x, y, vertical, length?)`](../src/paint/props.mjs#L114) | Wooden door from a wall endpoint. Vertical doors extend down, horizontal doors right. Doors longer than one cell have two leaves. |
| Paint | [`secretDoor(x, y)`](../src/paint/props.mjs#L129) | One-cell stone slab along a horizontal wall. |
| Paint | [`ironDoor(x, y, along, open, length?)`](../src/paint/props.mjs#L135) | Single leaf hinged at `x, y`. Specify the closed heading and opening angle in degrees. For double doors, place a hinge at each end of the opening. |

**Ink** links connect distinct adjacent regions on the `floorPlan` draft.
Set `o` to `'v'` for a vertical grid line or `'h'` for a horizontal one.
Use integer endpoints, a positive integer `len` (default 1) and one link
per edge. `sheet` draws the links and `wallPieces` returns the sight barriers.

| Style | Function | Use and variations |
| --- | --- | --- |
| Ink | [`door(o, x, y, len?, more?)`](../src/ink/plan.mjs#L91) | Ordinary door with two leaves for lengths over one cell. |
| Ink | [`arch(o, x, y, len?, more?)`](../src/ink/plan.mjs#L92) | Opening that allows sight and movement through a partition. |
| Ink | [`gate(o, x, y, len?, more?)`](../src/ink/plan.mjs#L93) | Parallel rails and bars. |
| Ink | [`secret(o, x, y, len?, more?)`](../src/ink/plan.mjs#L94) | Visually continuous wall with its own removable door segment. |
| Ink | [`vault(o, x, y, len?, more?)`](../src/ink/plan.mjs#L96) | Heavy black slab with pale seals. |
| Ink | [`link(kind, o, x, y, len?, more?)`](../src/ink/plan.mjs#L90) | General form of the five methods above. `kind` is the method name. |

## Rooms, passages and crossings

![Six region shapes, stairs and chute, wall geometry, grate, dais and chain](gallery/plans.jpg)

- In Paint, combine rectangles with the [color floor plan](#ground-floors-and-paper).
- In Ink, call region and link methods on the draft returned by `floorPlan`.
  Leave a one-cell margin. Caves may overlap other caves. Give each region a
  unique `id`. `num` sets the printed room number and `zone` groups related rooms.
  See the [hall example](../examples/hall.mjs).

| Style | Function | Use and variations |
| --- | --- | --- |
| Ink | [`floorPlan(cols, rows)`](../src/ink/plan.mjs#L38) | Make a draft with region methods, links and `finish()`. |
| Ink | [`room(id, num, name, zone, rects, more?)`](../src/ink/plan.mjs#L65) | Join rectangles to form a room, including L-shaped or stepped layouts. |
| Ink | [`round(id, num, name, zone, cx, cy, r, more?)`](../src/ink/plan.mjs#L68) | Circular chamber around a grid corner. |
| Ink | [`corridor(id, rects, more?)`](../src/ink/plan.mjs#L70) | Unnumbered passage built from one or more rectangles. |
| Ink | [`cave(id, num, name, zone, shapes, more?)`](../src/ink/plan.mjs#L72) | Combine rectangles and `{ e: [cx, cy, rx, ry] }` ellipses into a cave with a smoothed, irregular outline. |
| Ink | [`chasm(id, name, zone, spans, more?)`](../src/ink/plan.mjs#L80) | Define the pit with inclusive column ranges per row, such as `{ 2: [5, 8], 3: [5, 8] }`. Sight crosses the gap. |
| Ink | [`bridge(id, num, name, zone, rect, more?)`](../src/ink/plan.mjs#L76) | East–west plank bridge with rope rails. Define it **before** the chasm. Link each end to a room. |
| Ink | [`finish()`](../src/ink/plan.mjs#L99) | Call once to finalize the plan. Returns regions, links, walls and queries including `isFloor(x, y)` and `unreachable([x, y])`. |
| Ink | [`outlines(plan)`](../src/ink/shapes.mjs#L66) | Compute the floor and chasm contours shared by the SVG and wall geometry. |
| Ink | [`wallPieces(plan, shapes)`](../src/ink/walls.mjs#L201) | Return segments with `id`, `kind`, `start` and `end`, including jambs, partitions and individually removable doors. The sample overlays walls in red and a door in green. |
| Ink | [`grate(x, y, w, h)`](../src/ink/props.mjs#L143) | Gridded metal cover. |
| Ink | [`dais(x, y, w, h, steps?)`](../src/ink/props.mjs#L149) | Raised platform with nested steps. |
| Ink | [`chain(a, b)`](../src/ink/props.mjs#L154) | Draw a chain between two points. |

The `more` options for [stairs and chutes](../src/ink/sheet.mjs) both take lists.
Use uppercase `N`, `S`, `E` or `W` for the direction of descent. For example,
`stairs: [[4, 3, 6, 4, 'E']]` narrows downhill to the east.
`chute: [[5, 2, 4, 6]]` draws a southward slope with chevrons.

## Furniture

![Tables, seating, shelving, rug, bed, posts and pillars in both styles](gallery/furniture.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`table(x, y, w, h, { wood }?)`](../src/paint/props.mjs#L67) | Planked table. `wood` sets the top color. |
| Paint | [`roundTable(x, y, radius?, on?)`](../src/paint/props.mjs#L79) | Round table. Insert SVG in `on` with coordinates relative to the center. |
| Paint | [`bench(x, y, w, h)`](../src/paint/props.mjs#L103) | Wooden bench sized to a rectangle. |
| Paint | [`stool(x, y)`](../src/paint/props.mjs#L89) | Round wooden seat. |
| Paint | [`chair(x, y, turn?)`](../src/paint/props.mjs#L94) | Chair facing south at zero degrees. |
| Paint | [`bookshelf(x, y, w, h, r)`](../src/paint/props.mjs#L162) | Case of colored books seen from above. |
| Paint | [`shelf(x, y, w, h, r)`](../src/paint/props.mjs#L177) | Shelf holding jars, pots and bundles. |
| Paint | [`rug(x, y, w, h, color?, { trim, fringe }?)`](../src/paint/props.mjs#L426) | Woven rug with border, medallions and optional fringe. |
| Ink | [`table(x, y, w, h, options?)`](../src/ink/props.mjs#L10) | Long seam along the tabletop. Accepts pen style and rotation. |
| Ink | [`bench(x, y, w, h, options?)`](../src/ink/props.mjs#L12) | Simple seat using pen rectangle options. |
| Ink | [`desk(x, y, w?, h?)`](../src/ink/props.mjs#L13) | Writing desk with paper and an inkpot. |
| Ink | [`bed(x, y, w, h, options?)`](../src/ink/props.mjs#L38) | The longer side determines whether the pillow and blanket face left or up. Options control the frame style. |
| Ink | [`shelf(x, y, w, h)`](../src/ink/props.mjs#L15) | Ticks along the shelf suggest books, scrolls or jars. |
| Ink | [`pillar(x, y, r?)`](../src/ink/props.mjs#L21) | Solid round column. |
| Ink | [`post(x, y, s?)`](../src/ink/props.mjs#L22) | Solid square support with side length `s`. |
| Paint | [`pillar(x, y)`](../src/paint/props.mjs#L416) | Stone column on a square plinth. |

## Supplies and transport

![Crates, barrels, sacks, chests, hay, handcart, trough, bucket, well, signs, tent and boat](gallery/supplies.jpg)

In Paint, `crate`, `barrel`, `keg` and `chest` take **cell** coordinates and center
on `(x + 0.5, y + 0.5)`. In Ink, `x, y` marks the top left of crates and chests
and the center of barrels.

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
| Paint | [`stands({ cols, rows, cx, cy, rx, ry, r, gates?, box?, keepClear? })`](../src/paint/terrain.mjs#L375) | Oval arena with benches, aisles and spectators. Use rectangles to mark gates, the box seat and areas without spectators. |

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
| Paint | [`sarcophagus(x, y, w, h, { ajar }?)`](../src/paint/props.mjs#L451) | Stone coffin with a cross. Set `ajar` to a signed angle in degrees to shift and rotate the lid. |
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
| Paint | [`gem(x, y, color?, size?)`](../src/paint/props.mjs#L555) | Faceted stone. Before rotation, `size` is half the square's side length in pixels. |
| Ink | [`hoard(x, y, rx, ry, seed?)`](../src/ink/props.mjs#L76) | Mound with an irregular boundary, coins and crests. |
| Ink | [`scales(x, y, s?)`](../src/ink/props.mjs#L166) | Two pans and a balance beam. `s` scales the symbol. |
| Ink | [`papers(x, y, n, seed?)`](../src/ink/props.mjs#L174) | Scatter `n` sheets at different angles. |
| Ink | [`skull(x, y, size, { fill }?)`](../src/ink/sheet.mjs#L216) | Large title ornament. Use `skullMark` for a smaller map icon. |

## Lettering and shapes

![Pin plate, labels, title ribbon, compass, margin notes, text and drawing primitives](gallery/marks.jpg)

[paint/drawing.mjs](../src/paint/drawing.mjs) provides low-level Paint helpers.
Ink pen `options` include `w` (stroke width in pixels), `fill`, `ink`, `opacity`,
`dash` and `cap`. Use `waver`, `step` and `seed` to control stroke variation.
Set `waver: 0` to remove extra variation between vertices.
Pass only trusted SVG strings and escape special XML characters in text.

| Style | Function | Use and variations |
| --- | --- | --- |
| Paint | [`plate(x, y)`](../src/paint/drawing.mjs#L102) | Disc under a lesson pin, centered in its cell. |
| Paint | [`outline(x, y, w, h, { color, dash, opacity }?)`](../src/paint/drawing.mjs#L123) | Dashed chalk rectangle. |
| Paint | [`label(x, y, text, options?)`](../src/paint/drawing.mjs#L109) | Map lettering. Options are `size`, `color`, `opacity`, `rotate`, `anchor` and pixel `spacing`. |
| Paint | [`banner(text, cols)`](../src/paint/drawing.mjs#L113) | Title ribbon in the upper right, positioned using the map width. |
| Ink | [`compass(x, y)`](../src/ink/sheet.mjs#L226) | Eight-point compass rose. Reserve a clearing of radius 3.75. |
| Ink | [`notes(list)`](../src/ink/sheet.mjs#L242) | Italic margin notes. Each object needs `x`, `y` and `words`. Optional `size`, `anchor`, `turn`, `ink`, `opacity`, `font` and `spacing`. |
| Ink | [`text(x, y, words, options?)`](../src/ink/pen.mjs#L151) | Choose `font` from `fell`, `sc`, `title`, `hand` or `uncial`. Supports `size`, `anchor`, `ink`, `turn`, `spacing` in cells, `halo`, `opacity` and `italic`. |
| Paint | [`dot(x, y, radius, attrs?)`](../src/paint/drawing.mjs#L68) | Circle with raw SVG attributes. All dimensions in pixels. |
| Paint | [`at(x, y, turn, body)`](../src/paint/drawing.mjs#L70) | Translate SVG to a cell position and rotate around the local origin. |
| Paint | [`curve(pts, closed?)`](../src/paint/drawing.mjs#L77) | Smooth path data through **pixel** points. Set `closed` for an outline. |
| Ink | [`path(points, options?)`](../src/ink/pen.mjs#L37) | SVG path data through cell points. Configure `closed`, `waver`, `step` and `seed`. |
| Ink | [`line(points, options?)`](../src/ink/pen.mjs#L62) | Connected strokes, optionally dashed. |
| Ink | [`poly(points, options?)`](../src/ink/pen.mjs#L63) | Closed polygon with stroke and optional fill. |
| Ink | [`rect(x, y, w, h, options?)`](../src/ink/pen.mjs#L68) | Rectangle. `turn` rotates around the center. |
| Ink | [`circle(cx, cy, r, options?)`](../src/ink/pen.mjs#L80) | Ring or disc. Add `ry` for an ellipse, `rough` for irregularity or `n` to set the vertex count. |
| Ink | [`arc(cx, cy, r, from, to, options?)`](../src/ink/pen.mjs#L81) | Portion of a circle. Angles are **radians**. |
| Ink | [`blot(x, y, r, options?)`](../src/ink/pen.mjs#L83) | Ink dot. Set `ink`, `opacity`, `squash` and `turn`. |
| Ink | [`group(body, extra?)`](../src/ink/pen.mjs#L87) | Wrap SVG in a group. `extra` supplies raw attributes. |
| Ink | [`quill(points, width?)`](../src/ink/pen.mjs#L94) | SVG path data for a stroke of varying width. Fill the path with ink. Specify `width` in pixels as a number, a list from start to end or a function of position (0 to 1). |
| Ink | [`flick(a, b, width?, bend?)`](../src/ink/pen.mjs#L109) | Path data for a stroke tapering from full width to zero. `bend` sets the curvature as a fraction of the stroke length. |

<a id="maps-of-lands"></a>

## Regional and world maps

![A region of mountains, woods, rivers, roads and towns, with a title scroll, compass and scale](gallery/chart-region.jpg)

Atlas draws pen-and-ink maps in the style of those in J. R. R. Tolkien's books.
Mountains appear in profile with shaded eastern slopes. Small trees form
forests, offshore lines follow the coast and red labels follow map features.
The lands and names here are original.

Atlas functions return **parts**. Pass them to `chart` in any order. It sorts
them into layers, draws symbols from back to front and adds paper and a frame.
The [library guide](../README.md#regional-and-world-maps) links to a complete example.

- Mountains, towns and labels you place manually keep their positions.
- Generated trees, peaks, hills, marshes and waves stay on land or water as
  appropriate. They leave space for roads, rivers, settlements and labels.
- Reuse a mountain range's centerline (its spine) for its label. Rivers, roads
  and borders expose their paths as `course` for bridges and labels. To draw
  a tributary, pass the main river as `into`.
- Use the same spines with `range` for peaks in profile or with `contours`
  and `hachures` for slopes seen from above.
- Random placement depends on location. Adding a forest leaves existing forests unchanged.

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`chart({ cols, rows, parts?, inset?, frame?, round?, aged?, seed? })`](../src/atlas/chart.mjs#L48) | Returns a complete SVG. `frame` accepts a [frame type](#frames-titles-and-compasses), its options or `false` to omit it. Set `inset` in cells as one margin or `[left, top, right, bottom]`. Use `round: true` for a circular map and `aged: false` for clean paper. |
| Atlas | [`clashes(parts, field?)`](../src/atlas/part.mjs#L171) | Reports overlaps, shoreline crossings and features or labels outside the [map area](#frames-titles-and-compasses), with distances in cells. Print the results as you adjust the layout. |

![A round world of three continents inside a rim of runes](gallery/chart-world.jpg)

| Handout | Parish | Campaign |
| --- | --- | --- |
| ![A mountain above a cold shore, a red dragon, a trail to a hidden door and red runes](gallery/chart-handout.jpg) | ![Farms, woods, lanes and a village, tinted by hand](gallery/chart-parish.jpg) | ![Contour lines, two realms marked by colored borders, beacons and lettered squares](gallery/chart-campaign.jpg) |

Choose the closest of the five examples in [charts.mjs](../examples/charts.mjs) as a starting point.

A line is a list of points. For an area, omit the duplicate closing point.
Forests, hills and similar features round corners automatically, so a few
points suffice. Most drawings accept `ink`. Those with random variation also accept `seed`.

### High ground

![Peaks with three kinds of shading, ranges, volcano, hills, contour lines, hachures and a scarp](gallery/atlas-relief.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`mountain(x, y, w?, h?, { shade }?)`](../src/atlas/relief.mjs#L65) | Peak with its base at `x, y`. `shade` is `hatch` (default), `solid` or `bare`. |
| Atlas | [`range(spines, { height, breadth, taper, shade }?)`](../src/atlas/relief.mjs#L113) | Peaks along one or more spines, with smaller peaks on either side. Set `taper: 0` to maintain full height at the ends. |
| Atlas | [`volcano(x, y, w?, h?, { smoke, shade }?)`](../src/atlas/relief.mjs#L79) | Broken cone with smoke drifting east. Set `smoke: false` for an extinct volcano. |
| Atlas | [`hill(x, y, w?, h?)`](../src/atlas/relief.mjs#L142) | One rounded hill. |
| Atlas | [`hills(area, { size, height, gap }?)`](../src/atlas/relief.mjs#L156) | Hills over an area. `height` is a fraction of their width. |
| Atlas | [`contours(spines, { height, breadth, step }?)`](../src/atlas/relief.mjs#L196) | Contour lines at intervals of `step` over `height`, thicker on the shaded side. Accepts spines or a height field from [`terrain`](#heights-and-slopes). |
| Atlas | [`hachures(spines, { breadth, steps, gap }?)`](../src/atlas/relief.mjs#L214) | Short downhill strokes that show slope. Accepts spines or a height field. |
| Atlas | [`spurs(x, y, r?, { count }?)`](../src/atlas/relief.mjs#L179) | Return the spines of a lone mountain for `range`, `contours` or `hachures`. |
| Atlas | [`scarp(line, { side, drop }?)`](../src/atlas/relief.mjs#L164) | Edge of a cliff or gorge. The ground falls to the right of the line, or to the left with `side: -1`. |

For `contours` and `hachures`, each spine point can include a third coordinate
for height as a fraction of the total.

### Seas, lakes and rivers

![Coasts with ripples and tinted shallows, waves, a lake, a river and a tributary](gallery/atlas-waters.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`coast(points, { rough }?)`](../src/atlas/waters.mjs#L13) | Irregular shoreline through the supplied points. Three or four define an islet. `rough` ranges from 0 to about 1. Extend the outline past the frame where land continues off the map. |
| Atlas | [`sea(lands, { lines, gap, width, tint }?)`](../src/atlas/waters.mjs#L55) | Ripples along the coasts of one or more land areas. `tint` colors the shallows. Without `sea`, the entire chart is land. |
| Atlas | [`waves(area, { size, gap }?)`](../src/atlas/waters.mjs#L118) | Waves scattered over open water. |
| Atlas | [`lake(area, { lines, gap, width }?)`](../src/atlas/waters.mjs#L73) | Water inside an area, with ripples along its shore. |
| Atlas | [`river(points, { width, wander, into }?)`](../src/atlas/waters.mjs#L90) | Draw from source to mouth. Set `width` in pixels as a number or `[source, mouth]`. Extend the last point past the shore to open the mouth. Pass the main river as `into` to join it with a narrower tributary. |

### Woods, fields and wastes

![Seven kinds of tree, plain, mixed and tinted forests, fields, grass, marsh, dunes and stony waste](gallery/atlas-growth.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`tree(x, y, size?, { kind }?)`](../src/atlas/growth.mjs#L90) | One tree. `kind` is `oak` (default), `beech`, `fir`, `poplar`, `willow`, `palm` or `dead`. |
| Atlas | [`forest(area, { kind, size, gap, tint }?)`](../src/atlas/growth.mjs#L98) | Trees over an area. Pass a list of kinds for a mixed forest. `tint` adds a color wash. |
| Atlas | [`tuft(x, y, size?)`](../src/atlas/growth.mjs#L111) | One tuft of grass or sedge. |
| Atlas | [`grass(area, { size, gap }?)`](../src/atlas/growth.mjs#L117) | Tufts scattered over open country. |
| Atlas | [`marsh(area, { size, gap }?)`](../src/atlas/growth.mjs#L119) | Sedge and standing water. |
| Atlas | [`dunes(area, { size, gap }?)`](../src/atlas/growth.mjs#L125) | Low heaps of sand. |
| Atlas | [`waste(area, { gap }?)`](../src/atlas/growth.mjs#L133) | Dust and loose stones. |
| Atlas | [`fields(area, { size }?)`](../src/atlas/growth.mjs#L157) | Hedged fields plowed in different directions. `size` approximates the area of each field in square cells. |

### Roads, borders and color

![Three kinds of road, a bridge and a ford, four kinds of border, a long wall and washes of color](gallery/atlas-ways.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`road(points, { kind, wander }?)`](../src/atlas/ways.mjs#L17) | Dashed `track` (default), double `road` or dotted `path`. |
| Atlas | [`bridge(x, y, turn?, { length, breadth }?)`](../src/atlas/ways.mjs#L50) | Bridge aligned with the road. Pass `...crossing(road.course, river.course)` for the position and heading `turn`. |
| Atlas | [`ford(x, y, turn?, { length }?)`](../src/atlas/ways.mjs#L62) | Stepping stones with the same placement as a bridge. |
| Atlas | [`border(points, { kind, rough }?)`](../src/atlas/ways.mjs#L31) | Choose `chain` (default), `dots`, `dashes` or `double`. End borders at the shore manually to prevent them from extending over water. |
| Atlas | [`rampart(points, { every }?)`](../src/atlas/ways.mjs#L38) | Long wall. `every` sets tower spacing in cells. |
| Atlas | [`wash(area, color?, { band, strength }?)`](../src/atlas/ways.mjs#L73) | Transparent color over land and ink up to the shore. Choose `woad`, `verdigris`, `ochre`, `madder`, `umber`, `plum` or any SVG color. `band` limits the wash to a strip of that width in cells inside the edge. |

### Towns and landmarks

![Dwellings, strongholds, ruins, stones, barrow, cave, camp, beacon, mill, named places and a custom cairn](gallery/atlas-places.jpg)

`x, y` anchors the base of each symbol. `size` approximates its height in cells.

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`place(symbol, x, y, name, { size, side, gap, kind, letters, with }?)`](../src/atlas/places.mjs#L127) | Add a label to any symbol below, as in `place(keep, 17, 9, 'Harrowgate', { side: 's' })`. Set `side` to `e` (default), `w`, `n`, `s` or a corner such as `ne`. `size` scales the symbol and `letters` scales its name. Pass symbol options in `with`. Other options style the [label](#names-and-runes). |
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
| Atlas | [`sketch(x, y, size, { fill }?)`](../src/atlas/part.mjs#L95) | Drawing tools for a [custom symbol](#a-symbol-of-your-own). |

#### A symbol of your own

`sketch` returns pens that use the symbol's size as one unit. Measure `[across, up]`
from the base, so `[0, 1]` marks the top. Pass the strokes to `stand` to use the
symbol anywhere a built-in symbol works, including in `place`.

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
| `face(points)` | Opaque flat surface. Use `body(points)` for a smooth edge. |
| `dark(points)` | Solid ink fill, for example in a doorway. |
| `line(points, w?)` | Straight segments with `w` times the normal stroke width. |
| `curve(points, width?)` | Curve through the points. `width` takes a pixel value or a list of widths along the curve. |
| `shade(a, b, c, d, n)` | `n` strokes from the line `a` to `b` toward the line `c` to `d`. |
| `at(point)` | Converts the point to cells for use in other drawings. Produces no stroke. |

### Names and runes

![Lettering for realms, regions, woods, seas, cities, towns, notes, titles, ranges and rivers, and two lines of runes](gallery/atlas-lettering.jpg)

Atlas masks the ink behind labels and keeps generated trees clear of them.
The map remains visible between widely spaced letters.

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`label(words, where, { kind, size, spacing, turn, at, spread, lift }?)`](../src/atlas/lettering.mjs#L134) | Label a point or line. Choose a `kind` from `realm`, `region`, `range`, `wood`, `sea`, `water`, `city`, `town` (default), `note` or `title`. You can override any [`HANDS`](../src/atlas/lettering.mjs) setting. For a point, `turn` rotates the text and `\n` starts a new line. Along a path, `at` positions the label's center (0 to 1) and `spread` sets the fraction of the path the letters span. Long labels extend past the endpoints. |
| Atlas | [`runes(words, where, { size, spacing, weight, turn, spread }?)`](../src/atlas/lettering.mjs#L196) | Old English runes, placed like a label. Spell out numbers. |

Default `size` values are in cells.

| Label kind | `title` | `realm` | `sea` | `region` | `range`, `wood` | `city` | `water` | `town` | `note` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Size | 1.4 | 0.95 | 0.9 | 0.62 | 0.56 | 0.52 | 0.42 | 0.4 | 0.34 |

`lift` offsets a label from its path in multiples of the letter size.
At `-0.3` the path crosses the middle of the letters. At 0 or above,
the text clears the path even at bends, as for `water` labels. At about `-1`
the text sits below the path. Pass a pair for horizontal and vertical paths,
respectively. The `range` default, `[-1.1, -2.7]`, places the label below
or beside the peaks.

### Frames, titles and compasses

![Four frames, three panels, a title, four compasses, a scale, squares, an arrow and a pointing hand](gallery/atlas-margins.jpg)

For `squares` and `scaled` frames, set `every` to a positive, finite spacing in
cells. Fractions such as `0.5` work. Grids default to 2 cells and scaled frames to 1.

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`frame(field, { kind, round, every, words }?)`](../src/atlas/marginalia.mjs#L25) | Choose `ruled` (default), `plain`, `scaled` with a checkered band or `runes` with `words` around the frame. Set the `frame` option on `chart` to draw it. |
| Atlas | [`fieldOf(cols, rows, inset?, round?)`](../src/atlas/marginalia.mjs#L11) | Return the space inside a chart's frame as `[left, top, right, bottom]` for `squares` and `clashes`. |
| Atlas | [`panel(x, y, w, h, { kind }?)`](../src/atlas/marginalia.mjs#L63) | Blank panel centered on `x, y`. Choose `notched` (default), `ruled` or `scroll`. |
| Atlas | [`cartouche(x, y, rows, { kind, pad }?)`](../src/atlas/marginalia.mjs#L87) | Title panel sized to fit its text. Each row is a string or `[words, settings]`. The first row is the title. |
| Atlas | [`rose(x, y, r?, { points, north, letters, runic, ring }?)`](../src/atlas/marginalia.mjs#L102) | Compass with 4, 8 (default) or 16 points. `north` sets rotation in degrees. Use `runic: true` for rune labels. |
| Atlas | [`scaleBar(x, y, { every, count, step, words, size }?)`](../src/atlas/marginalia.mjs#L124) | Draws `count` segments to the right of `x, y`. Each spans `every` cells and represents `step` units. `words` names the unit. |
| Atlas | [`squares(field, { every, named, opacity }?)`](../src/atlas/marginalia.mjs#L137) | Lettered and numbered grid for measuring distance. |
| Atlas | [`pointer(x, y, turn?, { length, words, size }?)`](../src/atlas/marginalia.mjs#L151) | Fletched arrow pointing off the map. Place the tip at `x, y` and set `turn` clockwise from east. |
| Atlas | [`hand(x, y, turn?, { size }?)`](../src/atlas/marginalia.mjs#L165) | Pointing hand with its fingertip at `x, y`. |
| Atlas | [`atop(part)`](../src/atlas/part.mjs#L84) | Draw over all layers, including the frame, to decorate the margins. |

### Ships and beasts

![Ship, sea serpent, whale, two dragons, birds, spider and two webs](gallery/atlas-beasts.jpg)

`flip: true` reverses the direction of a ship, serpent, whale or dragon. `fill` sets its body color.

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`ship(x, y, size?, { flip, fill }?)`](../src/atlas/beasts.mjs#L24) | Eastbound sailing ship. |
| Atlas | [`serpent(x, y, size?, { coils, flip, fill }?)`](../src/atlas/beasts.mjs#L35) | Sea serpent in any number of coils. |
| Atlas | [`whale(x, y, size?, { flip, fill }?)`](../src/atlas/beasts.mjs#L60) | Spouting whale. |
| Atlas | [`dragon(x, y, size?, { flip, fire, fill }?)`](../src/atlas/beasts.mjs#L71) | Dragon in flight, facing west. Set `fire: false` to put out the flames. |
| Atlas | [`spider(x, y, size?, { turn }?)`](../src/atlas/beasts.mjs#L108) | Spider seen from above. |
| Atlas | [`web(x, y, r?, { from, to, threads }?)`](../src/atlas/beasts.mjs#L123) | Complete web, or a corner between two angles in degrees. |
| Atlas | [`birds(x, y, size?, { count }?)`](../src/atlas/beasts.mjs#L137) | Distant flock. |

### Atlas parts and geometry

Use these helpers to add custom drawings to Atlas and Town maps.
From bottom to top, the layers are `shoals`, `sea`, `land`, `shore`, `banks`,
`water`, `ground`, `ways`, `shade`, `marks`, `wash`, `panels`, `names` and `over`.
[part.mjs](../src/atlas/part.mjs) describes each layer and how parts reserve space.
It exports `LAND`, `SEA`, `RED` and `TINTS`. Atlas also exports the
[shared geometry functions](#shared-geometry).

| Style | Function | Use and variations |
| --- | --- | --- |
| Atlas | [`stand(x, y, w, h, svg)`](../src/atlas/part.mjs#L79) | Anchor a symbol at `x, y` and sort it by depth with other symbols. |
| Atlas | [`strewn(parts, loose?)`](../src/atlas/part.mjs#L109) | Allow automatic placement rules to filter symbols by `land` (default) or `sea` and reserved space. |
| Atlas | [`part(layers)`](../src/atlas/part.mjs#L54) | Create a part from SVG grouped by layer. |
| Atlas | [`together(...parts)`](../src/atlas/part.mjs#L65) | Combine parts, flattening nested lists and skipping falsy values. |
| Atlas | [`named(part, name)`](../src/atlas/part.mjs#L82) | Group a drawing and its label under one name so `clashes` treats them as a single feature. |
| Atlas | [`settled(part)`](../src/atlas/part.mjs#L145) | Symbols remaining after placement and clearance checks. |
| Atlas | [`standing(marks?)`](../src/atlas/part.mjs#L112) | SVG of symbols sorted from back to front. |
| Atlas | [`shadow(shade?, marks?)`](../src/atlas/part.mjs#L58) | Combined shadows beneath all symbols. |
| Atlas | [`trace(points, closed?)`](../src/atlas/geometry.mjs#L10) | SVG path data connecting points on the warped sheet with straight segments. |

## Towns

![A market town inside a wall and a moat, with a guildhall on the market square and a domed minster on a green](gallery/town-market.jpg)

Town draws overhead maps in the style of historical survey plans. Light from
the northwest determines the shading on each roof slope. One 50-pixel cell
represents **30 feet**, equivalent to six Paint cells. A 0.85-cell frontage
is about 25 feet wide.

Town and Atlas both return [parts](#atlas-parts-and-geometry). Pass them to
`townMap` in any order. Use Atlas for labels, scales, compasses and titles.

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

- Pass existing buildings in `keep` to build around them. Use `clear` to
  reserve open areas such as rivers and yards.
- Use `change` to replace a building, change its roof or leave a lot empty
  without affecting neighboring lots.
- Random choices depend on location. Clearing a corner of one block leaves
  other blocks unchanged.
- Use the district's `streets`, `blocks`, `lots` and `buildings` to place signs,
  count households or plan a route between doors.

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`townMap({ cols, rows, parts?, ground?, inset?, frame?, aged?, lighting?, seed? })`](../src/town/map.mjs#L47) | Returns a complete SVG. Choose `meadow` (default), `heath`, `earth`, `snow` or `parchment` for `ground`. See [`chart`](#regional-and-world-maps) for shared options. |

| Village | Port |
| --- | --- |
| ![Thatched cottages along a road, a green with a well, a church in its graveyard, farms and mills by a stream](gallery/town-village.jpg) | ![Warehouses, taverns and narrow lanes behind a stone quay, with ships at the piers](gallery/town-port.jpg) |

Start with the closest of the three examples above in [towns.mjs](../examples/towns.mjs).

### Districts and blocks

![A block built three ways, and three districts with medieval, ruled and radial streets](gallery/town-blocks.jpg)

`district` divides an area into blocks along streets, then splits each block
into street-facing lots. Buildings stay inside their block, avoid alleys
and other buildings, and have a clear route from the door to the street.

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`district(boundary, options?)`](../src/town/blocks.mjs#L255) | Generates streets, lots and buildings within a boundary. See options below. |
| Town | [`block(outline, { fronts, ...options }?)`](../src/town/blocks.mjs#L227) | Single block. `fronts` takes one entry per side (`true`, `false` or `{ width, kind }`). All sides face streets by default. |
| Town | [`streetsOf(area, { pattern, size, squares, spare, seed }?)`](../src/town/layout.mjs#L62) | Returns streets as a list of `{ line, width, kind }` entries. Edit the list and pass it as `streets`. Streets avoid areas in `spare`. |

| Option | Default | What it sets |
| --- | --- | --- |
| `streets` | `'medieval'` | Choose `medieval`, `grid`, `radial` or a list of lines, [`street`](#streets-and-squares) objects or `{ line, width, kind }` entries. A `quay` favors warehouses. |
| `lanes` | `'medieval'` | Subdivide land between custom streets with `medieval` or `grid` lanes. Use `false` to leave it intact. |
| `size` | `18` | Approximate area of a block in square cells. Must be positive and finite. |
| `squares` | `[]` | Open areas with streets leading to them and buildings facing them. |
| `edges` | `true` | Perimeter streets. Set `false` for gardens or pass a list to configure each side. |
| `density` | `0.75` | Building density from 0 to 1. |
| `wealth` | `'modest'` | `poor`, `modest` or `rich`. Controls lot sizes, roofs and gardens. |
| `roofs` | by `wealth` | One [roof covering](#roofs) or a list of choices. |
| `trade` | `'homes'` | `homes`, `market`, `port`, `farms` or relative building weights such as `{ house: 3, shop: 1 }`. |
| `keep` | `[]` | Existing buildings to preserve, including those from other districts. |
| `clear` | `[]` | Reserve an area, `{ x, y, w, h }`, `{ x, y, r }`, `{ line, width }`, canal or road. |
| `change` | `[]` | Select a lot with `{ at: [x, y] }` and specify `kind`, `roof`, `cover`, `name` or `empty: true`. Throws if no lot contains that point. |
| `alleys` | `true` | Include an alley to the center of each block. |
| `paved` | `'cobbles'` | `cobbles`, `flags` or `earth`. |
| `seed` | `1` | Any number. |

`block` accepts the options from `density` through `seed`. Both functions
return `lots`, `alleys`, `buildings` and an `at(x, y)` method that returns the
building at a point or `null`. Districts also include `streets`, `squares` and `blocks`.

### Villages and castles

![A walled castle with a moat above a village along two lanes, with a river below](gallery/town-castle.jpg)

Import `street`, `village` and `castle` from `@battlecorp/battlemat-atlas/town`.
Both `village` and `castle` place buildings along routes through an area and
return building data with the drawing.

```js
const road = street([[-1, 14], [12, 13.4], [21.6, 8.7]], { kind: 'earth', width: 0.6 })
const hold = castle([[21, 4], [31, 4], [31, 13], [21, 13]], { ways: [road], style: 'round', seed: 6 })
const below = village([[1, 1], [19, 1], [19, 17], [1, 17]], { lanes: [road], density: 0.8, seed: 9 })
```

![Two villages and two castles](gallery/town-compounds.jpg)

| Function | Use and variations |
| --- | --- |
| [`village(area, { lanes, density, wealth, green, church, farmed, keep, clear, seed }?)`](../src/town/compounds.mjs#L41) | Houses along `lanes` with rear gardens. The default lane follows the longer side. Set `green` to `pond`, `well`, `trees` or `false`. `farmed` (0 to 1) controls the share of outlying land used for farms and fields. Includes `buildings`, `farms`, `streets`, `green`, `church` and `at(x, y)`. |
| [`castle(area, { ways, style, density, ditch, garden, keep, clear, seed }?)`](../src/town/compounds.mjs#L103) | Walls follow the boundary with a gate at each crossing in `ways`. `style: 'round'` adds roofed round towers and `square` adds open square towers. The keep sits as far from the gates as possible. Set `ditch: false` to omit the moat. Includes `walls`, `keep`, `buildings`, `ward`, `gates` and `at(x, y)`. |

### Buildings

![House, shop, tavern, warehouse, guildhall, temple, town hall, barn and shed from above, and an awning](gallery/town-buildings.jpg)

Buildings center on `x, y` and face south by default. `turn` rotates them clockwise
in degrees. Measure frontage `w` and depth `d` in cells. All buildings accept
`roof` (`gabled`, `hipped`, `pyramid`, `thatched`, `tiled` or `slated`), `cover`
(a [roof covering](#roofs)), `name` and `seed`. Each returns its `outline`,
`front`, `door` and `cover`.

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`house(x, y, { w, d, turn, roof, cover, name, seed }?)`](../src/town/buildings.mjs#L160) | House with one or two chimneys. 0.85 × 1.2 cells. |
| Town | [`shop(x, y, options?)`](../src/town/buildings.mjs#L161) | Shop with an awning and projecting sign. 0.95 × 1.25 cells. |
| Town | [`tavern(x, y, options?)`](../src/town/buildings.mjs#L162) | Inn around a yard with casks. 1.75 × 1.8 cells. |
| Town | [`warehouse(x, y, options?)`](../src/town/buildings.mjs#L163) | Warehouse with skylights, crates and a hoist above the door. 1.5 × 2.3 cells. |
| Town | [`guildhall(x, y, options?)`](../src/town/buildings.mjs#L164) | Large roof with dormers, porch and flag. 2.2 × 1.75 cells. |
| Town | [`temple(x, y, options?)`](../src/town/buildings.mjs#L165) | Domed nave and transepts with a columned porch. 2 × 2.8 cells. |
| Town | [`townHall(x, y, options?)`](../src/town/buildings.mjs#L166) | Courthouse or customs house with two wings around a forecourt. 2.9 × 2 cells. |
| Town | [`barn(x, y, options?)`](../src/town/buildings.mjs#L167) | Barn with a wide door. 1.15 × 1.9 cells. |
| Town | [`shed(x, y, options?)`](../src/town/buildings.mjs#L168) | Outhouse. 0.55 × 0.6 cells. |
| Town | [`raise(kind, lot, { roof, cover, name, tall, seed }?)`](../src/town/buildings.mjs#L139) | Fit any building above to four corners in clockwise order. The first two define the front. `tall` sets shadow length in cells. |
| Town | [`awning([a, b], deep?, { colors, stripes }?)`](../src/town/buildings.mjs#L59) | Striped cloth over a shop front. |
| Town | [`lotAt(x, y, w, d, turn?)`](../src/town/buildings.mjs#L153) | Four corners of a lot around `x, y`. |
| Town | [`kindOf(kind)`](../src/town/buildings.mjs#L129) | Width and depth ranges, height and layout for a building type. |
| Town | [`shadeOf(pieces, tall)`](../src/town/buildings.mjs#L31) | Shadow of convex areas of equal height for a [mark's](#atlas-parts-and-geometry) `shade`. |

### Roofs

![Gabled, hipped and pointed roofs in six coverings, a dome, a round roof, a terrace, a chimney, a dormer and a flag](gallery/town-roofs.jpg)

These functions return SVG for custom buildings. `COVERS` lists six materials
(`terracotta`, `slate`, `thatch`, `shingle`, `lead` and `copper`).

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`roof(corners, { shape, cover, ridge, into, seed }?)`](../src/town/roofs.mjs#L80) | Four-corner roof. Set `shape` to `gabled` (default), `hipped` or `pyramid`. The `ridge` runs `back` from the front or `across` it, following the longer dimension by default. `into` extends the front end into another roof by the specified number of cells. |
| Town | [`dome(x, y, r, { cover, ribs, lantern }?)`](../src/town/roofs.mjs#L100) | Dome on a drum. |
| Town | [`cone(x, y, r, { cover, sides }?)`](../src/town/roofs.mjs#L111) | Pointed roof of a round tower. `sides: 8` makes it octagonal. |
| Town | [`terrace(outline, { fill }?)`](../src/town/roofs.mjs#L119) | Flat roof inside a parapet. |
| Town | [`chimney(x, y, turn?, size?)`](../src/town/roofs.mjs#L126) | Chimney with its shadow. `turn` is in radians. |
| Town | [`dormer(x, y, fall, cover?, size?)`](../src/town/roofs.mjs#L131) | Gabled window on a roof slope. `fall` sets the downhill direction in radians. |
| Town | [`flag(x, y, color?, size?)`](../src/town/roofs.mjs#L136) | Flag on a staff. |

### Streets and squares

![Cobbled, flagged and earth streets, steps, two squares, a market, a stall, a fountain, a well and a monument](gallery/town-streets.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`street(points, { width, kind, bend, seed }?)`](../src/town/streets.mjs#L54) | Street or road with its path stored as `course`. Choose `cobbles` (default), `flags` or `earth` for `kind`. Use `bend: false` for straight segments. |
| Town | [`steps(points, { width, tread }?)`](../src/town/streets.mjs#L59) | Steps along a lane, drawn from bottom to top. |
| Town | [`plaza(area, { kind, seed }?)`](../src/town/streets.mjs#L70) | Square surfaced with `flags` (default), `cobbles`, `earth` or `grass`. |
| Town | [`market(area, { full, gap, clear, seed }?)`](../src/town/streets.mjs#L120) | Rows of stalls separated by aisles. `full` sets the fraction of occupied spaces. Returns the `stalls` list with the market. |
| Town | [`stall(x, y, { turn, w, d, colors, seed }?)`](../src/town/streets.mjs#L109) | Stall with a striped awning and south-facing counter. |
| Town | [`fountain(x, y, r?)`](../src/town/streets.mjs#L90) | Fountain with an eight-sided basin. |
| Town | [`well(x, y, { size, turn }?)`](../src/town/streets.mjs#L98) | Well with a beam and bucket. |
| Town | [`monument(x, y, { size, tiers, turn, color }?)`](../src/town/streets.mjs#L103) | Statue on a stepped plinth. |
| Town | [`paving(line, width, { kind, seed }?)`](../src/town/streets.mjs#L39) | SVG of the stones or ruts along a street. |

### Gardens and greens

![Four kinds of tree, a copse, a hedge, three gardens, an orchard, a graveyard and fields](gallery/town-greens.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`tree(x, y, r?, { kind, hue, seed }?)`](../src/town/greens.mjs#L34) | One tree. `kind` is `oak` (default), `fruit`, `fir` or `bare`. `hue` is any `#rrggbb` color. |
| Town | [`trees(area, { r, gap, kind, hue, rows, seed }?)`](../src/town/greens.mjs#L40) | Trees scattered around existing features. Pass a list of kinds for a mixed stand. |
| Town | [`hedge(line, { width, hue, seed }?)`](../src/town/greens.mjs#L51) | Clipped hedge. |
| Town | [`garden(area, { kind, seed }?)`](../src/town/greens.mjs#L90) | `kitchen` beds (default), a `lawn`, or `formal` walks around a pond. |
| Town | [`orchard(area, { r, gap, hue, seed }?)`](../src/town/greens.mjs#L95) | Fruit trees in rows. |
| Town | [`graveyard(area, { wall, seed }?)`](../src/town/greens.mjs#L98) | Rows of graves with a few yews. |
| Town | [`fields(area, { size, hedged, seed }?)`](../src/town/greens.mjs#L118) | Strips of different crops. `size` sets the area of each in square cells. Includes `strips`. |

### Walls and gates

![Round and square towers, a gatehouse, a bastion, three walls around a town and an open stretch of wall](gallery/town-walls.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`wall(points, { closed, gates, towers, every, r, cover, width, side, height }?)`](../src/town/walls.mjs#L62) | Wall with a walkway behind the battlements. For `gates`, pass streets to add gates at crossings or specify `{ at: [x, y], name, width }`. Choose `round` (default), `square`, `bastion` or `false` for `towers`. Towers appear at corners and at intervals of `every` cells. `cover` adds roofs. Battlements face left by default and right with `side: -1`. Includes `gates` and `towers`. |
| Town | [`gate(x, y, turn?, { width, deep, r, cover, name }?)`](../src/town/walls.mjs#L42) | Gatehouse between two towers. `turn` sets street heading clockwise from east. |
| Town | [`turret(x, y, r?, { kind, cover, turn, name }?)`](../src/town/walls.mjs#L25) | `round` (default) or `square` tower with battlements. Set `cover` for a roof. |
| Town | [`bastion(x, y, turn?, { size, guns }?)`](../src/town/walls.mjs#L33) | Arrow-shaped platform for cannons. `turn` is clockwise from the north. |

### Waterside

![Open water, canals, a moat, bridges, a quay, a pier, a crane, ships, a boat and a shipyard](gallery/town-waterside.jpg)

Measure `turn` in degrees clockwise from east.

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`water(area, { edge, seed }?)`](../src/town/waterside.mjs#L27) | Harbor, pond or broad river that deepens away from its banks. |
| Town | [`canal(points, { width, banks, closed, bend, seed }?)`](../src/town/waterside.mjs#L39) | Canal or stream with `stone` (default) or `earth` banks. Channels merge where they meet. Use `bend: true` for curves. |
| Town | [`moat(area, { gap, width, banks, seed }?)`](../src/town/waterside.mjs#L54) | Moat surrounding a wall at a distance of `gap` cells. |
| Town | [`quay(points, { width, side, goods, seed }?)`](../src/town/waterside.mjs#L60) | Stone quay with water to the left of the line, or right with `side: -1`. `goods` (0 to 1) controls the amount of cargo. |
| Town | [`pier(x, y, turn?, { length, width, head }?)`](../src/town/waterside.mjs#L79) | Timber pier from the shore. `head: true` adds a landing at the end. |
| Town | [`crane(x, y, turn?, { size }?)`](../src/town/waterside.mjs#L89) | Harbor crane with its jib toward `turn`. |
| Town | [`bridge(x, y, turn?, { length, width, kind, houses, seed }?)`](../src/town/waterside.mjs#L98) | `stone` (default) or `timber` bridge. Use `...crossing(street.course, canal.course)` for position and heading. Set `houses: true` to build along both sides. |
| Town | [`ship(x, y, turn?, { length, beam, masts, sails, color, seed }?)`](../src/town/waterside.mjs#L118) | Ship with its bow toward `turn`. `sails` is `furled` (default), `set` or `false`. |
| Town | [`boat(x, y, turn?, { length, oars, color }?)`](../src/town/waterside.mjs#L140) | Rowing boat. |
| Town | [`shipyard(x, y, turn?, { length, seed }?)`](../src/town/waterside.mjs#L148) | Slipway with a hull under construction, shed and timber. `x, y` marks the foot of the slipway. |

### Farms and mills

![A farm around its yard, a windmill, a watermill, a haystack and a fence](gallery/town-outskirts.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Town | [`farm(x, y, { turn, w, d, cover, fenced, seed }?)`](../src/town/outskirts.mjs#L32) | House, barn, shed and hay around a yard, with the gate to the south. |
| Town | [`windmill(x, y, { size, turn, cover }?)`](../src/town/outskirts.mjs#L44) | Windmill with its sails spread. |
| Town | [`watermill(x, y, { turn, w, d, cover, seed }?)`](../src/town/outskirts.mjs#L58) | Watermill with a wheel in the stream to the east. |
| Town | [`haystack(x, y, r?)`](../src/town/outskirts.mjs#L23) | Round stack of hay. |
| Town | [`fence(points, { every, ink }?)`](../src/town/outskirts.mjs#L16) | Post-and-rail fence. |

<a id="from-one-map-to-the-next"></a>

## Maps at different scales

These four maps trace a journey from Harrowmark to a cellar in Saltmouth.
The port matches the name and coastline on the regional map. The tavern
and cellar share the building's wall layout from the port map.

| Harrowmark (Atlas) | Saltmouth, a coastal port (Town) |
| --- | --- |
| ![Harrowmark, with Saltmouth on its western shore](gallery/chart-region.jpg) | ![Saltmouth, with a tavern called The Drowned Lamp on the quay](gallery/town-port.jpg) |

| The Drowned Lamp (Paint) | Tavern cellar (Ink) |
| --- | --- |
| ![The tavern by night, with a taproom, a kitchen and a back room around its yard](gallery/scene-tavern.jpg) | ![A plan of the cellars, with a secret door to a passage and a boat under the quay](gallery/plan-cellar.jpg) |

`houseOf` converts any Town building into a battle map interior. Each wing
becomes a room. A 30-foot Town cell spans six 5-foot cells in Paint or Ink.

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

- `houseOf` rotates the building to align its front with the grid and snaps
  walls to whole cells. In the example towns, walls shift by at most about
  one battle map cell.
- All rooms have doors and are reachable. The front door matches the town
  map. Each point in `doors` adds a door to the nearest wall.
- Use `bell.up(place)` to convert town coordinates for nearby streets,
  quays or roofs to battle map coordinates.
- Pass `rooms[0].rects` to [`floorPlan`](#rooms-passages-and-crossings) to reuse
  walls in a cellar. Align the trapdoor and ladder by using the same offsets
  from `x` and `y` on both maps.

[journey.mjs](../examples/journey.mjs) builds the tavern and cellar.
The [tests](../test/journey.test.mjs) check alignment across maps.

![A house, a tavern and a temple from the inside in Paint and in Ink, with floorboards and a timbered wall in both](gallery/kit-rooms.jpg)

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`houseOf(building, { x, y, times, turn, doors, windows, floor, walls, width }?)`](../src/core/house.mjs#L109) | Interior with its top left at `x, y`. `windows` sets cells of wall per window (0 disables windows). Set `floor` to `boards` (default), `flags`, `cobbles` or a list by wing. Choose `timber` (default) or `stone` for `walls`. `turn` rotates in 90° increments. Returns `{ x, y, cols, rows, rooms, door, doors, windows, up, things }`. |
| Core | [`closeUp(from, { times, to, turn }?)`](../src/core/house.mjs#L15) | Returns a function that scales points or lists of points by `times` (default 6) and maps the origin `from` to the destination `to`. |
| Core | [`postsOf(lines, { every }?)`](../src/core/house.mjs#L23) | Timber wall post positions as `[x, y, heading]`. |
| Paint / Ink | [`boards(area, r, { turn, wide, color }?)`](../src/paint/rooms.mjs#L15) · [`boards(area, { turn, wide, edge }?)`](../src/ink/rooms.mjs#L12) | Floorboards over an area of any shape. |
| Paint / Ink | [`timberWall(lines, { width, plaster, wood }?)`](../src/paint/rooms.mjs#L28) · [`timberWall(lines, { width }?)`](../src/ink/rooms.mjs#L19) | Timber wall along a line or a list of connected lines. |

You can also place these building components directly in a scene.

| Scene object | Description |
| --- | --- |
| `{ kind: 'boards', area, turn, wide }` · `{ kind: 'paving', area, laid }` | Board floor or paving `laid` with `flags` or `cobbles`. |
| `{ kind: 'wall', of: 'timber', line, width }` | Light-blocking timber wall. Omit `of` for stone. |
| `{ kind: 'door', x, y, w, turn }` · `{ kind: 'panes', line, width }` | Door and row of windows. Leave openings for both in the wall. |

## Geometry and helpers

Import helpers from the corresponding style. Both Paint and Ink define `TAU`
as a full turn in radians.

- Paint exports `CELL`, `FONT`, `DEFS` and `whole`, a transparent rectangle
  that sets filter bounds.
- The Ink pen defines `CELL`, `WALL`, `INK`, `PAPER` and `FLOOR`. Ink props
  export the wash color `WASH`.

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
| Ink | [`rectPoints(x, y, w, h, turn?)`](../src/ink/pen.mjs#L64) | Four rectangle corners rotated about the center. |
| Ink | [`ringPoints(cx, cy, rx, ry?, options?)`](../src/ink/pen.mjs#L69) | Ellipse or arc vertices. Set the count `n`, angles `from` and `to` in radians, `rough` and `seed`. |
| Ink | [`polar(cx, cy, r, a)`](../src/ink/pen.mjs#L117) | Offset point at radius `r` and angle `a` in radians. |
| Ink | [`deg(d)`](../src/ink/pen.mjs#L118) | Convert degrees to radians. |
| Ink | [`soften(points, free, rounds?)`](../src/ink/pen.mjs#L122) | Smooth selected corners of a loop. A flag in `free` controls each point. |
| Ink | [`withSheet(draw)`](../src/ink/pen.mjs#L29) | Run a drawing callback with a fresh clip ID counter. `sheet` does this automatically. Use synchronous callbacks in a browser. |
| Ink | [`nextClip()`](../src/ink/pen.mjs#L30) | Get a distinct sequence number for a clip ID inside a sheet. |
| Ink | [`fontFaces(fonts?)`](../src/ink/pen.mjs#L145) | Embed bundled typefaces in SVG definitions for custom lettering. Defaults to `fell`, `sc` and `title`. In a browser, [register fonts](../README.md#optional-ink-lettering) before use. |
| Ink | [`fontFile(font, italic?)`](../src/ink/pen.mjs#L144) | WOFF2 bytes as a Node Buffer or browser Uint8Array. |
| Ink | [`letters(words, { font, italic }?)`](../src/ink/letters.mjs#L8) | Split words into `{ letter, width }` with widths in ems. Counts an entity such as `&amp;` as one letter. |
| Ink | [`measure(words, { size, spacing, font, italic }?)`](../src/ink/letters.mjs#L17) | Width of `text` output in cells. |

### Shared geometry

Import these functions from `@battlecorp/battlemat-atlas/core` for any style.
Points, lines and areas use cells. Atlas also exports line and field functions.
Ink also exports `hash` and `noise`.

| Style | Function | Use and variations |
| --- | --- | --- |
| Core | [`rng(seed)`](../src/core/random.mjs#L3) | Repeatable random number generator with values from 0 to 1. |
| Core | [`idOf(kind, text)`](../src/core/random.mjs#L13) | Generate a mask or clip ID from its contents. |
| Core | [`hash(x, y, s?)`](../src/core/random.mjs#L24) | Repeatable value at an integer lattice point, with optional seed. |
| Core | [`noise(x, y, s?)`](../src/core/random.mjs#L31) | Smooth noise interpolated across lattice points. |
| Core | [`seedAt(x, y, seed?)`](../src/core/random.mjs#L37) | Seed based on a point's coordinates. |
| Core | [`mix(a, b, t)`](../src/core/geometry.mjs#L10) | Point a fraction `t` of the way from `a` to `b`. |
| Core | [`smooth(points, { closed, step }?)`](../src/core/geometry.mjs#L16) | Interpolate a curve through the input points and return a denser list of points. |
| Core | [`flowing(points, { step }?)`](../src/core/geometry.mjs#L39) | Smooth an open or closed line. Matching endpoints join without a corner. |
| Core | [`ragged(points, { closed, rough, step, ease, seed }?)`](../src/core/geometry.mjs#L51) | Add bays and headlands without self-intersections. `ease` rounds the bends and removes those that double back. |
| Core | [`craggy(points, { rough, step, seed }?)`](../src/core/geometry.mjs#L70) | Add a jagged rock edge. Closed lines stay closed. |
| Core | [`rounded(area)`](../src/core/geometry.mjs#L196) | Round the corners of a sparse outline. |
| Core | [`course(points)`](../src/core/geometry.mjs#L125) | Returns `length`, `at(distance)` for `[x, y, heading]` with heading in radians, and `every(step)` for evenly spaced samples. |
| Core | [`beside(points, off, step?)`](../src/core/geometry.mjs#L142) | Offset a line by `off` cells to the right, or to the left if `off` is negative. |
| Core | [`crossing(a, b)`](../src/core/geometry.mjs#L171) | First intersection of lines `a` and `b` as `[x, y, heading]` in degrees. Throws if they never intersect. |
| Core | [`meeting(a, b)`](../src/core/geometry.mjs#L170) | Like `crossing`, but returns `null` if the lines never intersect. |
| Core | [`meetings(a, b)`](../src/core/geometry.mjs#L162) | All intersections of lines `a` and `b` as `[x, y, heading]` entries with headings in degrees. |
| Core | [`nearest(points, [x, y])`](../src/core/geometry.mjs#L148) | Nearest point on a line as `[x, y, distance]`. |
| Core | [`inside(area, x, y)`](../src/core/geometry.mjs#L179) | Whether a point lies in an area. |
| Core | [`bounds(points)`](../src/core/geometry.mjs#L188) | Box around points, as `[left, top, right, bottom]`. |
| Core | [`scatter(area, gap, { squash, seed, stray }?)`](../src/core/geometry.mjs#L202) | Scatter points over an area. Changing the boundary preserves positions in the shared area. |
| Core | [`field([left, top, right, bottom], step, value?)`](../src/core/geometry.mjs#L216) | Lattice of values such as heights. |
| Core | [`reading(field, x, y)`](../src/core/geometry.mjs#L224) | Value of a field at any point. |
| Core | [`isolines(field, level)`](../src/core/geometry.mjs#L266) | Lines connecting points of equal value. |
| Core | [`soundings(shores, reach, step?)`](../src/core/geometry.mjs#L233) | Field of distances from the nearest shore, negative on land. |
| Core | [`box(x, y, w, h, turn?)`](../src/core/polygon.mjs#L34) | Rectangular area centered at `x, y`. |
| Core | [`round(x, y, rx, ry?, sides?)`](../src/core/polygon.mjs#L39) | Circular or elliptical area. |
| Core | [`laid(points, x, y, turn?)`](../src/core/polygon.mjs#L31) | Rotate local points clockwise in degrees, then translate the origin to `x, y`. |
| Core | [`extent(area)`](../src/core/polygon.mjs#L17) | Area in square cells. |
| Core | [`centre(area)`](../src/core/polygon.mjs#L20) | Centroid (balance point) of an area. |
| Core | [`turning(area)`](../src/core/polygon.mjs#L15) | Twice the signed area, positive for clockwise outlines. |
| Core | [`clockwise(area)`](../src/core/polygon.mjs#L18) | Order the outline's points clockwise. |
| Core | [`convex(area)`](../src/core/polygon.mjs#L27) | Whether the outline is convex (no inward bends). |
| Core | [`hull(points)`](../src/core/polygon.mjs#L42) | Smallest convex area enclosing the points. |
| Core | [`lie(area)`](../src/core/polygon.mjs#L81) | Minimum-area bounding rectangle as `[heading, length, width]` with heading in radians. |
| Core | [`reach(area, [x, y], heading)`](../src/core/polygon.mjs#L55) | Distance to the boundary along a heading and the index of the intersected side. |
| Core | [`strokes(area, heading, gap)`](../src/core/polygon.mjs#L69) | Parallel hatching lines across an area, each defined by two points. |
| Core | [`pieces(area)`](../src/core/polygon.mjs#L108) | Cut an area into convex pieces. |
| Core | [`common(a, b)`](../src/core/polygon.mjs#L93) | Intersection of two convex areas. |
| Core | [`overlap(a, b)`](../src/core/polygon.mjs#L125) | Overlap in square cells. |
| Core | [`meets(a, b)`](../src/core/polygon.mjs#L133) | Whether two areas overlap. |
| Core | [`holds(outer, inner)`](../src/core/polygon.mjs#L138) | Whether one area lies inside another. |
| Core | [`offEdge(area, [x, y])`](../src/core/polygon.mjs#L140) | Distance from a point to the outline of an area. |
| Core | [`between(a, b)`](../src/core/polygon.mjs#L149) | Distance between two areas, 0 if they meet. |
| Core | [`misses(line, width, areas)`](../src/core/polygon.mjs#L151) | Whether a line stays at least `width` cells from each area. |
| Core | [`groundOf(thing)`](../src/core/polygon.mjs#L159) | Footprint as a list of areas. Accepts an area, `{ x, y, w, h }`, `{ x, y, r }`, `{ line, width }` or an object with an `outline` or `area`. |
| Core | [`severed(area, line)`](../src/core/polygon.mjs#L172) | Cut an area in two along a line, as `[right, left]`. |
| Core | [`within(area, line)`](../src/core/polygon.mjs#L178) | Segments of a line inside an area. |
| Core | [`parted(area, ways?, taken?, { step, least }?)`](../src/core/polygon.mjs#L292) | Subtract paths (`{ line, width }`) and areas in `taken`. Enclosed cutouts split the remaining area into separate outlines. |
| Core | [`inset(area, by, options?)`](../src/core/polygon.mjs#L326) | Areas remaining after trimming `by` cells from every edge. |
| Core | [`around(area, by, step?)`](../src/core/polygon.mjs#L329) | Outline offset outward by `by` cells, with rounded corners. |
| Core | [`plain(points, by?, closed?)`](../src/core/polygon.mjs#L199) | Simplify a line by removing points within `by` cells of the simplified line. |
| Core | [`blend(a, b, t)`](../src/core/color.mjs#L3) | Blend two `#rrggbb` colors by a fraction `t`. |
| Core | [`hullOf(length, beam, { stern, fullest, entry, points }?)`](../src/core/ship.mjs#L24) | Hull outline from above with the bow facing east. |
| Core | [`breadthAt(t, { stern, fullest, entry }?)`](../src/core/ship.mjs#L19) | Hull width at position `t` from stern to bow, as a fraction of the beam. |

## Contributing a drawing

1. **Reuse a drawing** if its shape and options fit. Check all styles first.
   For example, a small `tree` with a different hue can represent a shrub.
2. **Extend a primitive** for variations on the same object, such as the `open`
   option on `chest`. Preserve the default appearance and existing calls.
3. **Add a shared primitive** for a distinct object other maps can use. Choose
   the style and module by purpose. Export drawings through `src/paint.mjs`,
   `src/ink.mjs`, `src/atlas/chart.mjs` or `src/town.mjs` and shared geometry
   through `src/core.mjs`. Document each style's units and anchor points.
4. **Keep one-off artwork in the adventure's map module.** Examples include
   a dungeon title, clues or a specific arrangement of symbols. Move a drawing
   into the library when other adventures can use it independently.

Update the relevant table, link the implementation and add a labeled example
to [samples.mjs](../examples/samples.mjs). Use a fixed seed for randomized
examples. For data-only helpers, document the result and add the helper to
[the graphics tests](../test/graphics.test.mjs).

After [setting up Chromium](../README.md#development), run these commands
from the repository root.

```sh
npm run gallery
npm test
```

To render a subset, pass filename prefixes, as in `npm run gallery -- town- hearth`.
The gallery command renders the images and refreshes source line links in this
reference. It requires no local game builds.

Review the changed images in [gallery/](gallery/) and commit them with the
reference so readers can browse them on GitHub.

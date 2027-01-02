# Battlemat Atlas

Battlemat Atlas draws fantasy world maps, towns, ships, dungeons and battle maps
in JavaScript. Generate SVG in Node.js or [a browser worker](#browser-maps).
Export WebP in the browser, or use Chromium from Node.js for PNG, JPEG and WebP.

[Illustrated reference](docs/graphics.md) · [Regional and world maps](docs/graphics.md#regional-and-world-maps) · [Towns](docs/graphics.md#towns) · [Scenes](docs/graphics.md#scene-layouts) · [Ships](docs/graphics.md#ships-and-the-sea) · [Examples](examples/)

![Harrowmark, a regional map with mountain ranges, forests, rivers, roads and towns](docs/gallery/chart-region.jpg)

## Playground

[Open Atlas Playground](https://battlecorp.github.io/battlemat-atlas/) to
edit a map, draw one from scratch or explore the drawing library. Your maps
stay in your browser. Use **Save as a file** to keep an editable copy.

To run locally, use Node.js 22 or later from the repository root, then open
the printed address.

```sh
npm ci
npm run playground
```

Change the seed, lighting or drawing style, inspect individual elements,
or open **Code** to see and change the program that draws the map.
**Export** downloads the full drawing as WebP or PNG. The
[playground guide](playground/README.md) covers shortcuts, code and static
hosting.

## Quick start

Run any command below from the repository root with Node.js 22 or later.
No installation is needed. Open the resulting SVG in a browser.

```sh
node examples/grove.mjs > grove.svg
node examples/hall.mjs > hall.svg
node examples/wendmark.mjs > wendmark.svg
node examples/oldtown.mjs > oldtown.svg
```

From a sibling project, run `npm install --install-links ../battlemat-atlas`.
Save this example as `map.mjs` and run `node map.mjs` to create `grove.svg`.

```js
import { writeFileSync } from 'node:fs'
import { fieldMap, tree, boulder } from '@battlecorp/battlemat-atlas/paint'
import { rng } from '@battlecorp/battlemat-atlas/core'

const r = rng(7)
const svg = fieldMap({
  cols: 12, rows: 8, ground: 'grass',
  body: tree(3, 4, 1.5, r) + boulder(8, 5, 0.9, r),
})
writeFileSync('grove.svg', svg)
```

## Choose a style

Import a style directly or use the root module's `paint`, `ink`, `atlas` and `town`
namespaces. For example, `paint.tree` draws a canopy from above and `atlas.tree`
draws a tree in profile.

| Import path after `@battlecorp/battlemat-atlas` | What it draws | Cell size | Example |
| --- | --- | --- | --- |
| `/paint` | Color terrain, buildings, floors and props | 70 px | [A woodland trail](examples/grove.mjs) |
| `/ink` | Dungeon plans, doors, walls, furniture and lettering | 50 px | [A hall and a well](examples/hall.mjs) |
| `/atlas` | Regional maps, worlds, settlements, relief and routes | 50 px | [Wendmark](examples/wendmark.mjs) |
| `/town` | Individual roofs and town districts generated from a seed | 50 px | [Old Town](examples/oldtown.mjs) |

Coordinates start at the top left. `x` increases to the right and `y` downward.
The [reference](docs/graphics.md) lists parameters, units and variations.

Reuse a seed to reproduce a map. `/core` provides `rng(seed)` for repeatable
random numbers, `idOf(kind, text)` for content-based SVG mask and clip IDs,
and [shared geometry functions](docs/graphics.md#shared-geometry).

### Color maps

Use Paint's `fieldMap` outdoors, `stoneMap` for underground rooms and
`boardsMap` for timber interiors. Combine props in drawing order. For stone
maps, `floorPlan(cols, rows, rooms)` merges floor rectangles and returns
their exposed edges. See [trees, rocks and water](docs/graphics.md#trees-rocks-and-water)
and [walls and doors](docs/graphics.md#walls-and-doors).

### Pen-and-ink maps

Ink draws floors and calculates walls from one plan. To open a door in your
application, remove its wall segment.

In [the hall example](examples/hall.mjs), a passage connects a rectangular
room to a round well. The door spans two cells down from `x = 14`, `y = 5`.
The example below connects a hall to a library at `x = 7`, `y = 4`.

```js
import { floorPlan, outlines, sheet, wallPieces } from '@battlecorp/battlemat-atlas/ink'

const draft = floorPlan(14, 10)
draft.room('west', 1, 'Hall', 'A', [[2, 2, 5, 6]])
draft.room('east', 2, 'Library', 'A', [[7, 2, 5, 6]])
draft.door('v', 7, 4, 2)
const plan = draft.finish()
const shapes = outlines(plan)
const svg = sheet({ plan, shapes })
const walls = wallPieces(plan, shapes)
```

- `plan.unreachable([x, y])` lists regions with unreachable cells, assuming
  open doors. You can see across a chasm but need a bridge to cross it.
- To check placement, call `standing(plan)`, then `place(name, roomId, [x, y], size)`
  on the result. Inspect `problems` for overlaps and misplaced pieces.
  Use a side length in whole cells or a size name. Defaults are `medium` (1),
  `large` (2), `giant` (3) and `gargantuan` (4). To customize names, pass a
  size table as the second argument to `standing`.

<a id="maps-of-lands"></a>

### Regional and world maps

Pass Atlas parts to `chart` in any order. It sorts them into layers and
reserves space for roads, rivers, towns and labels. Use `clashes` to find
overlaps, labels that cross a shore and features outside the frame.

[Wendmark](examples/wendmark.mjs) shows how to draw a coast, bridge a river
at a road crossing and curve a label along a mountain range. The
[five larger examples](examples/charts.mjs) cover a village and its surroundings,
a region, a campaign map, a handout and a round world.
[View the maps](docs/graphics.md#regional-and-world-maps).

### Towns

![Harrowgate, a walled market town with a moat, a guildhall and a minster](docs/gallery/town-market.jpg)

Given a boundary and seed, `district` lays out streets, divides blocks into
lots and places street-facing houses, shops or taverns. Use `keep` to preserve
existing buildings and `change` to customize a lot.

```js
import { district, temple, townMap } from '@battlecorp/battlemat-atlas/town'

const oldTown = district([[2, 2], [22, 2], [22, 15], [2, 15]], {
  streets: 'medieval', density: 0.8, wealth: 'modest', roofs: 'terracotta', seed: 42,
  keep: [temple(12, 7)],
  change: [{ at: [5, 5], kind: 'tavern', name: 'The Bell' }],
})
const svg = townMap({ cols: 24, rows: 17, parts: [oldTown] })
```

Add walls, canals, quays, gardens and farms, then label them with Atlas.
The [four larger examples](examples/towns.mjs) show a village, a walled market
town, a port district and a castle. [View the maps](docs/graphics.md#towns).

<a id="scenes-that-arrange-themselves"></a>

### Scene layouts

![A camp of outlaws in a clearing at dusk, with its fire lit](docs/gallery/scene-dusk.jpg)

`/core` generates layouts for woods, camps, markets, temples, mountain passes
and ships. Each layout lists objects and their positions. Use `scene` to draw
it in Paint or Ink. Reserve space for objects you place manually. Here,
`clear` keeps trees out of the camp.

```js
import { campOf, lightsOf, woodsOf } from '@battlecorp/battlemat-atlas/core'
import { fieldMap, scene } from '@battlecorp/battlemat-atlas/paint'

const glade = [[4, 3], [14, 3], [14, 9], [4, 9]]
const camp = campOf(glade, { style: 'bandits', seed: 6 })
const wood = woodsOf([[0, 0], [18, 0], [18, 12], [0, 12]], {
  biome: 'woodland', clear: [glade], seed: 4,
})
const svg = fieldMap({
  cols: 18, rows: 12, body: scene(wood, camp),
  lighting: { ambient: 'dusk', ...lightsOf(camp) },
})
```

All Paint, Ink and Town maps accept `lighting` for effects such as a town
at night or a torchlit cellar. Omit it for the default appearance.
See [scene layouts](docs/graphics.md#scene-layouts), [wild country](docs/graphics.md#wild-country),
[heights and slopes](docs/graphics.md#heights-and-slopes), [light and dark](docs/graphics.md#light-and-dark)
and [ships](docs/graphics.md#ships-and-the-sea).

<a id="from-one-map-to-the-next"></a>

### Maps at different scales

![The Drowned Lamp, a tavern on the quay of a port, by night](docs/gallery/scene-tavern.jpg)

`houseOf` converts any Town building into rooms, walls, doors and windows
for a battle map. The [journey example](examples/journey.mjs) shows a port
on a regional map, its streets, a tavern in Paint and the cellar in Ink.
[Compare the four maps](docs/graphics.md#maps-at-different-scales).

## Browser maps

Run `npm ci` and `npm run example:browser`, then open the printed address.
The [example](examples/browser/) changes a camp's lighting without moving its
tents. Switch to the vault to open a door. The worker returns the door ID and
wall endpoints in cells, separately from the picture. Scale each coordinate
by the displayed cell size to place it on the image. SVG decoding can be
memory intensive. The demo renders one map at a time and keeps the four
finished WebP files for repeat visits.

Bundle a module worker for the browser with a bundler that supports package
`imports` and `exports` (the example uses esbuild). Load each style on demand.
[The camp](examples/browser/camp.mjs) imports `@battlecorp/battlemat-atlas/core`
and `@battlecorp/battlemat-atlas/paint` without Ink, fonts or Node polyfills.
[The vault](examples/browser/dungeon.mjs) imports `@battlecorp/battlemat-atlas/ink`.
Keep the drawing callbacks synchronous. Await data before calling `sheet`.

For a background under your own grid, use
`sheet({ plan, shapes, grid: false, numbers: false, border: false })`.
Each decoration defaults to on. The switches leave the origin, dimensions
and wall geometry unchanged. Turning off room numbers also skips embedded
fonts unless you specify `fonts` for custom labels.

### Export a WebP

**Only render trusted Atlas drawings.** Accept validated scene parameters
from players or models. Limit the map size and number of objects before drawing.
Exclude arbitrary markup, CSS, external URLs and executable code. Escape any
text used in markup. The exporter does no sanitizing.

In [the worker](examples/browser/worker.mjs), call the following after drawing,
using the SVG's pixel dimensions.

```js
import { tryWorkerWebP } from '@battlecorp/battlemat-atlas/browser'

const options = { maxWidth: 900, maxHeight: 600, quality: 0.86 }
const source = new Blob([svg], { type: 'image/svg+xml' })
const webp = await tryWorkerWebP(source, width, height, options)
self.postMessage({ webp, svg: webp ? null : source, width, height, options })
```

Some workers cannot decode SVG or encode WebP on an `OffscreenCanvas`.
In that case the helper returns `null`. In [the window](examples/browser/main.mjs),
decode the original Blob as an image without inserting markup into the page.

```js
import { renderWebP } from '@battlecorp/battlemat-atlas/browser'

worker.onmessage = async ({ data: { webp, svg, width, height, options } }) => {
  const file = webp ?? await renderWebP(svg, width, height, options)
  // Upload file or display it with URL.createObjectURL(file).
  // Revoke the display URL when replacing or removing the image.
}
```

Both functions take an SVG string or an `image/svg+xml` Blob. Width and height
are positive integers. The output fits within `maxWidth` and `maxHeight` (up to
4096 pixels each), preserves proportions and never enlarges the map. Quality
ranges from 0 to 1 and defaults to 0.86. Handle rejections from `renderWebP`
for invalid images and unavailable Canvas or WebP support. A successful result
is an `image/webp` Blob.

### Optional Ink lettering

For numbered sheets, generate the embedded fonts and glyph advances once
at build time in Node.js. This step needs no Playwright installation.

```js
import { writeFileSync } from 'node:fs'
import { browserFonts } from '@battlecorp/battlemat-atlas/render'

writeFileSync('fonts.json', JSON.stringify(browserFonts()))
```

Serve that asset with the application and register it once in each worker
that draws labels, before measuring or drawing text.

```js
import { registerFonts } from '@battlecorp/battlemat-atlas/browser'

registerFonts(await (await fetch('/fonts.json')).json())
```

The default families are `fell`, `sc` and `title`. To ship just one, use
`browserFonts(['fell'])` and pass `fonts: ['fell']` to `sheet` or `openSheet`.
For an unlabelled `openSheet`, pass `fonts: []`. Distribute the matching
[font licences](#licenses) with the asset.

## Raster images

For PNG, JPEG or WebP output, install Playwright and its Chromium headless
shell in your project. If you already have Chromium, set `CHROMIUM_PATH` to
its executable and skip the second command.

```sh
npm install playwright
npx playwright install chromium --only-shell
```

Run this example from the repository root. **Only render trusted SVG.**
The renderer opens it in a browser page.

```js
import { drawing } from '@battlecorp/battlemat-atlas/render'
import { svg } from './examples/wendmark.mjs'

await drawing(async ({ render, renderLarge }) => {
  await render(svg, 1300, 800, 'wendmark.jpg', { scale: 2 })
  await render(svg, 1300, 800, 'detail.png', {
    clip: { x: 250, y: 200, width: 600, height: 400 },
  })
  await renderLarge(svg, 1300, 800, 'wendmark.webp', { tile: 512 })
})
```

`drawing` reuses one browser per callback. Dimensions and clip rectangles
use pixels. `renderLarge` joins tiles for maps too large for one screenshot.

For batches, pass `{ file, draw: (tools, outputPath) => ... }` entries to
`drawImages(dir, images, { all })`. It skips existing files unless `all` is true.

## Development

Run `npm test` to check geometry, drawing, placement and documentation.
To exercise the browser example in three engines and rebuild the
[gallery](docs/gallery/), run these commands from the repository root.

```sh
npm ci
npx playwright install --only-shell chromium firefox webkit
npm run test:browser
npm run test:playground
npm run gallery
npm test
```

On Linux, add `--with-deps` when installing browsers if system libraries are
missing. Fonts and browser versions can affect raster output.
See [contributing a drawing](docs/graphics.md#contributing-a-drawing) for how
to reuse a primitive, add a variation or extend the gallery.

## Licenses

The library, examples and documentation use the [MIT license](LICENSE).
The bundled typefaces use the SIL Open Font License 1.1.
See [IM Fell English](fonts/OFL-IM-Fell.txt), [Pirata One](fonts/OFL-Pirata-One.txt),
[Fondamento](fonts/OFL-Fondamento.txt) and [Uncial Antiqua](fonts/OFL-Uncial-Antiqua.txt).

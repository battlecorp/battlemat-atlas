# Battlemat Atlas

Draw fantasy world maps, dungeons and battle maps with JavaScript. Each style
produces SVG in Node.js. The optional Chromium renderer saves PNG, JPEG and WebP.

[Browse the illustrated reference](docs/graphics.md) · [See five complete maps](docs/graphics.md#maps-of-lands) · [Explore the examples](examples/)

![Harrowmark, a regional map with mountain ranges, forests, rivers, roads and towns](docs/gallery/chart-region.jpg)

## Quick start

Use Node.js 22 or later. From a checkout, run any example to write an SVG.
Open the file in a browser to see the map. The examples need no setup.

```sh
node examples/grove.mjs > grove.svg
node examples/hall.mjs > hall.svg
node examples/wendmark.mjs > wendmark.svg
```

To use the library in another project, run `npm install --install-links ../battlemat-atlas`
from a sibling directory. Save the following as `map.mjs` and run `node map.mjs`.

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

The root module exports `paint`, `ink` and `atlas` as separate namespaces.
For example, `paint.tree` draws a canopy from above and `atlas.tree` draws
a tree in profile. You can also import a single style directly.

| Import from `@battlecorp/battlemat-atlas` | What it draws | Cell size | Example |
| --- | --- | --- | --- |
| `/paint` | Color terrain, buildings, floors and props | 70 px | [A woodland trail](examples/grove.mjs) |
| `/ink` | Dungeon plans, doors, walls, furniture and lettering | 50 px | [A hall and a well](examples/hall.mjs) |
| `/atlas` | Regional maps, worlds, settlements, relief and routes | 50 px | [Wendmark](examples/wendmark.mjs) |

Coordinates start at the top left. The x axis runs right and y runs down.
The [reference](docs/graphics.md) lists parameters, units and variations for
each drawing. Use the same seed to reproduce a map. The `/core` entry point
provides `rng(seed)` for repeatable randomness, `idOf(kind, text)` for
naming SVG masks and clips by their contents, and the
[geometry](docs/graphics.md#shared-geometry) that the styles share.

### Color maps

Build outdoor scenes with `fieldMap`, underground rooms with `stoneMap` and
timber interiors with `boardsMap`. Combine props in drawing order. For a stone
map, `floorPlan(cols, rows, rooms)` joins floor rectangles and returns their
exposed edges. See [trees, rocks and water](docs/graphics.md#trees-rocks-and-water)
and [walls and doors](docs/graphics.md#walls-and-doors).

### Pen-and-ink maps

In [the hall example](examples/hall.mjs), a passage leads from a rectangular
room to a round well. The door spans two cells on the vertical grid line at
`x = 14`, starting at `y = 5`. The example uses one plan to draw the floor and
calculate the walls. Each door has a separate segment so an application can
open it by removing just that segment.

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

Use `plan.unreachable([x, y])` to check walking routes with doors open.
A chasm allows sight across it. Walking across it requires a bridge.
Use `standing(plan)` for placement checks. Call its `place(name, roomId, [x, y], size)`
and inspect `problems` for overlapping or misplaced pieces. Sizes can be side
lengths in whole cells or names. The defaults are `medium` (1), `large` (2),
`giant` (3) and `gargantuan` (4). Pass your own table as the second argument
to `standing` to use different names.

### Maps of lands

[Wendmark](examples/wendmark.mjs) shows how to trace a coast, place a bridge
where a road crosses a river, and curve lettering along a range. Pass the
parts to `chart` in any order. It layers them and leaves room for roads,
rivers, towns and names. Use `clashes` to find overlaps, labels crossing a
shore and features outside the frame.

The [five larger examples](examples/charts.mjs) include a village and its
surroundings, a region, a campaign map, a handout and a round world.
[View their illustrations](docs/graphics.md#maps-of-lands).

## Raster images

For image files, install Playwright in the consuming project and install its
Chromium headless shell. If you already have Chromium, set `CHROMIUM_PATH`
to the executable and skip the browser installation.

```sh
npm install playwright
npx playwright install chromium --only-shell
```

The following example runs from this checkout. Only render trusted SVG,
since the renderer opens it in a browser page.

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

`drawing` reuses one browser for the callback. Dimensions and clip rectangles
are in pixels. `renderLarge` joins tiles for maps too large for one screenshot.
For a batch, `drawImages(dir, images, { all })` takes entries of the form
`{ file, draw: (tools, outputPath) => ... }`. It skips existing files unless
`all` is true.

## Development

Run `npm test` for the geometry, drawing, placement and documentation tests.
To regenerate the [gallery](docs/gallery/), run these commands in the checkout.

```sh
npm ci
npx playwright install chromium --only-shell
npm run gallery
npm test
```

On Linux, include `--with-deps` when installing Chromium if system libraries
are missing. Font availability and browser versions can affect raster output.
See [contributing a drawing](docs/graphics.md#contributing-a-drawing) for
guidance on reusing a primitive, adding a variation and extending the gallery.
[Issue #1](https://github.com/battlecorp/battlemat-atlas/issues/1) outlines planned additions.

## Licenses

The library, examples and documentation use the [MIT license](LICENSE).
The bundled typefaces use the SIL Open Font License 1.1.
See [IM Fell English](fonts/OFL-IM-Fell.txt), [Pirata One](fonts/OFL-Pirata-One.txt),
[Fondamento](fonts/OFL-Fondamento.txt) and [Uncial Antiqua](fonts/OFL-Uncial-Antiqua.txt).

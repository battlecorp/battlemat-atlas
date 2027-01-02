# Atlas Playground

Use the playground to edit maps, preview Atlas drawing functions and export
images. Run these commands from the repository root with Node.js 22 or later.

```sh
npm ci
npm run playground
```

Open [http://127.0.0.1:3000/](http://127.0.0.1:3000/). Set `HOST` or `PORT`
to change the address. Restart the server after changing the HTML, gallery
thumbnails, API index or fonts.

## Start a map

Choose an example under **Maps** or select **New map**. Set the width and
height to 10–48 cells each. Start with an empty map or choose a preset.

| Map | Presets | Editing tools |
| --- | --- | --- |
| Scene | Woods or Clearing on supported terrain | Paint trees and rocks with a brush. Switch between Paint and Ink. |
| Dungeon | A few rooms | Drag to draw rooms and corridors. Click a shared wall to add a door. |
| Town | Village or Walled town | Draw streets and districts. Select a district building to change its roof, type or name. |
| Region | Island or Coast | Draw coastlines, mountains and rivers. Add towns and labels. |

## Edit a map

Every example accepts additions. Some also let you edit existing objects,
such as tents in **Woodland camp** or buildings in **Harrowgate**.

- Choose a tool in the **Add to map** pane, then click the map to place an
  object. Choose **Done** or press `Esc` to stop placing objects. With a mouse
  you can also drag a tool from the pane onto the map. On screens narrower
  than 1200 pixels, or with the pane hidden, the tools are under **Add**.
- Draw a line or area in one stroke, or click each corner and double-click
  to finish. Drag a corner to move it or a dot between corners to add one.
- Click an object to select it, then drag to move it. Use the handles to
  resize or rotate it. Double-click for settings.
- Drag the **Eraser** over props such as trees and tents. To remove a road,
  area or room, select it and press `Delete`.

Enter a **Seed** to repeat a layout or choose **Regenerate** for a new seed.
Use **Pin** to keep a generated object in place or preserve the layout of a
forest or district. Deleted objects can reappear when you regenerate.

## Save and export

The browser saves new maps under **Your maps** and marks changed examples
as **Edited**. Clearing site data removes both. A link identifies the map
but carries none of your edits.

- **Map menu → Save as a file** downloads an editable `.atlas.json` file.
  Choose **Open file** or drop the file on the page to reopen it.
- **Export** downloads the full drawing as WebP or PNG. The image includes
  the visible grid and lighting. Pan and zoom affect only the preview.
  Choose 0.5×, 1× or 2× up to 4096 pixels per side. If the download fails
  to start, use **View image**.

## Shortcuts

Drag to pan and scroll or pinch to zoom. Hold `Space` while dragging to pan
with a drawing tool active.

| Key | Action |
| --- | --- |
| `/` | Search maps or elements |
| `M` | Show or hide the list of maps and elements, which takes the place of the code |
| `+`, `-`, `0` | Zoom in, zoom out, fit |
| `F`, `Esc` | Toggle focus mode, dismiss the active tool or exit focus mode |
| `A`, `E`, `R` | Find a tool to add, erase, regenerate |
| `D`, `Delete` | Duplicate or delete the selection |
| `[`, `]` | Rotate by 15° |
| Arrow keys | Move the selection. Hold `Shift` for larger steps. |
| `Enter`, `Backspace` | Finish a shape or remove its last corner |
| Ctrl/⌘ + Z, Ctrl/⌘ + Shift + Z | Undo or redo layout and object edits |

## Try the drawing API

Search **Elements** by name, style or variant. For individual props, choose
a background or transparency. **Reference** searches the function signatures
and descriptions in the [illustrated reference](../docs/graphics.md).

**Code** shows the program that draws the map or element on the screen. It
follows each change you make, and lights up the lines that are new. You can
go on editing the map beside it. Drag the line between the two to give either
more room, or move it with the arrow keys; double-click it to put it back.
The menu button closes the code and opens the list of maps.

To use the program in your own project, put
`import { atlas, core, ink, paint, rng, town } from '@battlecorp/battlemat-atlas'`
before it and wrap it in a function.

Change the code and click **Run**, or press Ctrl/⌘ + Enter, to draw your
version. It is separate from the map, which stays as it was. **Back to the
map** returns to it, and **Your version** brings your code back.

The editor provides `paint`, `ink`, `atlas`, `town`, `core` and `rng`.
Return an SVG or a piece of one to preview and export it, or return data to
inspect it.

```js
const r = rng(42)
return paint.fieldMap({
  cols: 10, rows: 6,
  body: paint.tree(3, 3, 1.5, r) + paint.boulder(7, 3, 1, r),
})
```

Reloading clears code drafts and element backgrounds. Run only code you
trust. Each run uses a sandboxed worker with a ten-second timeout. Large
drawings can still use substantial memory.

## Build and test

Run `npm run build:playground` and serve `playground/dist/` over HTTP or HTTPS,
including the library and font licences. The site supports subdirectories
and requires module workers, Blob URLs and Canvas. The code editor also
needs permission to run sandboxed scripts.

Run the browser tests from the repository root. They build the production
site and serve it under `/battlemat-atlas/` in Chromium, Firefox and WebKit.
On Linux, add `--with-deps` to the install command if needed.

```sh
npx playwright install --only-shell chromium firefox webkit
npm run test:playground
```

## GitHub Pages

Before merging, a repository admin needs to set **Settings → Pages →
Build and deployment → Source** to **GitHub Actions**. If the
`github-pages` environment restricts deployment branches, allow `main`.

The [Test and render workflow](../.github/workflows/test.yml) publishes the
tested `playground/dist/` to [Atlas Playground](https://battlecorp.github.io/battlemat-atlas/)
after all checks pass on a push to `main`. Pull requests and other branches
run the tests without publishing. No generated files need to be committed.

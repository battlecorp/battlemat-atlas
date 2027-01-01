# Atlas Playground

Run `npm ci` and `npm run playground` from the repository root. The default
address is [localhost on port 3000](http://127.0.0.1:3000/). Set `PORT` or
`HOST` to change it. The first build prepares thumbnails, the API index
and the font data. Restart the command after changing these assets or the HTML.

## Explore

- **Maps** groups the examples by setting. Use the seed field or dice to
  vary a procedural scene. Try the same camp at night or switch it to Ink.
  The grid button and map settings apply to the exported image. In the vault,
  enable wall geometry and open the door to see its segment disappear.
- **Elements** searches the drawing examples by name, style and variant.
  Select a background or use transparency for individual props. A map
  with its own opaque ground keeps that ground.
- **Reference** searches the signatures and descriptions in the
  [illustrated reference](../docs/graphics.md). Source links open GitHub.
- **Export** saves the complete drawing as WebP or PNG. Choose half, original
  or double size, subject to a 4096 px limit per side. WebP has a quality
  slider. Zoom and pan affect only the preview. If your browser does not
  start the download, use **View image** and save the opened image.

Drag to pan, scroll or pinch to zoom, and double-click to zoom in or fit.
Use `/` to search, `+` and `-` to zoom, `0` to fit, `F` to focus and
`Esc` to leave focus mode. On narrow screens the menu opens the sidebar.
The URL identifies the example. Settings and drafts last until reload.

## Try a drawing

In **Code**, choose a starting example and click **Run** or press
Ctrl/⌘ + Enter. The editor makes `paint`, `ink`, `atlas`, `town`, `core`
and `rng` available. Return a complete SVG to preview and export it.
Return an array or object to inspect the data instead.

```js
const r = rng(42)
return paint.fieldMap({
  cols: 10, rows: 6,
  body: paint.tree(3, 3, 1.5, r) + paint.boulder(7, 3, 1, r),
})
```

Run only code you trust. Each click runs the draft in a temporary worker
inside a sandboxed frame with an opaque origin and a policy that blocks
network requests. The frame is discarded after a result or a ten-second
timeout. Expensive drawings can still use substantial memory. The app
never loads code from a URL parameter or uploads the drawing.

## Static deployment

Run `npm run build:playground` and serve the contents of `playground/dist/`
over HTTP or HTTPS. All app URLs are relative, so subdirectories work.
Keep the font licences and library licence with the build. The site needs
module workers, Blob URLs and Canvas. A host policy that blocks workers or
sandboxed scripts can prevent the editor from running.

Run `npx playwright install --only-shell chromium firefox webkit` and
`npm run test:playground` to exercise the app and verify both downloads.
On Linux, add `--with-deps` to the Playwright installation if needed.

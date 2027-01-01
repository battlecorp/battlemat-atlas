// Make a single thumbnail sheet from the checked-in gallery. Keep full-size
// JPEGs and their captions out of the application download.
import { readFile } from 'node:fs/promises'
import jpeg from 'jpeg-js'
import { maps } from './catalog.mjs'

const width = 114, height = 78, columns = 12

export async function thumbnails(elements) {
  const rows = Math.ceil((maps.length + elements.length) / columns)
  const sheet = { width: width * columns, height: height * rows, data: Buffer.alloc(width * height * rows * columns * 4) }
  const load = async name => jpeg.decode(await readFile('docs/gallery/' + name + '.jpg'))
  let index = 0
  function tile(image, left = 0, top = 0, w = image.width, h = image.height) {
    const col = index % columns, row = Math.floor(index / columns)
    const step = Math.min(w / width, h / height)
    left += (w - width * step) / 2
    top += (h - height * step) / 2
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      // Average a small grid of samples to preserve fine Ink strokes.
      let red = 0, green = 0, blue = 0
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const sx = Math.floor(left + (x + (i + 0.5) / 3) * step)
        const sy = Math.floor(top + (y + (j + 0.5) / 3) * step)
        const src = (sy * image.width + sx) * 4
        red += image.data[src]
        green += image.data[src + 1]
        blue += image.data[src + 2]
      }
      const dest = (row * height + y) * sheet.width + col * width + x
      sheet.data[dest * 4] = red / 9
      sheet.data[dest * 4 + 1] = green / 9
      sheet.data[dest * 4 + 2] = blue / 9
    }
    index++
  }
  for (const map of maps) {
    // The sheet specimen in the last row has the vault's round-room plan.
    if (map.recipe === 'vault') tile(await load('maps'), 0, 702, 660, 180)
    else tile(await load(map.id))
  }
  // Mirror the contact-sheet geometry in bin/gallery.mjs.
  let current, image
  for (const { section, count, index } of elements) {
    if (current !== section) {
      image = await load(section)
      current = section
    }
    const broad = ['atlas-relief', 'atlas-waters', 'atlas-beasts', 'town-blocks', 'town-compounds', 'wild-clearing', 'kit-relief', 'kit-lights', 'kit-ships', 'kit-rooms'].includes(section)
    const cols = broad && count === 4 ? 2 : broad || count % 4 === 1 ? 3 : 4
    const row = Math.floor(index / cols)
    const step = (image.width + 3) / Math.min(cols, count - row * cols)
    const stride = (image.height + 3) / Math.ceil(count / cols)
    tile(image, index % cols * step, row * stride, step - 3, stride - 54)
  }
  return { jpg: jpeg.encode(sheet, 86).data, columns, rows }
}

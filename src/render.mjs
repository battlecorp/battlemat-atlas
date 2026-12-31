// Draws SVG (a string) into image files with Playwright's Chromium
// (CHROMIUM_PATH runs another browser).
//
//   await drawing(async ({ render, renderLarge }) => {
//     await render(svg, width, height, file)                    a PNG or a JPEG, by the file's name
//     await render(svg, width, height, file, { clip, scale })   part of it, or smaller
//     await renderLarge(svg, width, height, file)               a WebP, of a sheet too large to
//   })                                                          take in one screenshot
//
// One browser is open for as long as the work takes. A build that keeps its
// images beside its document draws the ones that are missing with drawImages.
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { pathToFileURL } from 'node:url'
import { FACES } from './faces.mjs'
import { getFont } from './node-runtime.mjs'

async function playwright() {
  try {
    return await import('playwright')
  } catch (cause) {
    if (cause.code !== 'ERR_MODULE_NOT_FOUND') throw cause
    throw new Error('To render images, run `npm install playwright` and `npx playwright install chromium --only-shell`.', { cause })
  }
}

// A page with the sheet on it, and a way to bring a part of it into view.
// What holds the sheet has no id: an id here would stand in for anything of
// that name in the drawing, a gradient say, and the drawing would lose it.
async function open(browser, svg, width, height, viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'battlemat-atlas-'))
  await fs.writeFile(path.join(dir, 'sheet.html'), `<meta charset="utf-8"><body style="margin:0;background:#000;overflow:hidden"><div style="transform-origin:0 0;width:${width}px;height:${height}px">${svg}</div></body>`)
  await page.goto(pathToFileURL(path.join(dir, 'sheet.html')).href)
  await page.evaluate(() => document.fonts.ready)
  const show = (x, y, scale = 1) => page.evaluate(([x, y, scale]) => { document.body.firstElementChild.style.transform = `translate(${-x * scale}px, ${-y * scale}px) scale(${scale})` }, [x, y, scale])
  return { page, show, close: async () => { await page.close(); await fs.rm(dir, { recursive: true }) } }
}

// clip is the part to draw, in pixels of the sheet; scale shrinks or grows it.
async function render(browser, svg, width, height, file, { clip, scale = 1, quality = 86 } = {}) {
  const area = clip ?? { x: 0, y: 0, width, height }
  const sheet = await open(browser, svg, width, height, { width: Math.ceil(area.width * scale), height: Math.ceil(area.height * scale) })
  await sheet.show(area.x, area.y, scale)
  await sheet.page.waitForTimeout(300)
  const jpeg = /\.jpe?g$/.test(file)
  await fs.writeFile(file, await sheet.page.screenshot({ type: jpeg ? 'jpeg' : 'png', ...(jpeg ? { quality } : {}), timeout: 180000 }))
  await sheet.close()
}

// Screenshots the sheet a tile at a time, then has the browser lay the tiles
// on one canvas and encode it as WebP.
async function renderLarge(browser, svg, width, height, file, { tile = 2000, quality = 0.86 } = {}) {
  const sheet = await open(browser, svg, width, height, { width: tile, height: tile })
  const tiles = []
  for (let y = 0; y < height; y += tile) for (let x = 0; x < width; x += tile) {
    await sheet.show(x, y)
    await sheet.page.waitForTimeout(150)
    const w = Math.min(tile, width - x), h = Math.min(tile, height - y)
    tiles.push({ x, y, data: (await sheet.page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: w, height: h }, timeout: 180000 })).toString('base64') })
  }
  await sheet.close()
  const page = await browser.newPage()
  await page.evaluate(([width, height]) => { const c = document.createElement('canvas'); c.width = width; c.height = height; window.sheet = c }, [width, height])
  for (const t of tiles) {
    await page.evaluate(async (t) => {
      const image = new Image()
      image.src = `data:image/png;base64,${t.data}`
      await image.decode()
      window.sheet.getContext('2d').drawImage(image, t.x, t.y)
    }, t)
  }
  const webp = await page.evaluate(async (quality) => {
    const blob = await new Promise((done) => window.sheet.toBlob(done, 'image/webp', quality))
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let s = ''
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    return btoa(s)
  }, quality)
  await fs.writeFile(file, Buffer.from(webp, 'base64'))
  await page.close()
}

export async function drawing(work) {
  const { chromium } = await playwright()
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  try {
    return await work({ render: (...args) => render(browser, ...args), renderLarge: (...args) => renderLarge(browser, ...args) })
  } finally {
    await browser.close()
  }
}

// Draws the images of a build into dir: those that are not there yet, or all
// of them. Each is { file, draw }, where file is its path in dir and draw is
// given the tools of `drawing` and the path to write:
//
//   await drawImages(dir, [{ file: 'assets/cover.jpg', draw: ({ render }, to) => render(svg, 1600, 900, to) }], { all })
export async function drawImages(dir, images, { all = false } = {}) {
  const missing = (file) => fs.access(path.join(dir, file)).then(() => false, () => true)
  const wanted = []
  for (const image of images) if (all || (await missing(image.file))) wanted.push(image)
  if (wanted.length === 0) return
  await drawing(async (tools) => {
    for (const image of wanted) {
      const to = path.join(dir, image.file)
      await fs.mkdir(path.dirname(to), { recursive: true })
      await image.draw(tools, to)
      console.log(`drew ${image.file}`)
    }
  })
}

// Build a JSON asset for labelled browser maps. Use the same font files and
// format-4 (BMP) widths as Node, omitting the default advance for missing glyphs.
export function browserFonts(fonts = ['fell', 'sc', 'title']) {
  const data = {}
  for (const font of fonts) {
    if (!Object.hasOwn(FACES, font)) throw new Error(`Unknown font: ${font}`)
    for (const [, name] of FACES[font]) {
      const { base64, width } = getFont(name), widths = {}
      for (let code = 0; code <= 0xffff; code++) {
        const advance = width(String.fromCharCode(code))
        if (advance !== 0.5) widths[code] = advance
      }
      data[name] = { base64, widths }
    }
  }
  return data
}

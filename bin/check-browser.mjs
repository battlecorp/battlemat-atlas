import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium, firefox, webkit } from 'playwright'
import { letters, fontFaces } from '@battlecorp/battlemat-atlas/ink'
import { browserFonts } from '@battlecorp/battlemat-atlas/render'
import { draw as camp } from '../examples/browser/camp.mjs'
import { draw as dungeon } from '../examples/browser/dungeon.mjs'
import { serve } from './browser.mjs'

// A Paint-only application should never pull in Ink or its font machinery.
const { metafile } = await build({
  entryPoints: ['@battlecorp/battlemat-atlas/core', '@battlecorp/battlemat-atlas/paint'],
  bundle: true, format: 'esm', platform: 'browser', metafile: true, write: false, outdir: 'out',
})
for (const file of Object.keys(metafile.inputs)) assert.doesNotMatch(file, /ink\/|ink\.mjs|runtime\.mjs|fonts\/|playwright/)

// Compare cells to a millionth, allowing for different implementations of trig.
const cells = data => JSON.parse(JSON.stringify(data, (_, n) => typeof n === 'number' ? +n.toFixed(6) : n))

async function example(page, url) {
  // Observe the actual messages from the example's module worker.
  await page.addInitScript(() => {
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args)
        this.addEventListener('message', ({ data }) => { window.drawing = data })
      }
    }
  })
  await page.goto(url)
  async function check({ width, height, svg, ...geometry }) {
    assert.ok(svg.includes(`viewBox="0 0 ${width} ${height}"`))
    // The button is re-enabled after WebP encoding or a worker failure. WebKit
    // can take over 30 seconds to rasterize the camp on a busy CI runner.
    await page.locator('button:enabled').waitFor({ timeout: 120_000 })
    const result = await page.evaluate(async () => {
      const img = document.querySelector('img'), download = document.querySelector('a')
      if (download.hidden || !img.src || download.href !== img.src) {
        throw new Error(document.querySelector('output').textContent || 'The example did not produce an image')
      }
      if (!window.drawing) throw new Error('No drawing received from the worker')
      const { width, height, geometry, webp, svg } = window.drawing
      delete window.drawing
      await img.decode()
      const file = await (await fetch(img.src)).blob()
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      // Observe lighting over the camp, and ink on the door at (10, 5)..(10, 7).
      const pixels = geometry.walls ? ctx.getImageData(490, 260, 20, 80) : ctx.getImageData(0, 0, 900, 600)
      let brightness = 0
      for (let i = 0; i < pixels.data.length; i += 4) brightness += pixels.data[i + 1]
      return { width, height, geometry, brightness, url: img.src, type: file.type, source: (webp ?? svg).type,
        size: [canvas.width, canvas.height] }
    })
    assert.deepEqual(result.size, [900, 600])
    assert.equal(result.type, 'image/webp')
    assert.ok(['image/svg+xml', 'image/webp'].includes(result.source))
    assert.deepEqual([result.width, result.height], [width, height])
    assert.deepEqual(cells(result.geometry), cells(geometry))
    return result
  }
  const day = await check(camp(false))
  await page.click('button')
  const dusk = await check(camp(true))
  assert.deepEqual(day.geometry, dusk.geometry)
  assert.ok(day.brightness > dusk.brightness)
  await page.selectOption('select', 'dungeon')
  const closed = await check(dungeon(false))
  await page.click('button')
  const open = await check(dungeon(true))
  assert.ok(open.brightness > closed.brightness)
  const { walls, doorId } = closed.geometry
  assert.deepEqual(open.geometry.walls, walls.filter(wall => wall.id !== doorId))
  assert.equal(open.geometry.walls.length, walls.length - 1)
  await page.click('button')
  await page.locator('img').evaluate(img => img.decode())
  assert.equal(await page.locator('img').getAttribute('src'), closed.url)
  assert.match(await page.locator('output').textContent(), /closed$/)
  return day.source
}

async function lettering(page) {
  const words = 'Èlan &amp; &#x41; 🐉'
  const result = await page.evaluate(async ({ words, data }) => {
    const { registerFonts } = await import('./browser.js')
    const { fontFaces, letters, withSheet, nextClip } = await import('./ink.js')
    const clips = withSheet(() => {
      const ids = [nextClip(), withSheet(nextClip), nextClip()]
      try {
        withSheet(() => { nextClip(); throw new Error('cancel') })
      } catch {
        ids.push(nextClip())
      }
      return ids
    })
    registerFonts(data)
    return { clips, style: fontFaces(['fell']), widths: letters(words, { italic: true }) }
  }, { words, data: browserFonts(['fell']) })
  assert.deepEqual(result.clips, [1, 1, 2, 3])
  assert.ok(result.style === fontFaces(['fell']))
  assert.deepEqual(result.widths, letters(words, { italic: true }))
}

async function fallback(page) {
  const result = await page.evaluate(async () => {
    const { renderWebP, tryWorkerWebP } = await import('./browser.js')
    const svg = new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="8000" height="4000"/>'], { type: 'image/svg+xml' })
    window.createImageBitmap = undefined
    const worker = await tryWorkerWebP(svg, 8000, 4000)
    const revoke = URL.revokeObjectURL, encode = HTMLCanvasElement.prototype.toBlob
    const revoked = [], surfaces = [], sizes = []
    URL.revokeObjectURL = url => { revoked.push(url); revoke(url) }
    HTMLCanvasElement.prototype.toBlob = function (done, type, quality) {
      sizes.push([this.width, this.height, quality])
      surfaces.push(this)
      if (surfaces.length === 1) encode.call(this, done, type, quality)
      else done(new Blob(['png'], { type: 'image/png' }))
    }
    const blob = await renderWebP(svg, 8000, 4000, { maxWidth: 300, maxHeight: 120, quality: 0.4 })
    const errors = []
    for (const input of [svg, '<bad>']) {
      try { await renderWebP(input, 8000, 4000) } catch (error) { errors.push(error.message) }
    }
    return { worker, sizes, type: blob.type, revoked: new Set(revoked).size, errors,
      released: surfaces.every(c => c.width === 0 && c.height === 0) }
  })
  assert.deepEqual(result, {
    worker: null, sizes: [[240, 120, 0.4], [4096, 2048, 0.86]], type: 'image/webp', revoked: 3,
    errors: ['Canvas could not encode WebP', 'Could not decode Atlas SVG'], released: true,
  })
}

const server = await serve({ browser: '@battlecorp/battlemat-atlas/browser', ink: '@battlecorp/battlemat-atlas/ink' })
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch({ executablePath: process.env[engine.name().toUpperCase() + '_PATH'] })
    try {
      const page = await browser.newPage()
      const source = await example(page, server.url)
      await lettering(page)
      await fallback(page)
      console.log(engine.name(), browser.version(), 'passed, worker returned', source)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}

import assert from 'node:assert/strict'
import test from 'node:test'
import { renderWebP, tryWorkerWebP } from '@battlecorp/battlemat-atlas/browser'

test('invalid dimensions and quality fail before allocating an image or canvas', async () => {
  for (const render of [renderWebP, tryWorkerWebP]) {
    for (const n of [0, -2, NaN, Infinity, 0.5]) {
      await assert.rejects(render('', n, 1), /Dimensions/)
      await assert.rejects(render('', 1, 1, { maxHeight: n }), /Dimensions/)
    }
    for (const quality of [-1, 1.1, NaN]) await assert.rejects(render('', 1, 1, { quality }), /Quality/)
  }
})

// Some browsers have both APIs but cannot decode SVG in a worker. Exercise
// the successful bitmap path and its cleanup even on those engines.
test('the worker closes decoded bitmaps and releases surfaces, including on encoder failure', async t => {
  const { createImageBitmap, OffscreenCanvas } = globalThis
  t.after(() => Object.assign(globalThis, { createImageBitmap, OffscreenCanvas }))
  let closed = 0, canvas, options, size
  globalThis.createImageBitmap = async () => ({ close() { closed++ } })
  globalThis.OffscreenCanvas = class {
    constructor(width, height) {
      canvas = this
      this.width = width
      this.height = height
      size = [width, height]
    }
    getContext() { return { drawImage() {} } }
    async convertToBlob(settings) {
      options = settings
      if (closed) throw new Error('encoder failed')
      return new Blob(['encoded'], settings)
    }
  }
  const file = await tryWorkerWebP('<svg/>', 10000, 5000, { maxWidth: 20000, quality: 0.7 })
  assert.equal(file.type, 'image/webp')
  assert.deepEqual(size, [4096, 2048])
  assert.deepEqual(options, { type: 'image/webp', quality: 0.7 })
  assert.equal(closed, 1)
  assert.deepEqual([canvas.width, canvas.height], [0, 0])
  assert.equal(await tryWorkerWebP('<svg/>', 60, 30), null)
  assert.deepEqual(size, [60, 30])
  assert.equal(closed, 2)
  assert.deepEqual([canvas.width, canvas.height], [0, 0])
})

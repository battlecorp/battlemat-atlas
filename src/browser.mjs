// Only for trusted Atlas drawings. Never insert an SVG into the page or take
// markup from a player or model. Use the same dimensions and options at both
// ends of a worker handoff.
export { registerFonts } from './browser-runtime.mjs'

const webp = 'image/webp'
const limit = 4096

function output(width, height, { maxWidth = limit, maxHeight = limit, quality = 0.86 } = {}) {
  if (![width, height, maxWidth, maxHeight].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw new RangeError('Dimensions must be positive integers')
  }
  if (!Number.isFinite(quality) || quality < 0 || quality > 1) throw new RangeError('Quality must be between 0 and 1')
  const scale = Math.min(1, Math.min(limit, maxWidth) / width, Math.min(limit, maxHeight) / height)
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)), quality }
}

function source(svg) {
  if (typeof svg === 'string') return new Blob([svg], { type: 'image/svg+xml' })
  if (svg instanceof Blob && svg.type.split(';')[0] === 'image/svg+xml') return svg
  throw new TypeError('Expected an SVG string or image/svg+xml Blob')
}

function check(blob) {
  // Canvas can silently encode PNG when the requested format is unsupported.
  if (!blob?.size || blob.type !== webp) throw new Error('Canvas could not encode WebP')
  return blob
}

// In a worker, a null result asks the caller to send the original SVG Blob
// to renderWebP on the main thread. Some browsers can decode bitmaps but
// reject SVG specifically, so try the real drawing rather than a user-agent test.
export async function tryWorkerWebP(svg, width, height, options) {
  const size = output(width, height, options)
  if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap !== 'function' ||
      typeof OffscreenCanvas.prototype.convertToBlob !== 'function') return null
  const file = source(svg)
  let bitmap, canvas
  try {
    bitmap = await createImageBitmap(file, { resizeWidth: size.width, resizeHeight: size.height })
    canvas = new OffscreenCanvas(size.width, size.height)
    const context = canvas.getContext('2d')
    if (!context) return null
    context.drawImage(bitmap, 0, 0, size.width, size.height)
    const blob = await canvas.convertToBlob({ type: webp, quality: size.quality })
    return check(blob)
  } catch {
    // Retry using Image.decode and the window's encoder, which can differ.
    return null
  } finally {
    bitmap?.close()
    if (canvas) canvas.width = canvas.height = 0
  }
}

// In a window, decode the drawing as an image and return a WebP Blob.
export async function renderWebP(svg, width, height, options) {
  const size = output(width, height, options)
  const image = new Image()
  const canvas = document.createElement('canvas')
  const url = URL.createObjectURL(source(svg))
  try {
    image.src = url
    try {
      await image.decode()
    } catch (cause) {
      throw new Error('Could not decode Atlas SVG', { cause })
    }
    canvas.width = size.width
    canvas.height = size.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('2D canvas unavailable')
    context.drawImage(image, 0, 0, size.width, size.height)
    return check(await new Promise(resolve => canvas.toBlob(resolve, webp, size.quality)))
  } finally {
    image.removeAttribute('src')
    URL.revokeObjectURL(url)
    canvas.width = canvas.height = 0
  }
}

import { tryWorkerWebP } from '@battlecorp/battlemat-atlas/browser'

self.onmessage = async ({ data: { map, changed, options } }) => {
  try {
    const { draw } = map === 'camp' ? await import('./camp.mjs') : await import('./dungeon.mjs')
    const { svg, width, height, ...geometry } = draw(changed)
    const source = new Blob([svg], { type: 'image/svg+xml' })
    const webp = await tryWorkerWebP(source, width, height, options)
    self.postMessage({ webp, svg: webp ? null : source, width, height, geometry })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}

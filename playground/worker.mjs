import { registerFonts } from '@battlecorp/battlemat-atlas/browser'
import { drawElement, drawMap } from './draw.mjs'

let ready = false
self.onmessage = async ({ data: { item, options } }) => {
  try {
    // The tavern is built from a labelled town, even in Paint.
    if (!ready && (options.style !== 'paint' || item.recipe === 'tavern')) {
      const response = await fetch(new URL('fonts.json', import.meta.url))
      if (!response.ok) throw new Error('Could not load the Atlas fonts.')
      registerFonts(await response.json())
      ready = true
    }
    const result = item.kind === 'element' ? await drawElement(item) : await drawMap(item, options)
    self.postMessage(result)
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}

import { registerFonts } from '@battlecorp/battlemat-atlas/browser'
import { drawElement, drawMap } from './draw.mjs'

let ready = false, sources
// The code for what was drawn, written out only while someone is looking at it. The map is
// shown even if that fails.
async function listed(item, options, result) {
  try {
    const { listing } = await import('./listing.mjs')
    sources ??= await (await fetch(new URL('sources.json', import.meta.url))).json()
    return await listing(item, options, result, sources)
  } catch (error) {
    console.error(error)
    return '// The code for this could not be written out.\n'
  }
}
self.onmessage = async ({ data: { item, options, listing } }) => {
  try {
    // The tavern is built from a labelled town, even in Paint.
    if (!ready && (options.style !== 'paint' || item.recipe === 'tavern')) {
      const response = await fetch(new URL('fonts.json', import.meta.url))
      if (!response.ok) throw new Error('Could not load the Atlas fonts.')
      registerFonts(await response.json())
      ready = true
    }
    const result = item.kind === 'element' ? await drawElement(item) : await drawMap(item, options)
    self.postMessage(listing ? { ...result, code: await listed(item, options, result) } : result)
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}

// Bundled only for the disposable code worker. The other APIs run in the
// separate map worker and are never given editor input.
import { atlas, core, ink, paint, town, rng } from '@battlecorp/battlemat-atlas'
import { registerFonts } from '@battlecorp/battlemat-atlas/browser'
import { specimen } from './marks.mjs'

Object.assign(self, { atlas, core, ink, paint, town, rng })
self.onmessage = async ({ data }) => {
  try {
    registerFonts(data)
    const value = await self.sketch(), text = value && !Array.isArray(value) ? String(value).trim() : ''
    if (text.startsWith('<svg ')) self.postMessage({ svg: text })
    // A piece of a drawing, which the window finds the edges of.
    else if (text.startsWith('<')) self.postMessage({ svg: specimen(text), loose: true })
    else {
      self.postMessage({ text: JSON.stringify(value, null, 2) ?? String(value) })
    }
  } catch (error) {
    self.postMessage({ error: String(error) })
  }
}

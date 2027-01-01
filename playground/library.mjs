// Bundled only for the disposable code worker. The other APIs run in the
// separate map worker and are never given editor input.
import { atlas, core, ink, paint, town, rng } from '@battlecorp/battlemat-atlas'
import { registerFonts } from '@battlecorp/battlemat-atlas/browser'

Object.assign(self, { atlas, core, ink, paint, town, rng })
self.onmessage = async ({ data }) => {
  try {
    registerFonts(data)
    const value = await self.sketch()
    if (typeof value === 'string' && value.trimStart().startsWith('<svg ')) {
      self.postMessage({ svg: value.trim() })
    } else {
      self.postMessage({ text: JSON.stringify(value, null, 2) ?? String(value) })
    }
  } catch (error) {
    self.postMessage({ error: String(error) })
  }
}

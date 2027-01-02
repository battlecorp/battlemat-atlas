import { context } from 'esbuild'
import { pathToFileURL } from 'node:url'

// Both the demo and the checks bundle the public package imports for browsers.
// Serve the generated JavaScript from memory, next to the example HTML.
export async function serve(extra = {}) {
  const dir = 'examples/browser'
  const build = await context({
    entryPoints: { main: `${dir}/main.mjs`, worker: `${dir}/worker.mjs`, ...extra },
    bundle: true, splitting: true, format: 'esm', platform: 'browser', write: false, outdir: dir,
  })
  try {
    const { port } = await build.serve({ host: '127.0.0.1', port: 0, servedir: dir })
    return { url: `http://127.0.0.1:${port}/`, close: () => build.dispose() }
  } catch (error) {
    await build.dispose()
    throw error
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await serve()
  console.log(`Atlas example at ${url}`)
}

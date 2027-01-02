// Build a self-contained static site. Only the bundler reads files or prepares
// fonts. The shipped application renders maps in the user's browser.
import { build as bundleScript, context } from 'esbuild'
import { cp, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { FACES } from '@battlecorp/battlemat-atlas/ink'
import { browserFonts } from '@battlecorp/battlemat-atlas/render'
import { samples } from '../examples/samples.mjs'
import { sources } from './sources.mjs'
import { thumbnails } from './thumbnails.mjs'

const outdir = 'playground/dist'

async function assets() {
  await mkdir(outdir, { recursive: true })
  const docs = await readFile('docs/graphics.md', 'utf8')
  const api = []
  for (const line of docs.split('\n')) {
    if (!line.startsWith('| ')) continue
    const description = line.split(' | ').at(-1).replace(/ \|$/, '').replaceAll('`', '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    for (const [, signature, source, style] of line.matchAll(/\[`([\w]+\(.*?\))`\]\(\.\.\/src\/((\w+)\/[^)]+)\)/g)) {
      api.push({ style, signature, source, description })
    }
  }
  api.push({ style: 'ink', signature: 'room(…, { chute })', source: 'ink/sheet.mjs',
    description: 'Use chute: [[5, 2, 4, 6]] to draw a southward slope with chevrons.' })
  const elements = []
  for (const [section, items] of Object.entries(samples())) {
    items.forEach(({ style, name, detail, body }, index) => {
      elements.push({ section, index, style, name, detail, fragment: !!body, count: items.length })
    })
  }
  const { jpg, columns, rows } = await thumbnails(elements)
  const fonts = browserFonts(Object.keys(FACES))
  await Promise.all([
    copyFile('playground/index.html', outdir + '/index.html'),
    copyFile('playground/mark.svg', outdir + '/mark.svg'),
    writeFile(outdir + '/thumbs.jpg', jpg),
    cp('fonts', outdir + '/fonts', { recursive: true, filter: path => !path.endsWith('.woff2') }),
    bundleScript({ entryPoints: ['playground/library.mjs'], outfile: outdir + '/library.js',
      bundle: true, platform: 'browser', format: 'iife', minify: true }),
    copyFile('LICENSE', outdir + '/LICENSE'),
    writeFile(outdir + '/catalog.json', JSON.stringify({ api, elements, columns, rows })),
    writeFile(outdir + '/fonts.json', JSON.stringify(fonts)),
    writeFile(outdir + '/sources.json', JSON.stringify(await sources())),
  ])
}

export async function build({ serve = false, host = '127.0.0.1', port = 0 } = {}) {
  await assets()
  const bundle = await context({
    entryPoints: ['playground/main.mjs', 'playground/worker.mjs'],
    loader: { '.woff2': 'file' }, outdir, platform: 'browser', format: 'esm', bundle: true, splitting: true,
    write: !serve, minify: !serve, chunkNames: 'chunks/[name]-[hash]',
  })
  if (serve) {
    try {
      const server = await bundle.serve({ host, port, servedir: outdir })
      return { url: `http://${host}:${server.port}/`, close: () => bundle.dispose() }
    } catch (error) {
      await bundle.dispose()
      throw error
    }
  }
  try {
    await bundle.rebuild()
  } finally {
    await bundle.dispose()
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--serve')) {
    console.log('Preparing gallery thumbnails and examples…')
    const { url } = await build({ serve: true, host: process.env.HOST || '127.0.0.1', port: Number(process.env.PORT ?? 3000) })
    console.log('Atlas Playground at ' + url)
  } else {
    await build()
    console.log('Built ' + outdir)
  }
}

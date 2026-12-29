// Render the illustrated reference with Playwright and Chromium.
//
//   npm run gallery                     every picture
//   npm run gallery -- town- hearth     those whose names begin with one of these
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { svg } from '@battlecorp/battlemat-atlas/paint'
import { FACES, fontFaces } from '@battlecorp/battlemat-atlas/ink'
import { drawing } from '@battlecorp/battlemat-atlas/render'
import { samples } from '../examples/samples.mjs'
import { wholes } from '../examples/wholes.mjs'
import { reference, refreshLinks } from './links.mjs'

const output = new URL('../docs/gallery/', import.meta.url)
// Sections whose drawings need more room, and get three to a row, or two if there are four.
const broad = ['atlas-relief', 'atlas-waters', 'atlas-beasts', 'town-blocks', 'town-compounds', 'wild-clearing', 'kit-relief', 'kit-lights', 'kit-ships', 'kit-rooms']
const asked = process.argv.slice(2), wanted = name => !asked.length || asked.some(start => name.startsWith(start))
const markdown = await readFile(reference, 'utf8')
const updated = refreshLinks(markdown)
await mkdir(output, { recursive: true })

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const page = await browser.newPage({ viewport: { width: 880, height: 800 }, deviceScaleFactor: 1.5 })
  page.on('console', message => { if (message.type() === 'error') throw new Error(message.text()) })
  await page.setContent(`<!doctype html><meta charset="utf-8">
    ${fontFaces(Object.keys(FACES))}
    <style>
      * { box-sizing: border-box }
      body { margin: 0; background: #e3dac7 }
      main { display: flex; flex-wrap: wrap; gap: 2px; padding: 2px }
      figure { flex: 1 0 24%; margin: 0; background: #fcf9f1 }
      main.triples figure { flex-basis: 32% }
      main.pairs figure { flex-basis: 49% }
      main.triples section { height: 154px }
      main.broad section { height: 190px }
      main.pairs section { height: 280px }
      section { width: 100%; height: 120px; overflow: hidden }
      .paint section { background: radial-gradient(ellipse, #62786e, #40574f) }
      .ink section { background: radial-gradient(ellipse, #f5ebd4, #e6d8b8) }
      .atlas section { background: #f2e8cf }
      .town section { background: #cdd0a0 }
      .afloat section { background: #e6d8b8 }
      figcaption { height: 34px; display: flex; justify-content: center; gap: 8px;
        align-items: center; color: #30271e; font: bold 14px monospace }
      small { color: #276151; font: bold 10px sans-serif; text-transform: uppercase; letter-spacing: 1px }
      .ink small { color: #934626 }
      .atlas small { color: #3d5a80 }
      .town small { color: #7d5a1e }
      em { font: italic 14px Fell, serif; color: #705e45 }
    </style>
    <main></main>`)

  for (const [name, items] of Object.entries(samples())) {
    if (!wanted(name)) continue
    // A shadow root keeps one example's definitions out of its neighbours.
    const cards = items.map(item => ({ ...item, svg: item.svg ?? svg(4, 3, `<g>${item.body}</g>`) }))
    await page.evaluate(async ({ cards, broad }) => {
      const main = document.querySelector('main')
      main.replaceChildren()
      main.classList.toggle('triples', broad || cards.length % 4 === 1)
      main.classList.toggle('pairs', broad && cards.length === 4)
      main.classList.toggle('broad', broad)
      for (const { name, style, svg, body, detail, crop, afloat } of cards) {
        const figure = document.createElement('figure')
        figure.className = afloat ? `${style} afloat` : style
        figure.innerHTML = `<section></section><figcaption><small>${style}</small>${name}${detail ? `<em>${detail}</em>` : ''}</figcaption>`
        main.append(figure)
        const shadow = figure.firstChild.attachShadow({ mode: 'open' })
        shadow.innerHTML = svg
        const image = shadow.firstElementChild
        image.style.cssText = 'width:100%;height:100%;display:block'
        if (/<rect[^>]* filter="url\(#ground\)"/.test(svg)) image.setAttribute('preserveAspectRatio', 'xMidYMid slice')
        if (crop) image.setAttribute('viewBox', crop.join(' '))
        if (!body) continue
        await document.fonts.ready
        const { x, y, width, height } = image.lastElementChild.getBBox()
        if (!width || !height) throw new Error(`Empty sample: ${style}.${name}`)
        // Allow for strokes and shadows, including those on very small props.
        const pad = Math.max(4, Math.max(width, height) * 0.15)
        image.setAttribute('viewBox', [x - pad, y - pad, width + pad * 2, height + pad * 2].join(' '))
      }
      await document.fonts.ready
    }, { cards, broad: broad.includes(name) })
    const file = fileURLToPath(new URL(`${name}.jpg`, output))
    await page.locator('main').screenshot({ path: file, quality: 94 })
    console.log(`${name}.jpg (${items.length} examples)`)
  }
} finally {
  await browser.close()
}
await drawing(async ({ render }) => {
  for (const [name, map] of Object.entries(wholes)) {
    if (!wanted(name)) continue
    const svg = map(), [, width, height] = svg.match(/^<svg [^>]*width="([\d.]+)" height="([\d.]+)"/)
    await render(svg, +width, +height, fileURLToPath(new URL(`${name}.jpg`, output)), { quality: 84 })
    console.log(`${name}.jpg`)
  }
})
if (updated !== markdown) await writeFile(reference, updated)

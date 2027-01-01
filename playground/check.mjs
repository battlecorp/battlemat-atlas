// Exercise the real app, including the downloaded bytes and the worker boundary.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium, firefox, webkit } from 'playwright'
import { build } from './build.mjs'

async function drawing(page) {
  await page.waitForSelector('#progress', { state: 'hidden' })
  for (const id of ['#error', '#feedback']) {
    if (await page.isVisible(id)) throw new Error(await page.textContent(id))
  }
  assert.ok(await page.isEnabled('#export'))
  return page.locator('#picture').evaluate(c => [c.width, c.height])
}

async function download(page, format, factor) {
  const [w, h] = await drawing(page)
  await page.click('#export')
  await page.getByRole('button', { name: format, exact: true }).click()
  await page.selectOption('#popup select', String(factor))
  let bytes
  if (format === 'WebP' && page.context().browser().browserType() === firefox) {
    // Headless Firefox on Linux can stall on .webp without delivering a
    // Playwright download event. Inspect the file handed to its save link.
    await page.evaluate(() => {
      document.addEventListener('click', function capture(e) {
        if (!e.target.matches('a[download]')) return
        e.preventDefault()
        window.exported = { name: e.target.download, url: e.target.href }
        document.removeEventListener('click', capture, true)
      }, true)
    })
    await page.click('#popup .primary')
    const preview = page.locator('#toast a')
    await preview.waitFor()
    const file = await preview.evaluate(async a => {
      const blob = await (await fetch(a.href)).blob()
      return { ...window.exported, same: window.exported.url === a.href, type: blob.type,
        data: Array.from(new Uint8Array(await blob.arrayBuffer())) }
    })
    assert.ok(file.same && file.name.endsWith('.webp'))
    assert.equal(file.type, 'image/webp')
    bytes = Buffer.from(file.data)
  } else {
    const waiting = page.waitForEvent('download')
    await page.click('#popup .primary')
    const file = await waiting
    assert.ok(file.suggestedFilename().endsWith('.' + format.toLowerCase()))
    bytes = await readFile(await file.path())
  }
  if (format === 'PNG') assert.equal(bytes.toString('ascii', 1, 4), 'PNG')
  else assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  const size = await page.evaluate(async data => {
    const img = new Image()
    img.src = data
    await img.decode()
    return [img.naturalWidth, img.naturalHeight]
  }, 'data:image/' + format.toLowerCase() + ';base64,' + bytes.toString('base64'))
  assert.deepEqual(size, [Math.round(w * factor), Math.round(h * factor)])
}

async function check(page, url) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(url + '#plan-vault')
  assert.deepEqual(await drawing(page), [900, 600])
  await page.getByRole('button', { name: 'Open doors' }).click()
  await drawing(page)
  assert.match(await page.textContent('#meta'), /46 walls/)
  await page.click('#plus')
  await download(page, 'WebP', 1)
  await download(page, 'PNG', 2)
  await page.click('#code')
  await page.selectOption('#recipe', 'Dungeon')
  await page.click('#run')
  assert.deepEqual(await drawing(page), [700, 500])
  await page.fill('#source', 'return core.box(0, 0, 2, 2)')
  await page.click('#run')
  await page.waitForSelector('#result')
  assert.equal(JSON.parse(await page.textContent('#result')).length, 4)
  assert.ok(await page.isDisabled('#export'))
  await page.fill('#source', 'throw Error("Sample error")')
  await page.click('#run')
  await page.waitForSelector('#feedback')
  assert.match(await page.textContent('#feedback'), /Sample error/)
  await page.click('#code')
  await drawing(page)

  await page.click('[data-kind="elements"]')
  await page.fill('#search', 'broadleaf')
  await page.locator('.entry').first().click()
  const [w, h] = await drawing(page)
  assert.ok(w > 900 && h > 900)
  await page.click('#background')
  await page.getByRole('button', { name: 'Transparent' }).click()
  await drawing(page)
  assert.equal(await page.locator('#picture').evaluate(c => c.getContext('2d').getImageData(0, 0, 1, 1).data[3]), 0)
  await page.click('#reference')
  await page.fill('#find', 'core.campOf')
  assert.match(await page.textContent('#methods'), /campOf\(/)
  await page.keyboard.press('Escape')
  await page.waitForSelector('#docs', { state: 'hidden' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.click('#browse')
  await page.click('[data-kind="maps"]')
  await page.click('[data-id="scene-camp"]')
  assert.deepEqual(await drawing(page), [1540, 1050])
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390)
  await page.getByRole('button', { name: 'Ink', exact: true }).click()
  assert.deepEqual(await drawing(page), [1100, 750])
  await page.click('#light')
  await page.getByRole('button', { name: 'Dusk', exact: true }).click()
  await drawing(page)
  assert.deepEqual(errors, [])
}

const server = await build({ serve: true })
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch({ executablePath: process.env[engine.name().toUpperCase() + '_PATH'] })
    try {
      console.log('Checking', engine.name())
      await check(await browser.newPage(), server.url)
      console.log('Playground passed in', engine.name(), browser.version())
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}

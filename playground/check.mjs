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

// Add a tent, move it and delete it, and find the same pixels again on the way back.
const image = async page => {
  await page.waitForSelector('#export:enabled')
  return page.locator('#picture').evaluate(c => c.toDataURL())
}
async function spot(page, x, y, cols = 22, rows = 15) {
  const r = await page.locator('#picture').boundingBox()
  return [r.x + x / cols * r.width, r.y + y / rows * r.height]
}
async function add(page, name) {
  await page.click('#add')
  await page.locator('#popup').getByRole('button', { name, exact: true }).first().click()
}
async function drag(page, ...places) {
  await page.mouse.move(...places[0])
  await page.mouse.down()
  for (const place of places.slice(1)) await page.mouse.move(...place, { steps: 4 })
  await page.mouse.up()
}
async function edit(page) {
  await page.click('[data-id="scene-camp"]')
  await drawing(page)
  const plain = await image(page)
  await add(page, 'Tent')
  await page.mouse.click(...await spot(page, 8, 12.4))
  const added = await image(page)
  assert.notEqual(added, plain)
  await page.keyboard.press('Escape')
  await page.mouse.click(...await spot(page, 8, 12.4))
  assert.match(await page.textContent('#pick'), /Tent/)
  await drag(page, await spot(page, 8, 12.4), await spot(page, 13, 12.6))
  assert.notEqual(await image(page), added)
  await page.keyboard.press('Delete')
  assert.equal(await image(page), plain)
  await page.click('#regenerate')
  assert.notEqual(await image(page), plain)
  for (let i = 0; i < 4; i++) {
    await page.click('#undo')
    await image(page)
  }
  assert.equal(await image(page), plain)
  assert.ok(await page.isDisabled('#undo'))
}

async function make(page, kind, start) {
  await page.click('#new')
  const dialog = page.locator('#create')
  await dialog.getByRole('button', { name: kind, exact: true }).click()
  await dialog.locator('input[type=text]').fill('My ' + kind)
  if (start) await dialog.locator('select').last().selectOption(start)
  await dialog.getByRole('button', { name: 'Create map' }).click()
  await drawing(page)
  assert.equal(await page.textContent('h1'), 'My ' + kind)
  return image(page)
}
// Draw a dungeon, a river in a town and a range in a region. Keep a map through a reload,
// and then in a file.
async function draft(page) {
  const plan = (x, y) => spot(page, x, y, 28, 20), wide = (x, y) => spot(page, x, y, 32, 22)
  let plain = await make(page, 'Dungeon')
  await add(page, 'Room')
  await drag(page, await plan(3, 3), await plan(9, 8))
  await drag(page, await plan(14, 3), await plan(20, 9))
  await page.keyboard.press('Escape')
  await add(page, 'Corridor')
  await drag(page, await plan(9.3, 5.5), await plan(13.7, 5.5))
  await page.keyboard.press('Escape')
  const dungeon = await image(page)
  assert.notEqual(dungeon, plain)
  await page.mouse.click(...await plan(9, 5.5))
  assert.match(await page.textContent('#pick'), /Door/)
  await page.keyboard.press('Escape')

  plain = await make(page, 'Town', 'walled')
  await add(page, 'River')
  for (const place of [[24, 1], [22, 11]]) await page.mouse.click(...await wide(...place))
  await page.mouse.dblclick(...await wide(24, 21))
  assert.notEqual(await image(page), plain)
  // The double click that ends a line is not also one on the line.
  await page.click('#pick button[title=Settings]')
  assert.match(await page.textContent('#popup'), /Width/)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  plain = await make(page, 'Region', 'island')
  await add(page, 'Mountains')
  await drag(page, await wide(8, 14), await wide(11, 13), await wide(14, 15))
  await page.click('#pick button[title=Settings]')
  await page.locator('#popup input[type=text]').fill('Greyteeth')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  const region = await image(page)
  assert.notEqual(region, plain)

  await page.waitForTimeout(600)
  await page.reload()
  await drawing(page)
  assert.equal(await page.textContent('h1'), 'My Region')
  assert.equal(await image(page), region)
  assert.equal(await page.locator('.entry[data-id^=my-]').count(), 3)
  const waiting = page.waitForEvent('download')
  await page.click('#more')
  await page.getByRole('button', { name: 'Save as a file' }).click()
  const file = await (await waiting).path()
  await page.click('#more')
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await drawing(page)
  await page.setInputFiles('#file', { name: 'region.json', mimeType: 'application/json', buffer: await readFile(file) })
  await drawing(page)
  assert.equal(await image(page), region)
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
  await edit(page)
  await draft(page)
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
  for (const width of [360, 375, 390]) {
    await page.setViewportSize({ width, height: 844 })
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width)
  }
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

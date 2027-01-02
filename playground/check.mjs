// Exercise the real app, including the downloaded bytes and the worker boundary.
import assert from 'node:assert/strict'
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { context } from 'esbuild'
import { chromium, firefox, webkit } from 'playwright'

async function drawing(page) {
  await page.waitForSelector('#progress', { state: 'hidden' })
  // A change to what is on the screen is drawn without a word, if it is quick.
  await page.waitForFunction(() => !document.querySelector('#export').disabled || ['#error', '#feedback'].some(id => !document.querySelector(id).hidden))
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
const tile = (page, name) => page.locator('.tile:visible').filter({ has: page.getByText(name, { exact: true }) })
async function add(page, name) {
  if (await page.isVisible('#add')) await page.click('#add')
  await tile(page, name).click()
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
  await palette(page)
}

// The pane beside the map: drag something out of it, put a tool down again, find one by its
// name, and fold the pane away. A smaller window has the Add button in its place.
async function palette(page) {
  const plain = await image(page)
  assert.ok(await page.isVisible('#pane') && !await page.locator('#add').count())
  await tile(page, 'Tent').scrollIntoViewIfNeeded()
  const at = await tile(page, 'Tent').boundingBox()
  await drag(page, [at.x + 20, at.y + 20], await spot(page, 8, 12.4))
  assert.match(await page.textContent('#pick'), /Tent/)
  assert.notEqual(await image(page), plain)
  await page.click('#pick button[title=Settings]')
  assert.match(await page.textContent('#popup'), /Canvas/)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Delete')
  assert.equal(await image(page), plain)

  await tile(page, 'Crate').click()
  assert.equal(await tile(page, 'Crate').getAttribute('aria-pressed'), 'true')
  await tile(page, 'Crate').click()
  assert.ok(await page.isHidden('#pick'))
  await page.keyboard.press('a')
  await page.keyboard.type('camp')
  assert.ok(await tile(page, 'Campfire').count() && !await tile(page, 'Road').count())
  await page.fill('#pane input', '')
  await page.click('#fold')
  assert.ok(await page.isHidden('#pane'))
  await page.click('#add')
  assert.ok(await page.isVisible('#pane'))

  // The list on the left can be put away too, and searching brings it back.
  const wide = () => page.locator('#stage').evaluate(stage => stage.clientWidth), before = await wide()
  await page.click('#browse')
  assert.ok(await page.isHidden('#sidebar') && await page.isVisible('#pane') && await wide() > before + 200)
  await page.reload()
  await drawing(page)
  assert.ok(await page.isHidden('#sidebar'))
  await page.keyboard.press('/')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'search')
  assert.equal(await wide(), before)
  await page.keyboard.press('Escape')

  await page.setViewportSize({ width: 1100, height: 720 })
  await page.click('#add')
  await tile(page, 'Crate').click()
  assert.ok(await page.isHidden('#pane') && await page.isHidden('#popup'))
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.waitForSelector('#pane')
  assert.equal(await image(page), plain)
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
  // Reading a file is asynchronous. The previous map can still be ready here.
  await page.getByRole('heading', { name: 'My Region', exact: true }).waitFor()
  await drawing(page)
  assert.equal(await image(page), region)
}

// The code beside a map is that of the map, and follows what is done to it. Run, it draws
// the same picture.
async function script(page, url) {
  const code = () => page.inputValue('#source'), pixels = () => page.evaluate(() => document.querySelector('#picture').toDataURL())
  await page.goto(url + '#plan-vault')
  await drawing(page)
  await page.click('#code')
  await page.waitForFunction(() => document.querySelector('#source').value.startsWith('// Hidden vault.'))
  assert.ok(await page.isDisabled('#run'))
  await page.goto(url + '#scene-camp')
  await page.waitForFunction(() => document.querySelector('#source').value.startsWith('// Woodland camp.'))
  await drawing(page)
  const before = await code()
  await page.fill('#seed input', '12')
  await page.press('#seed input', 'Enter')
  await page.waitForFunction(() => document.querySelector('#source').value.includes('seed: 12,'))
  await page.click('#undo')
  await page.waitForFunction(was => document.querySelector('#source').value === was, before)
  await drawing(page)
  const map = await pixels()
  await page.fill('#source', '// Mine\n' + before)
  await page.click('#run')
  await drawing(page)
  assert.match(await page.textContent('#meta'), /^Your version/)
  assert.ok(await pixels() === map, 'the code draws the same picture')
  await page.click('#swap')
  await drawing(page)
  assert.equal(await code(), before)
  await coloured(page)
  await divided(page)
  // The list of maps takes the place of the code.
  await page.click('#browse')
  await drawing(page)
  assert.ok(await page.isVisible('#sidebar') && await page.isHidden('#editor'))
  await page.click('#code')
  await drawing(page)
  assert.ok(await page.isVisible('#editor') && await page.isHidden('#sidebar'))
}

// The colours are those of a copy behind the text, which has to lie exactly under it.
async function coloured(page) {
  for (const width of [300, 431, 562, 700]) {
    const [text, copy, high, tall] = await page.evaluate(async width => {
      document.body.style.setProperty('--code', width + 'px')
      await new Promise(done => requestAnimationFrame(() => setTimeout(done)))
      const source = document.querySelector('#source'), mirror = document.querySelector('#mirror')
      return [source.value, mirror.textContent, source.scrollHeight, mirror.scrollHeight]
    }, width)
    assert.equal(copy, text + '\n')
    assert.equal(tall, high, 'lines break at the same places')
  }
  await page.evaluate(() => document.body.style.removeProperty('--code'))
  assert.equal(await page.textContent('#mirror .library'), 'core')
}

// The line between the code and the map can be dragged as far as leaves room for both.
async function divided(page) {
  const width = id => page.locator(id).evaluate(one => one.offsetWidth)
  const drag = async by => {
    const { x, y } = await page.locator('#divider').boundingBox()
    await page.mouse.move(x + 5, y + 200)
    await page.mouse.down()
    await page.mouse.move(x + 5 + by, y + 200, { steps: 4 })
    await page.mouse.up()
  }
  const usual = await width('#editor')
  await drag(90)
  assert.equal(await width('#editor'), usual + 90)
  assert.ok(await page.locator('#source').evaluate(one => one.selectionStart === one.selectionEnd), 'no text is selected on the way')
  await drag(2000)
  assert.ok(await width('main') >= 420)
  await drag(-2000)
  assert.ok(await width('#editor') >= 280)
  await page.locator('#divider').dblclick()
  assert.equal(await width('#editor'), usual)
}

async function check(page, url) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
  await page.goto(url + '#plan-vault')
  assert.deepEqual(await drawing(page), [900, 600])
  const repository = page.getByRole('link', { name: 'View on GitHub' })
  assert.ok(await repository.isVisible())
  assert.equal(await repository.getAttribute('href'), 'https://github.com/battlecorp/battlemat-atlas')
  assert.equal(await repository.getAttribute('target'), '_blank')
  await page.getByRole('button', { name: 'Open doors' }).click()
  await drawing(page)
  assert.match(await page.textContent('#meta'), /46 walls/)
  await page.click('#plus')
  await download(page, 'WebP', 1)
  await download(page, 'PNG', 2)
  await edit(page)
  await draft(page)
  await script(page, url)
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
  assert.ok(await repository.isVisible())
  await page.click('[data-kind="maps"]')
  await page.click('[data-id="scene-camp"]')
  assert.deepEqual(await drawing(page), [1540, 1050])
  for (const width of [320, 360, 375, 390]) {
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

// A missing asset should not leave the app waiting on a dead worker or a rejected fetch.
async function recovery(page, url) {
  const failOnce = path => page.route(url + path, route => route.fulfill({ status: 503, body: 'Unavailable' }), { times: 1 })
  await failOnce('catalog.json')
  await failOnce('worker.js')
  await page.goto(url + '#terrain-0')
  await page.click('#retry')
  assert.deepEqual(await drawing(page), [1540, 1050])
  assert.ok(await page.isVisible('[data-id="plan-vault"]'))
  await page.click('#code')
  await page.waitForSelector('#source:not([readonly])')
  await page.fill('#source', 'return 42')
  await failOnce('library.js')
  await page.click('#run')
  await page.waitForSelector('#feedback')
  assert.match(await page.textContent('#feedback'), /Run again/)
  await page.click('#run')
  await page.waitForSelector('#result')
  assert.equal(await page.textContent('#result'), '42')
}

// Serve only the production files, under the same path as the GitHub Pages project.
const root = await mkdtemp(join(tmpdir(), 'atlas-pages-'))
const server = await context({})
try {
  await cp('playground/dist', join(root, 'battlemat-atlas'), { recursive: true })
  const { port } = await server.serve({ host: '127.0.0.1', port: 0, servedir: root })
  const url = `http://127.0.0.1:${port}/battlemat-atlas/`
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch({ executablePath: process.env[engine.name().toUpperCase() + '_PATH'] })
    try {
      console.log('Checking', engine.name())
      await check(await browser.newPage(), url)
      if (engine === chromium) await recovery(await browser.newPage(), url)
      console.log('Playground passed in', engine.name(), browser.version())
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.dispose()
  await rm(root, { recursive: true, force: true })
}

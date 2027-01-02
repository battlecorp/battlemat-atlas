import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import test from 'node:test'
import { lines, tokens } from '../playground/tokens.mjs'

// What is not code in itself is left out, so that a test says only what it is about.
const named = text => tokens(text).filter(([kind]) => kind).map(([kind, part]) => kind + ' ' + part)

test('a program is made of the same letters, whatever colours it has', async () => {
  for (const place of ['examples', 'playground', 'test', 'src/core', 'src/ink', 'src/town']) for (const file of await readdir(place)) {
    if (!file.endsWith('.mjs')) continue
    const text = await readFile(place + '/' + file, 'utf8')
    assert.ok(tokens(text).map(([, part]) => part).join('') === text, file)
    assert.ok(lines(text).map(line => line.map(([, part]) => part).join('')).join('\n') === text, file)
  }
})

test('a part has the colour of what it is', () => {
  assert.deepEqual(named('const { box } = core // of four'), ['word const', 'library core', 'comment // of four'])
  assert.deepEqual(named('paint.tree(0, .5, { fill: \'#fff\', lit: true }, rng(7))'), ['library paint', 'call tree', 'number 0', 'number .5', 'key fill', 'string \'#fff\'', 'key lit', 'number true', 'library rng', 'number 7'])
  // Neither a choice nor a member is mistaken for something else.
  assert.deepEqual(named('a ? b : c.paint.new'), [])
  assert.deepEqual(named('a / 2 / b'), ['number 2'])
  assert.deepEqual(named('a = /[/"]+/g'), ['string /[/"]+/g'])
  assert.deepEqual(named('`a ${b({ c: `${1}` })} d`'), ['string `a ', 'call b', 'key c', 'string `', 'number 1', 'string `', 'string  d`'])
})

test('a program that is still being written has colours too', () => {
  for (const text of ['', '\'', '`', '`${', '`${{', '/*', '/', '\\', '0x', '}', '"a\nb', '`a\\']) assert.equal(tokens(text).map(([, part]) => part).join(''), text)
  assert.deepEqual(named('\'open\nnext(1)'), ['string \'open', 'call next', 'number 1'])
  assert.deepEqual(lines('/* a\nb */\n'), [[['comment', '/* a']], [['comment', 'b */']], []])
})

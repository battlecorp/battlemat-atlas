// The examples as text, for the code that the app shows: each file as its top-level
// statements, with the comment over them, the names they give and the names they use. It
// relies on how those files are laid out, where whatever goes on is indented. Only the
// build and the tests read files.
import { readFile } from 'node:fs/promises'

const files = {
  layouts: 'examples/layouts.mjs', scenes: 'examples/scenes.mjs', wilds: 'examples/wilds.mjs', ships: 'examples/ships.mjs', journey: 'examples/journey.mjs',
  towns: 'examples/towns.mjs', charts: 'examples/charts.mjs', vault: 'examples/browser/dungeon.mjs', marks: 'playground/marks.mjs', town: 'playground/town.mjs',
}
const spaces = ['atlas', 'core', 'ink', 'paint', 'town']
const listed = names => names.split(',').map(name => name.trim()).filter(Boolean)
// Without what is said in strings and comments.
const silent = text => text.replace(/\/\/.*|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, '""')
// Neither the name of a property nor what follows a dot, other than the three of a spread.
const usedIn = text => [...new Set(silent(text).match(/(?<![\w$])(?<!(?<!\.)\.)[a-z_$][\w$]*(?![\w$]|:)/gi))]

// The names that a list of constants gives, `a = 1, { b, c } = d`.
function given(text) {
  const names = []
  let depth = 0, name = '', waiting = true
  for (const [token] of silent(text).replace(/=>/g, '').matchAll(/[\w$]+|[^\s\w$]/g)) {
    if ('([{'.includes(token)) depth++
    else if (')]}'.includes(token)) depth--
    else if (!depth && token === ',') waiting = true
    else if (!depth && token === '=' && waiting) { names.push(name); waiting = false }
    else if (waiting && /^[\w$]/.test(token)) { if (depth) names.push(token); else name = token }
  }
  return names.filter(Boolean)
}

function statement(text) {
  const code = text.replace(/^(\/\/.*\n)+/, ''), brought = /^import \{(.+)\} from '(.+)'/.exec(code), taken = new RegExp(`^const \\{(.+)\\} = (${spaces.join('|')})$`).exec(code)
  if (brought) {
    const [, names, path] = brought, space = path.split('/').at(-1)
    return path.startsWith('.') ? { names: listed(names), file: space.replace('.mjs', '') } : { names: listed(names), space }
  }
  if (taken) return { names: listed(taken[1]), space: taken[2] }
  if (/^(import|if)\b/.test(code)) return
  text = text.replace(/^export /m, '')
  const made = /^(?:export )?(?:function (\w+)|(?:const|let) ([^]+))/.exec(code), uses = usedIn(code)
  // What is done to something belongs with it, such as the rooms put on a draft.
  if (!made) return { names: [], to: uses[0], uses, text }
  return { names: made[1] ? [made[1]] : given(made[2]), uses, text }
}

function statements(text) {
  const found = []
  let said = [], open = false
  for (const line of text.split('\n')) {
    if (open && (!line || /^[\s)\]}]/.test(line))) found.at(-1).push(line)
    else if (!line || line.startsWith('// ----')) { said = []; open = false }
    else if (line.startsWith('//')) { said.push(line); open = false }
    else { found.push([...said, line]); said = []; open = true }
  }
  return found.map(lines => statement(lines.join('\n').trimEnd())).filter(Boolean)
}
export const sources = async () => Object.fromEntries(await Promise.all(Object.entries(files).map(async ([name, path]) => [name, statements(await readFile(path, 'utf8'))])))

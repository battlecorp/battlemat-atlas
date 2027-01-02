// The parts of a program by what they are, for the colours they are shown in: pairs of a
// kind and a text, which put together are the program again. It has to make something of
// a program that is being written too, so nothing in it is ever wrong.
const words = new Set('async await break case catch class const continue default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while yield'.split(' '))
const values = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity'])
const library = new Set(['atlas', 'core', 'ink', 'paint', 'town', 'rng'])
const next = /(?<comment>\/\/[^\n]*|\/\*[^]*?(?:\*\/|$))|(?<string>'(?:[^'\\\n]|\\[^])*'?|"(?:[^"\\\n]|\\[^])*"?)|(?<number>(?:0[xob][\da-f_]+|\d[\d_]*(?:\.[\d_]*)?(?:e[+-]?\d+)?|\.\d[\d_]*(?:e[+-]?\d+)?)n?)|(?<name>[\p{L}$_][\p{L}\p{N}$_]*)|(?<space>\s+)|[^]/iuy
const pattern = /\/(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[a-z]*/y, chunk = /(?:[^`\\$]|\\[^]|\$(?!\{))*(?:`|\$\{|\\?$)/y

export function tokens(text) {
  const found = [], open = []
  // last is what stands before, other than space and comments.
  let at = 0, last = ''
  function put(kind, part) {
    if (kind !== 'comment' && part.trim()) last = part
    at += part.length
    const before = found.at(-1)
    if (before && before[0] === kind) before[1] += part
    else if (part) found.push([kind, part])
  }
  const match = rule => { rule.lastIndex = at; return rule.exec(text) }
  // The text of a template up to its end, or to a value in it, which is code again.
  function template(quote) {
    at += quote.length
    const [rest] = match(chunk), value = rest.endsWith('${')
    at -= quote.length
    put('string', quote + (value ? rest.slice(0, -2) : rest))
    if (!value) return
    open.push(0)
    put('', '${')
  }
  while (at < text.length) {
    const { 0: part, groups: { comment, string, number, name, space } } = match(next), member = last === '.'
    if (comment) put('comment', part)
    else if (string) put('string', part)
    else if (number) put('number', part)
    else if (space) put('', part)
    else if (name) {
      const after = /^\s*(.?)/.exec(text.slice(at + part.length, at + part.length + 40))[1]
      put(after === ':' && ['{', ','].includes(last) ? 'key' : !member && words.has(part) ? 'word' : !member && values.has(part) ? 'number' : !member && library.has(part) ? 'library' : after === '(' ? 'call' : '', part)
    } else if (part === '`') template('`')
    else if (part === '/' && (!last || words.has(last) || /[^\p{L}\p{N}$_)\]}'"`]$/u.test(last)) && match(pattern)) put('string', match(pattern)[0])
    else if (part === '}' && open.at(-1) === 0) {
      open.pop()
      put('', part)
      template('')
    } else {
      if (open.length && '{}'.includes(part)) open[open.length - 1] += part === '{' ? 1 : -1
      put('', part)
    }
  }
  return found
}
// The same, line by line, without the breaks between them.
export function lines(text) {
  const all = [[]]
  for (const [kind, part] of tokens(text)) part.split('\n').forEach((piece, i) => {
    if (i) all.push([])
    if (piece) all.at(-1).push([kind, piece])
  })
  return all
}

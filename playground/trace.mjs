// Values written out as code. Whatever a library function made is written as the call that
// made it: `tracer` gives the library with its calls noted down, and afterwards the
// statements that lead to a value.
const quoted = text => text.includes("'") && !text.includes('"') ? JSON.stringify(text) : "'" + JSON.stringify(text).slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'") + "'"
const keyed = key => /^[a-z_$][\w$]*$/i.test(key) ? key : quoted(key)

// Code to be put in as it is, among values.
class Code { constructor(text) { this.text = text } }
export const code = text => new Code(text)

export function write(value, known = () => {}) {
  const said = value instanceof Code ? value.text : known(value)
  if (said !== undefined) return said
  const inner = one => write(one, known)
  if (typeof value === 'string') return quoted(value)
  if (Array.isArray(value)) return '[' + value.map(inner).join(', ') + ']'
  if (!value || typeof value !== 'object') return String(value)
  const fields = Object.entries(value).filter(([, one]) => one !== undefined).map(([key, one]) => { const text = inner(one); return text === key ? key : keyed(key) + ': ' + text })
  return fields.length ? '{ ' + fields.join(', ') + ' }' : '{}'
}
// The same with each on a line of its own, if they are long.
export function spread(open, fields, close, width = 72) {
  const line = open + ' ' + fields.join(', ') + ' ' + close
  return line.length <= width && !line.includes('\n') ? line : open + '\n' + fields.map(field => '  ' + field.replaceAll('\n', '\n  ') + ',\n').join('') + close
}

// What the variables are called that hold what some functions make.
const words = { rng: 'r', 'ink.floorPlan': 'draft', 'ink.outlines': 'shapes', finish: 'plan' }
const spoken = value => typeof value === 'object' && !Array.isArray(value) && value.toString !== Object.prototype.toString
export function tracer(library) {
  const known = new Map(), shapes = new Map(), closed = new Map()
  let count = 0
  const holds = value => typeof value === 'string' ? value.length > 24 : !!value && ['object', 'function'].includes(typeof value)
  // What is handed to a function was there before it, and is no part of what comes of it.
  function plain(value) {
    if (!value || typeof value !== 'object' || known.has(value)) return
    known.set(value, null)
    if (typeof (Array.isArray(value) ? value[0] : 0) !== 'number' || !Array.isArray(value)) for (const one of Object.values(value)) plain(one)
  }
  function learn(value, call) {
    if (!holds(value) || known.has(value)) return
    known.set(value, call)
    if (typeof value !== 'object') return
    if (spoken(value) && !known.has(String(value))) known.set(String(value), { text: call })
    if (!Array.isArray(value)) within(value, call, 2)
  }
  function within(value, of, deep) {
    for (const [key, one] of Object.entries(value).slice(0, 40)) {
      if (!holds(one) || known.has(one)) continue
      known.set(one, { of, key })
      if (deep > 1 && typeof one === 'object') within(one, known.get(one), deep - 1)
    }
  }
  function follow(name, run) {
    const traced = (...args) => {
      args.forEach(plain)
      // A function that is handed over is written as what it gave.
      const call = { name, args }, value = run(...args.map(one => typeof one !== 'function' || known.has(one) ? one : (...given) => { const made = one(...given); closed.set(one, made); return made }))
      call.order = count++
      if (name === 'ink.floorPlan') return drafted(value, call)
      learn(value, call)
      return value
    }
    known.set(traced, { word: name })
    return traced
  }
  // A floor plan is made in steps, and they are told one after another.
  function drafted(draft, call) {
    call.steps = []
    return Object.fromEntries(Object.entries(draft).map(([name, run]) => [name, (...args) => {
      const value = run(...args)
      if (name !== 'finish') call.steps.push({ name, args })
      else learn(value, { on: call, name, args, order: count++ })
      return value
    }]))
  }
  const traced = Object.fromEntries(Object.entries(library).map(([space, what]) => [space, typeof what === 'function' ? follow(space, what)
    : Object.fromEntries(Object.entries(what).map(([name, one]) => [name, typeof one === 'function' ? follow(space + '.' + name, one) : one]))]))

  // A text that was put together from what some calls gave.
  function pieces(text, maker) {
    let found = [{ raw: text }]
    for (const one of [...known.keys()].filter(key => typeof key === 'string' && text.includes(key) && maker(key)).sort((a, b) => b.length - a.length)) {
      found = found.flatMap(({ raw, made }) => made ? [{ made }] : raw.split(one).flatMap((rest, i) => [...i ? [{ made: one }] : [], ...rest ? [{ raw: rest }] : []]))
    }
    return found
  }
  // Statements, and the text of each of some values after them. What is used more than once
  // has a name, which is not one of those that are taken.
  function program(values, taken = []) {
    const uses = new Map(), names = new Map(), used = new Set([...taken, ...Object.keys(library), 'enum', 'switch', 'with'])
    const origin = call => call.of ? origin(call.of) : call.text ?? call
    // What a call was given was made before it.
    let before = Infinity
    const maker = value => { const call = holds(value) ? known.get(value) : undefined; return call && (call.word || origin(call).order < before) ? call : undefined }
    const during = (call, run) => { const was = before; before = call.order; const made = run(); before = was; return made }
    function visit(value) {
      const call = maker(value)
      if (call?.word) return
      if (call) {
        const first = origin(call), seen = uses.get(first) ?? 0
        uses.set(first, seen + (call.of ? 2 : 1))
        if (seen) return
        if (first.on && !uses.has(first.on)) uses.set(first.on, 2)
        during(first, () => { for (const { args } of [first, ...first.on?.steps ?? []]) args.forEach(visit) })
      } else if (typeof value === 'function') {
        if (!closed.has(value)) closed.set(value, value())
        visit(closed.get(value))
      } else if (typeof value === 'string' && value.length > 24) pieces(value, maker).forEach(({ made }) => made && visit(made))
      else if (value && typeof value === 'object') {
        const seen = shapes.get(value) ?? 0
        shapes.set(value, seen + 1)
        if (!seen) Object.values(value).forEach(visit)
      }
    }
    shapes.clear()
    values.forEach(visit)
    function named(base) {
      let name = base
      for (let i = 2; used.has(name); i++) name = base + i
      used.add(name)
      return name
    }
    const path = call => call.of ? path(call.of) + (/^\d/.test(call.key) ? `[${call.key}]` : '.' + call.key) : names.get(call) ?? made(call)
    const made = ({ on, name, args, order = before }) => (on ? names.get(on) + '.' : '') + name + '(' + during({ order }, () => args.map(text).join(', ')) + ')'
    function text(value) { return write(value, say) }
    function say(value) {
      if (names.has(value)) return names.get(value)
      const call = maker(value)
      if (call) return call.word ?? (call.text ? `String(${path(call.text)})` : path(call))
      if (typeof value === 'function') { const body = text(closed.get(value)); return '() => ' + (body.startsWith('{') ? `(${body})` : body) }
      if (typeof value !== 'string' || value.length <= 24) return
      const list = pieces(value, maker)
      if (list.some(({ made }) => made)) return list.map(({ raw, made }) => raw === undefined ? say(made) : write(raw)).join(' + ')
    }
    // A list comes after all that is in it.
    const last = value => { const call = maker(value); return call ? origin(call).order ?? -1 : Array.isArray(value) ? Math.max(-1, ...value.map(last)) + 0.5 : -1 }
    const shared = [...[...uses].filter(([, seen]) => seen > 1).map(([call]) => ({ call, order: call.order })),
      ...[...shapes].filter(([value, seen]) => seen > 1 && Array.isArray(value)).map(([value]) => ({ value, order: last(value) }))].sort((a, b) => a.order - b.order)
    const statements = []
    for (const { call, value } of shared) {
      const line = call ? made(call) : text(value)
      if (value && line.length < 60) continue
      const name = named(value ? typeof value[0]?.[0] === 'number' ? 'points' : 'list' : words[call.name] ?? call.name.split('.').at(-1))
      names.set(call ?? value, name)
      statements.push(`const ${name} = ${line}`, ...(call?.steps ?? []).map(step => `${name}.${made(step)}`))
    }
    return { statements, texts: values.map(text) }
  }
  return { library: traced, program }
}

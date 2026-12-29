import { readFileSync } from 'node:fs'

export const reference = new URL('../docs/graphics.md', import.meta.url)

// Keep hand-written signatures and descriptions intact when source lines move.
export function refreshLinks(markdown) {
  const sources = new Map()
  const link = /\[`(\w+)\([^`]*\)`\]\((\.\.\/src\/\w+\/\w+\.mjs)(?:#L\d+)?\)/g
  return markdown.replace(link, (entry, name, file) => {
    if (!sources.has(file)) sources.set(file, readFileSync(new URL(file, reference), 'utf8').split('\n'))
    // Include floorPlan's methods, declared inside the factory.
    const declaration = new RegExp(`^(?:export |  )(?:const|function) ${name}\\b`)
    const line = sources.get(file).findIndex(source => declaration.test(source))
    if (line < 0) throw new Error(`Cannot find ${name} in ${file}`)
    return entry.replace(/(?:#L\d+)?\)$/, `#L${line + 1})`)
  })
}

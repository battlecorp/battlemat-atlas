import { CELL, floorPlan, outlines, sheet, wallPieces, pillar, altar, chest } from '@battlecorp/battlemat-atlas/ink'

const cols = 18, rows = 12
const draft = floorPlan(cols, rows)
draft.room('hall', 1, 'Hall', 'A', [[2, 2, 6, 8]], { stairs: [[2, 5, 2, 2, 'E']] })
draft.corridor('passage', [[8, 5, 2, 2]])
draft.round('vault', 2, 'Vault', 'A', 13, 6, 3)
draft.arch('v', 8, 5, 2)
draft.door('v', 10, 5, 2)

const plan = draft.finish(), shapes = outlines(plan)
const pieces = wallPieces(plan, shapes).map(({ id, kind, start, end }) => ({ id, kind, start, end }))
const doorId = pieces.find(piece => piece.kind === 'door').id
const furniture = () => ({
  over: pillar(4, 4) + pillar(6, 4) + pillar(4, 8) + pillar(6, 8) +
    altar(13.5, 5, 1, 2) + chest(12.5, 4),
})

export function draw(open, { grid = false, numbers = false, border = false, lighting } = {}) {
  const walls = open ? pieces.filter(piece => piece.id !== doorId) : pieces
  const svg = sheet({
    plan: open ? { ...plan, doors: [] } : plan, shapes, furniture,
    grid, numbers, border, lighting,
  })
  return { svg, width: cols * CELL, height: rows * CELL, walls, doorId }
}

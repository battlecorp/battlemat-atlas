import assert from 'node:assert/strict'
import test from 'node:test'
import { paint, rng } from '@battlecorp/battlemat-atlas'
import { floorPlan } from '@battlecorp/battlemat-atlas/paint'

test('overlapping rooms join into a single floor with walls at the map edges', () => {
  const plan = floorPlan(6, 4, [[0, 0, 4, 3], [3, 0, 3, 3]])
  assert.equal(plan.isFloor(3, 2), true)
  assert.equal(plan.isFloor(3, 3), false)
  assert.equal(plan.isFloor(-1, 0), false)
  const walls = plan.edges.map(({ start, end }) => [start.x, start.y, end.x, end.y])
  assert.deepEqual(new Set(walls), new Set([[0, 0, 6, 0], [0, 3, 6, 3], [0, 0, 0, 3], [6, 0, 6, 3]]))
})

test('a seed reproduces a woodland scene independently of other drawings', () => {
  function scene(seed) {
    const r = rng(seed)
    const body = paint.tree(2, 2, 1, r) + paint.boulder(5, 3, 0.8, r)
    return paint.fieldMap({ cols: 8, rows: 5, ground: 'grass', body, seed })
  }
  const original = scene(7)
  assert.ok(scene(8) !== original)
  assert.ok(scene(7) === original)
})

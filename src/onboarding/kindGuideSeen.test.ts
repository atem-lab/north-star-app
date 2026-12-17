import { describe, expect, it } from 'vitest'
import { lessonById, type GuideLesson } from './lessons'
import { seenIdOf } from './KindGuide'

// O2 (card types' review): a workspace's own type's row is shown in the kind guide, but never kept in the seen-state:
// its id is the workspace's (`ct-…`), not a lesson's, and every one marked would fill the 300 kept (seenMerge.ts).
describe("the kind guide's seen rows", () => {
  const rows = (lessonById('kind-guide') as GuideLesson).rows
  it("a lesson's row is kept as seen", () => {
    expect(seenIdOf(rows.find((r) => r.key === 'plane')!, rows)).toBe('kind-guide:plane')
  })
  it("a made type's row is not", () => {
    expect(seenIdOf({ key: 'ct-partner', label: 'Partner', v: 1, lines: ['a', 'b'], scene: '', where: 'plane' }, rows)).toBeNull()
  })
})

import { example, type GalleryCtx } from '../../../gallery/example'
import { P } from '../../../gallery/canvas'
import { screen, typeWhenThere } from '../../../gallery/screens'
import { openFinder } from './find'

// The finder's window, opened on the demo workspace and typed into (Finder.tsx draws it).
const find = (q?: string, then?: (c: GalleryCtx) => Promise<void> | void) => async (c: GalleryCtx) => {
  openFinder()
  if (!q) return
  // The window is a part (find.parts.ts): its code may still be coming.
  await typeWhenThere(c, q, 'input[aria-label="Find"]')
  if (then) {
    await c.wait(400)
    await then(c)
  }
}
const tab = (name: string) => (c: GalleryCtx) => c.click(`[aria-label="What to look through"] [data-value="${name}"]`)
const down = (n: number) => async (c: GalleryCtx) => {
  for (let i = 0; i < n; i++) c.key('ArrowDown', 'input[aria-label="Find"]')
}

export default example({
  name: 'FindModal',
  place: 'overlays/finder',
  file: 'src/views/workspace/find/FindModal.tsx',
  note: 'D-495: a slim head, kinds as tabs, the list by where things live, the preview filling the right side',
  states: {
    'nothing typed': screen({ then: find() }),
    'a page picked': {
      ...screen({ then: async (c) => (openFinder(), await c.wait(800), await down(9)(c)) }),
      note: 'nothing typed, a page beside the canvas picked: what is newest in it, as rows (Tasks: the open tasks due soonest)',
    },
    typed: { ...screen({ then: find('shelf') }), note: 'grouped by piece, Talk and notes; the preview close on the first match' },
    'a task picked': { ...screen({ then: find('shelf', down(5)) }) },
    'a note': { ...screen({ then: find('deck', tab('notes')) }), note: 'its words over its demo, `watch`' },
    'no match': screen({ then: find('zzz') }),
    'in a focus': screen({ focus: P.lunch, then: find('cook') }),
  },
})

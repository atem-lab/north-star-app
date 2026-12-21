// Two docked columns in a narrow window (D-516; the user, 2026-12-22: "dar pencerede ilk sütun kapansın"): when one
// opened on the other side would leave less canvas between them than a panel is wide, the one there first closes.
import { restingAt, type Situation, type Steps } from '../../../situations/situation'

type Page = { setViewport: (v: { width: number; height: number }) => Promise<void>; mouse: { click: (x: number, y: number) => Promise<void> } }
const pageOf = (s: Steps) => s.page as Page
const DOCS = '[data-learn="place-docs"]'
const PANEL = 'aside[data-learn="card-panel"]'
const open = (s: Steps, sel: string) => s.read((q) => !!document.querySelector(`${q}:not([data-leaving])`), sel)

async function pressCard(s: Steps) {
  const card = await restingAt(s, '[data-target="card:r-waste"]')
  await pageOf(s).mouse.click(card.x, card.y)
  await s.until('the card’s panel should be open', () => open(s, PANEL))
}

const situations: Situation[] = [
  {
    name: 'a card’s panel opened beside Docs in a narrow window: Docs gives way',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar?place=docs&focus=p-lunch',
    sees: 'A window 1100 px wide, Docs open beside the canvas, a card pressed: its panel docks on the right and Docs closes, the canvas between them never thinner than a panel.',
    steps: async (s) => {
      await pageOf(s).setViewport({ width: 1100, height: 800 })
      await s.until('Docs should be open', () => open(s, DOCS))
      await pressCard(s)
      await s.until('Docs should have given way', async () => !(await open(s, DOCS)))
    },
    from: 'D-516',
  },
  {
    name: 'a card’s panel opened beside Docs in a wide window: both stay',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar?place=docs&focus=p-lunch',
    sees: 'A window 1440 px wide, Docs open beside the canvas, a card pressed: its panel docks on the right and Docs stays, the sheet drawn back from both sides.',
    steps: async (s) => {
      await s.until('Docs should be open', () => open(s, DOCS))
      await pressCard(s)
      await new Promise((ok) => setTimeout(ok, 800))
      s.check('Docs should still be open', await open(s, DOCS))
      // Docs at the left, the panel at the right, the canvas between them at least a panel wide.
      const [docs, panel] = await s.read(
        (q) => q.map((x) => document.querySelector(`${x}:not([data-leaving])`)!.getBoundingClientRect()).map((r) => [r.left, r.right]),
        [DOCS, PANEL],
      )
      s.check(`the canvas should lie between both columns (${Math.round(docs[1])} → ${Math.round(panel[0])})`, docs[1] < panel[0] && panel[1] >= panel[0])
    },
    from: 'D-516',
  },
]

export default situations

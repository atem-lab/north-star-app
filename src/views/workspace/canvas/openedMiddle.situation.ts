// What you open comes to the middle (D-516, openedMiddle.ts) as a situation (D-472, docs/specs/situations.md): a card
// pressed while no panel is open travels one way to the middle of what is left beside its panel, never first the
// other way while the canvas draws back for the panel.
import type { Situation } from '../../../situations/situation'

type Mouse = { click: (x: number, y: number) => Promise<void> }
const mouseOf = (page: unknown) => (page as { mouse: Mouse }).mouse
// Left of the screen's middle in Lunch fitted: the panel's docking moves it left, the middle it goes to is right of it.
const CARD = '[data-target="card:r-waste"]'

const situations: Situation[] = [
  {
    name: 'a card pressed with no panel open goes straight to the middle',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: 'Lunch in focus, nothing docked, a card left of the middle pressed: its panel docks on the right and the card glides to the middle of what is left, one way, with no step back.',
    steps: async (s) => {
      await s.until('the card should be there to press', () => s.read((sel) => !!document.querySelector(sel), CARD))
      // The card of the plane in focus: the last one drawn (the canvas's picture has one too).
      const at = () =>
        s.read((sel) => {
          const r = [...document.querySelectorAll(sel)].pop()!.getBoundingClientRect()
          return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
        }, CARD)
      let was = await at()
      await s.until('the plane should come to rest', async () => {
        const now = await at()
        const still = now.x === was.x && now.y === was.y
        was = now
        return still
      })
      // Every frame from the press until it has long settled: where the card's middle is, read once the frame's scripts
      // have run (a frame read first sees the canvas's transition moved and the view not yet).
      const film = s.read(
        (sel) =>
          new Promise<number[]>((ok) => {
            const xs: number[] = []
            const t0 = performance.now()
            const frame = () => {
              const r = [...document.querySelectorAll(sel)].pop()?.getBoundingClientRect()
              if (r) xs.push(r.x + r.width / 2)
              if (performance.now() - t0 > 1400) ok(xs)
              else requestAnimationFrame(() => setTimeout(frame)) // kit-ok: run inside the page by the check, filming every frame; nothing of the app can be imported there
            }
            frame()
          }),
        CARD,
      )
      await mouseOf(s.page).click(was.x, was.y)
      const xs = await film
      await s.until('the card’s panel should be open', () => s.read(() => !!document.querySelector('aside[data-learn="card-panel"]')))
      const end = xs[xs.length - 1]
      // The way it has to go, and the most it ever went back against it.
      const way = Math.sign(end - xs[0])
      let back = 0
      let far = xs[0]
      for (const x of xs) {
        far = way > 0 ? Math.max(far, x) : Math.min(far, x)
        back = Math.max(back, Math.abs(x - far), way > 0 ? xs[0] - x : x - xs[0])
      }
      s.check(`the card should travel one way to the middle (from ${Math.round(xs[0])} to ${Math.round(end)}, ${Math.round(back)} px against it)`, back <= 2)
      const middle = await s.read(() => {
        const spine = document.querySelector('nav[aria-label="Workspace"]')!.getBoundingClientRect().right
        const panel = document.querySelector('aside[data-learn="card-panel"]')!.getBoundingClientRect().left
        return (spine + panel) / 2
      })
      s.check(`it should end in the middle of what is seen (${Math.round(end)} for ${Math.round(middle)})`, Math.abs(end - middle) <= 2)
    },
    from: 'D-516',
  },
]

export default situations

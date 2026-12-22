// The rest of docs/specs/flows.md's list: Escape down the chain for what else opens in a focus (a text, a setup, a
// piece beside, documents beside), Escape and Delete on the canvas, a card kept whole beside its panel, a place in the
// address (the real app: the demo doesn't keep it there), `0` and ⌥2.
import { EDGE, edgeFocus } from './seeds/edge.mjs'
import { LUNCH } from './seeds/lunch.mjs'

// A panel's or the focus's leaving, with room (as focus-escape.flow.mjs).
const LEAVE = 1500
const OPEN = 800

const inFocus = (s) => s.focused && s.columns.length === 0
const left = (s) => !s.focused && s.columns.length === 0 && s.sheetRight === 0
const escape = async (f, what, ok, ms = LEAVE) => {
  await f.key('Escape')
  await f.tick(ms)
  await f.expect(what, ok)
}
const leaves = (f) => escape(f, 'left focus', left)
const view = (f) => f.read(() => window.__demoStores.useCanvasView.getState())
// A press on the last button whose words are `text`, written or, an icon's, said (a piece's spine, D-500).
const pressWord = async (f, text, within = '') => {
  const all = await f.page.$$(`${within} button`)
  const hits = []
  for (const b of all) if ((await b.evaluate((el) => el.getAttribute('aria-label') || el.textContent.trim())) === text) hits.push(b)
  // Not on a short spine: in its `⋯` (O2, D-500), its row named by the tool's key.
  if (!hits.length && (await f.count(`${within} button[aria-label="more"]`))) {
    await f.click(`${within} button[aria-label="more"]`)
    await f.tick(300)
    if (await f.count(`[data-key="${text}"]`)) return void (await f.click(`[data-key="${text}"]`), await f.tick(0))
  }
  if (!hits.length) throw new Error(`no button says ${text}`)
  await hits[hits.length - 1].click()
  await f.tick(0)
}
// The last element `selector` finds, its box on the screen.
const box = (f, selector) =>
  f.read((s) => {
    const r = [...document.querySelectorAll(s)].pop()?.getBoundingClientRect()
    return r ? { x: r.left, y: r.top, r: r.right, b: r.bottom } : null
  }, selector)
// The documents beside 07 Research: each reader is labelled with its document's title.
const INTERVIEWS = 'Interviews: Kreuzberg offices'
const PILOT = 'Pilot, week one: 31 pre-orders'
const readers = (f) => f.read((titles) => titles.filter((t) => [...document.querySelectorAll('[aria-label]')].some((el) => el.getAttribute('aria-label').startsWith(t) && el.tagName === 'DIV')), [INTERVIEWS, PILOT])

export default [
  {
    name: '1.6 a text selected: Escape lets go of it, the next leaves focus',
    stage: 'plane-focus-label',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      await f.click('[data-target="label:l-note"]')
      await f.tick(OPEN)
      if ((await view(f)).labelSelected !== 'l-note') throw new Error('the text was not selected')
      await escape(f, 'still in focus', inFocus, 300)
      if ((await view(f)).labelSelected) throw new Error('Escape kept the text selected')
      await leaves(f)
    },
  },
  {
    name: "1.7 a table's setup: Escape closes it, focus stays; the next leaves focus",
    stage: 'table-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      await pressWord(f, 'setup')
      await f.tick(OPEN)
      if (!(await f.count('[data-learn="setup"]'))) throw new Error('`setup` opened no setup')
      await escape(f, 'still in focus', inFocus, LEAVE)
      if (await f.count('[data-learn="setup"]')) throw new Error('the setup is still open after Escape')
      await leaves(f)
    },
  },
  {
    name: "1.8 a table beside the plane: Escape closes the dock's drawer, then the pane, then the focus",
    stage: 'plane-beside',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      // The dock's `linked · 1`, then the table's `⇆` in its drawer.
      await f.read(() => [...document.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') || b.textContent.trim()).startsWith('linked')).pop()?.click())
      await f.tick(OPEN)
      await f.click('button[title="open it beside the plane"]')
      await f.tick(OPEN)
      const beside = () => f.read(() => window.__demo.route.includes('beside='))
      if (!(await beside())) throw new Error('nothing opened beside the plane')
      // The drawer stays open over the dock (its `⇆` now `close it`): it opened last, so it closes first.
      const drawer = () => f.count('button[title="close it"]')
      if (!(await drawer())) throw new Error("the dock's drawer closed by itself")
      await escape(f, 'still in focus', inFocus, 300)
      if (await drawer()) throw new Error("the dock's drawer is still open after Escape")
      if (!(await beside())) throw new Error('Escape closed the table beside before the drawer')
      await escape(f, 'still in focus', inFocus)
      if (await beside()) throw new Error('the table is still beside after Escape')
      await leaves(f)
    },
  },
  {
    name: '1.9 two documents beside their list: Escape closes the last, then the other, then focus',
    stage: 'docs-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      await f.click('[data-target="doc:doc-interviews"]')
      await f.tick(OPEN)
      if ((await readers(f)).join() !== INTERVIEWS) throw new Error(`the first reader: ${await readers(f)}`)
      // The second next to it: its row's right-click, `open next to the others`.
      const row = (await f.page.$$('[data-target="doc:doc-pilot"]')).pop()
      const b = await row.boundingBox()
      await f.page.mouse.click(b.x + b.width / 3, b.y + b.height / 2, { button: 'right' })
      await f.tick(300)
      await f.click('[role=menu] [data-key="alongside"]')
      await f.tick(OPEN)
      if ((await readers(f)).length !== 2) throw new Error(`two readers expected: ${await readers(f)}`)
      await escape(f, 'still in focus', inFocus)
      if ((await readers(f)).join() !== INTERVIEWS) throw new Error(`Escape didn't close the last opened: ${await readers(f)}`)
      await escape(f, 'still in focus', inFocus)
      if ((await readers(f)).length) throw new Error(`a reader is still open: ${await readers(f)}`)
      await leaves(f)
    },
  },
  {
    name: '1.14 on the canvas: Escape lets go of a plane, the next does nothing',
    stage: 'canvas',
    async run(f) {
      // Out of edit mode a press on a plane pans (D-186): its spine's `edit` is what selects it (D-500).
      await f.click('[data-target="plane:p-lunch"]')
      await f.tick(OPEN)
      await pressWord(f, 'edit', '[data-target="plane:p-lunch"]')
      await f.tick(OPEN)
      await f.read(() => document.activeElement?.blur())
      if ((await view(f)).selected !== 'p-lunch') throw new Error('the plane was not selected')
      const before = await f.read(() => ({ route: window.__demo.route, cam: JSON.stringify(window.__demoStores.useCanvasView.getState().cams) }))
      await escape(f, 'nothing opened', (s) => !s.focused && s.columns.length === 0 && !s.place, 300)
      if ((await view(f)).selected) throw new Error('Escape kept the plane selected')
      await escape(f, 'nothing opened', (s) => !s.focused && s.columns.length === 0 && !s.place, 300)
      const after = await f.read(() => ({ route: window.__demo.route, cam: JSON.stringify(window.__demoStores.useCanvasView.getState().cams) }))
      if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error(`something moved: ${JSON.stringify({ before, after })}`)
      if (!(await f.count('[data-target="plane:p-lunch"]'))) throw new Error('the plane is gone')
    },
  },
  {
    name: '1.15 edit mode, Delete on a plane: the hazard confirm; Escape closes it, nothing deleted, the plane selected',
    stage: 'canvas',
    async run(f) {
      await f.click('[data-target="plane:p-lunch"]')
      await f.tick(OPEN)
      await pressWord(f, 'edit', '[data-target="plane:p-lunch"]')
      await f.tick(OPEN)
      const v = await view(f)
      if (v.selected !== 'p-lunch' || !v.editing.includes('p-lunch')) throw new Error(`not in edit mode: ${JSON.stringify({ selected: v.selected, editing: v.editing })}`)
      const refused = await f.read(() => window.__demo.refused)
      // The keyboard back on the canvas (not on the `edit` button just pressed).
      await f.read(() => document.activeElement?.blur())
      await f.key('Delete')
      await f.tick(OPEN)
      if (!(await f.count('[role=alertdialog]'))) throw new Error('Delete opened no confirm')
      await f.key('Escape')
      await f.tick(LEAVE)
      if (await f.count('[role=alertdialog]')) throw new Error('the confirm is still open after Escape')
      if ((await view(f)).confirming) throw new Error('still confirming')
      if ((await f.read(() => window.__demo.refused)) !== refused) throw new Error('a write was tried')
      if (!(await f.count('[data-target="plane:p-lunch"]'))) throw new Error('the plane is gone')
      if ((await view(f)).selected !== 'p-lunch') throw new Error('the plane is no longer selected')
    },
  },
  // On a stage and in the app: the view moves for the panel by the router's address (CardPanel), the same in both.
  ...[
    { ground: 'on a stage', stage: 'plane-edge', id: () => 'r-greasy', cam: () => window.__demoStores.useCanvasView.getState().planeCam },
    { ground: 'in the app', seed: EDGE, open: edgeFocus, id: (f) => f.ids.cards['Lunch is greasy and dear'], cam: () => window.__flow.stores.useCanvasView.getState().planeCam },
  ].map(({ ground, id: idOf, cam: camIn, ...where }) => ({
    name: `2.4 a card at the plane's right edge stays whole beside its panel; closed, the view back (${ground})`,
    ...where,
    async run(f) {
      const id = idOf(f)
      const CARD = `[data-target="card:${id}"]`
      const cam = () => f.read(camIn)
      await f.until('the card is drawn', async () => (await f.count(CARD)) > 0)
      const before = await cam()
      // Covered by where the panel will be, to start with: else the flow proves nothing.
      const startsUnder = await f.read((sel) => [...document.querySelectorAll(sel)].pop().getBoundingClientRect().right > innerWidth - 400, CARD)
      if (!startsUnder) throw new Error("the card doesn't start where the panel would cover it")
      await f.click(CARD)
      await f.tick(LEAVE)
      await f.until("the card's panel opened", (s) => s.cardSelected === id && s.columns.length === 1 && s.sheetRight > 0)
      await f.tick(LEAVE)
      // What's seen: the screen left of where the sheet has drawn back to.
      const { card, edge } = await f.read((sel) => {
        const s = document.querySelector('[data-sheet]')
        const r = [...document.querySelectorAll(sel)].pop().getBoundingClientRect()
        return { card: { x: r.left, r: r.right }, edge: innerWidth - (parseFloat(getComputedStyle(s).getPropertyValue('--sheet-x1')) || 0) }
      }, CARD)
      if (!(card.x >= 0 && card.r <= edge)) throw new Error(`the card isn't whole beside the panel: ${JSON.stringify({ card, edge })}`)
      // The pointer off the card and the plane, on the spine's North Star: resting on a thing with a lesson shows its
      // chip beside it, which hears Escape first (D-495).
      const off = await f.read(() => {
        const r = document.querySelector('nav[aria-label="Workspace"] a')?.getBoundingClientRect()
        return r ? [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)] : [2, 2]
      })
      await f.page.mouse.move(off[0], off[1])
      await f.tick(400)
      await f.key('Escape')
      await f.tick(LEAVE)
      await f.until('the panel left, still in focus', (s) => s.focused && !s.cardSelected && s.columns.length === 0 && s.sheetRight === 0)
      await f.tick(LEAVE)
      const back = await cam()
      if (Math.abs(back.ox - before.ox) > 1 || Math.abs(back.oy - before.oy) > 1 || back.zoom !== before.zoom) throw new Error(`the view isn't back: ${JSON.stringify({ before, back })}`)
    },
  })),
  {
    name: '2.8 Talk from the HUD is in the address; closed, it is gone',
    seed: LUNCH,
    async run(f) {
      const place = () => f.read(() => new URLSearchParams(location.search).get('place'))
      if (await place()) throw new Error('a place in the address to start with')
      await f.click('button[aria-label="Talk"]')
      await f.until('Talk in the address', async (s) => s.place === 'talk' && (await place()) === 'talk')
      await f.click('button[aria-label="Close Talk"]')
      await f.until('gone from the address', async (s) => !s.place && !(await place()) && s.columns.length === 0)
    },
  },
  {
    name: '5.1 0 fits: every plane in view after a pan',
    stage: 'canvas',
    async run(f) {
      // Out of edit mode a press on a plane is the canvas's (D-186): dragged far to the right, the planes go off the
      // screen (to the right: away from the spine, D-496).
      const p = await box(f, '[data-target="plane:p-lunch"]')
      const at = [(p.x + p.r) / 2, (p.y + p.b) / 2]
      await f.page.mouse.move(at[0], at[1])
      await f.page.mouse.down()
      for (let i = 1; i <= 10; i++) {
        await f.page.mouse.move(at[0] + i * 60, at[1] + i * 20)
        await f.tick(16)
      }
      await f.page.mouse.up()
      await f.tick(OPEN)
      const inView = () =>
        f.read(() =>
          [...document.querySelectorAll('[data-target^="plane:"]')].map((el) => {
            const r = el.getBoundingClientRect()
            return { id: el.dataset.target, whole: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }
          }),
        )
      const panned = await inView()
      if (!panned.some((p) => !p.whole)) throw new Error(`the pan left every piece in view: ${JSON.stringify(panned)}`)
      // The mouse off the pieces (a piece pointed at shows its console, not what this is about).
      await f.page.mouse.move(5, (await f.read(() => innerHeight)) - 5)
      await f.key('0')
      await f.tick(LEAVE)
      const fitted = await inView()
      const planes = fitted.filter((p) => ['plane:p-lunch', 'plane:p-product'].includes(p.id))
      if (planes.length !== 2 || !planes.every((p) => p.whole)) throw new Error(`a plane isn't in view after 0: ${JSON.stringify(fitted)}`)
    },
  },
  {
    name: '5.5 ⌥2 shows the second canvas, with a camera of its own',
    stage: 'two-canvases',
    async run(f) {
      if (!(await f.count('[data-target="plane:p-lunch"]'))) throw new Error('Main not shown to start with')
      const main = JSON.stringify((await view(f)).cams.pazar)
      await f.page.keyboard.down('Alt')
      await f.page.keyboard.press('Digit2')
      await f.page.keyboard.up('Alt')
      await f.tick(LEAVE)
      await f.expect('on Launch week', (s) => s.route.includes('canvas=c-launch'))
      const shown = await f.read(() => [...document.querySelectorAll('[data-target^="plane:"]')].map((el) => el.dataset.target))
      if (shown.includes('plane:p-lunch') || !shown.includes('plane:k-launch')) throw new Error(`not Launch week's pieces: ${shown}`)
      const cams = (await view(f)).cams
      const kept = Object.entries(cams).find(([k]) => k.startsWith('pazar '))
      if (!kept || JSON.stringify(kept[1]) !== main) throw new Error(`Main's camera not put away: ${JSON.stringify({ main, cams })}`)
    },
  },
]

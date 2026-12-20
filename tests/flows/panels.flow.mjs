// Docked columns and the sheet (D-219, D-387, D-395, D-412; docs/specs/flows.md §2, §5). Every column, a card's panel
// on the right or a place (Talk, Tasks, Docs) on the left, makes the main screen draw back from it; a column that never
// leaves, or a sheet that never comes back, breaks the layout for everything after it. And a key pressed in a panel or
// a field is theirs: it never opens a place, fits the plane or deletes the card under the panel.
const CARD = '[data-target="card:r-greasy"]'
// A column's leaving (the sheet back over it, DUR.slow) and the focus's (700 ms), with room.
const LEAVE = 1500
const OPEN = 800

// How far the sheet's left and right edges are from the window's: a column's reach on its side, 0 with none; on the
// left the spine's width with none (D-496: the spine is a rail that is always there), `spine`.
const sheet = (f) =>
  f.read(() => {
    const s = document.querySelector('[data-sheet]')
    const v = (n) => (s ? parseFloat(getComputedStyle(s).getPropertyValue(n)) || 0 : 0)
    const spine = document.querySelector('nav[aria-label="Workspace"]')?.getBoundingClientRect().width ?? 0
    return { x0: v('--sheet-x0'), x1: v('--sheet-x1'), spine: Math.round(spine) }
  })
const sheetHome = async (f, what) => {
  const s = await sheet(f)
  if (s.x0 !== s.spine || s.x1 !== 0) throw new Error(`${what}: the sheet is still drawn back ${JSON.stringify(s)}`)
}
// A press on the last button whose words are `text` (the focus dock's `unfocus` has no label of its own).
const pressWord = async (f, text) => {
  const all = await f.page.$$('button')
  const hits = []
  for (const b of all) if ((await b.evaluate((el) => el.textContent.trim())) === text) hits.push(b)
  if (!hits.length) throw new Error(`no button says ${text}`)
  await hits[hits.length - 1].click()
  await f.tick(0)
}
// Focus put on `selector` (the last one) as a click or Tab would leave it.
const focusOn = (f, selector) =>
  f.read((s) => {
    const all = document.querySelectorAll(s)
    all[all.length - 1].focus()
    return document.activeElement === all[all.length - 1]
  }, selector)

const inFocus = (s) => s.focused && s.columns.length === 0 && s.sheetRight === 0
const panelOpen = (s) => s.cardSelected === 'r-greasy' && s.columns.length === 1 && !s.columns[0].endsWith('(leaving)') && s.sheetRight > 0
const openCard = async (f) => {
  await f.expect('starts in focus', inFocus)
  await f.click(CARD)
  await f.tick(OPEN)
  await f.expect("the card's panel opened", panelOpen)
}
const closedInFocus = (s) => s.focused && !s.cardSelected && s.columns.length === 0 && s.sheetRight === 0

// A place's column on the left: its HUD button, its name on the column, its close.
const PLACES = [
  { place: 'talk', button: 'button[aria-label="Talk"]', column: 'Talk', close: 'button[aria-label="Close Talk"]' },
  { place: 'tasks', button: 'button[data-learn="tasks"]', column: 'Tasks', close: 'button[aria-label="Close Tasks"]' },
  { place: 'docs', button: 'button[data-learn="docs"]', column: 'Docs', close: 'button[aria-label="Close Docs"]' },
]

export default [
  {
    name: "2.1 a card's panel closed by its ×",
    stage: 'plane-focus',
    async run(f) {
      await openCard(f)
      await f.click('aside[role=dialog] button[aria-label="close"]')
      await f.tick(LEAVE)
      await f.expect('the panel left, the card let go, still in focus', closedInFocus)
      await sheetHome(f, 'after the panel')
    },
  },
  {
    name: "2.2 a card's panel closed by a click on the empty plane",
    stage: 'plane-focus',
    async run(f) {
      await openCard(f)
      // Over the top cards, well clear of them, in the middle of what's left of the screen between the spine and the
      // panel (D-496: a narrow window has little room beside both).
      const at = await f.read(() => {
        const all = document.querySelectorAll('[data-target="card:c-office"]')
        const r = all[all.length - 1].getBoundingClientRect()
        const left = document.querySelector('nav[aria-label="Workspace"]')?.getBoundingClientRect().right ?? 0
        const right = document.querySelector('aside[data-learn="card-panel"]')?.getBoundingClientRect().left ?? innerWidth
        return [Math.round((left + right) / 2), Math.round(r.top - 40)]
      })
      const hit = await f.read(([x, y]) => !document.elementFromPoint(x, y)?.closest('[data-target], aside, button'), at)
      if (!hit) throw new Error(`the spot clicked isn't empty plane: ${at}`)
      await f.page.mouse.click(at[0], at[1])
      await f.tick(LEAVE)
      await f.expect('the panel left, the card let go, still in focus', closedInFocus)
      await sheetHome(f, 'after the panel')
    },
  },
  {
    name: "2.2b a card opened comes to the middle, what it's tied to lit; closed, the view is where it was (D-516)",
    stage: 'plane-focus',
    async run(f) {
      // The card's middle, the middle of what's seen between the docked columns, and which cards stay lit.
      const at = () =>
        f.read((s) => {
          const all = document.querySelectorAll(s)
          const r = all[all.length - 1].getBoundingClientRect()
          const left = document.querySelector('nav[aria-label="Workspace"]')?.getBoundingClientRect().right ?? 0
          const right = document.querySelector('aside[data-learn="card-panel"]')?.getBoundingClientRect().left ?? innerWidth
          return { x: r.x + r.width / 2, y: r.y + r.height / 2, mid: [(left + right) / 2, innerHeight / 2], tied: document.querySelectorAll('[data-opened] [data-tied]').length, all: document.querySelectorAll('[data-opened] [data-target^="card:"]').length }
        }, CARD)
      const was = await at()
      await openCard(f)
      await f.tick(OPEN)
      const open = await at()
      if (Math.hypot(open.x - open.mid[0], open.y - open.mid[1]) > 3) throw new Error(`it isn't in the middle: ${JSON.stringify(open)}`)
      if (!(open.tied > 1 && open.tied <= open.all)) throw new Error(`what it's tied to isn't lit: ${JSON.stringify(open)}`)
      await f.key('Escape')
      await f.tick(LEAVE)
      const back = await at()
      if (Math.hypot(back.x - was.x, back.y - was.y) > 2 || back.all) throw new Error(`the view isn't as it was: ${JSON.stringify({ was, back })}`)
    },
  },
  {
    name: '2.3 open, Escape, open again at once: one column, staying',
    stage: 'plane-focus',
    async run(f) {
      await openCard(f)
      await f.key('Escape')
      await f.tick(60)
      await f.click(CARD)
      await f.tick(OPEN)
      await f.expect('one panel, not leaving, the sheet drawn back', panelOpen)
      await f.tick(LEAVE)
      await f.expect('and it stays', panelOpen)
    },
  },
  {
    name: '2.5 Talk, Tasks and Docs from the HUD, one column at a time, each closed',
    stage: 'plane-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      for (const p of PLACES) {
        await f.click(p.button)
        await f.tick(OPEN)
        await f.expect(`${p.column} opened alone`, (s) => s.place === p.place && s.columns.length === 1 && s.columns[0] === p.column)
        const open = await sheet(f)
        if (!(open.x0 > 0)) throw new Error(`${p.column}: the sheet didn't draw back on the left ${JSON.stringify(open)}`)
        await f.click(p.close)
        await f.tick(LEAVE)
        await f.expect(`${p.column} closed`, (s) => !s.place && s.columns.length === 0 && s.focused)
        await sheetHome(f, `after ${p.column}`)
      }
      // One straight after another: the one before gives way.
      await f.click(PLACES[1].button)
      await f.tick(OPEN)
      await f.click(PLACES[2].button)
      await f.tick(LEAVE)
      await f.expect('Docs in place of Tasks', (s) => s.place === 'docs' && s.columns.length === 1 && s.columns[0] === 'Docs')
    },
  },
  {
    name: "2.6 Tasks and a card's panel together, each closed",
    stage: 'plane-focus',
    async run(f) {
      await f.click(PLACES[1].button)
      await f.tick(OPEN)
      // With a column on the left only, the sheet's right edge is the window's.
      const alone = await sheet(f)
      await f.click(CARD)
      await f.tick(OPEN)
      await f.expect('both columns', (s) => s.place === 'tasks' && s.cardSelected === 'r-greasy' && s.columns.length === 2 && s.columns.every((c) => !c.endsWith('(leaving)')))
      const both = await sheet(f)
      if (!(both.x0 === alone.x0 && both.x1 > alone.x1)) throw new Error(`the sheet isn't drawn back from both sides ${JSON.stringify(both)}`)
      await f.click('aside[role=dialog] button[aria-label="close"]')
      await f.tick(LEAVE)
      await f.expect("the card's panel gone, Tasks still there", (s) => !s.cardSelected && s.place === 'tasks' && s.columns.length === 1 && s.columns[0] === 'Tasks')
      const back = await sheet(f)
      if (back.x0 !== alone.x0 || back.x1 !== alone.x1) throw new Error(`the sheet isn't back to Tasks' alone ${JSON.stringify({ alone, back })}`)
      await f.click(PLACES[1].close)
      await f.tick(LEAVE)
      await f.expect('Tasks gone too, still in focus', (s) => !s.place && s.columns.length === 0 && s.focused)
      await sheetHome(f, 'after both')
    },
  },
  {
    name: "2.13 Docs' edge dragged: past the middle of the window it's the page, its own edge dragged back it's beside the canvas",
    stage: 'plane-focus',
    async run(f) {
      await f.click('button[aria-label^="Docs"]')
      await f.tick(OPEN)
      const page = () => f.read(() => !!document.querySelector('section[role=dialog][aria-label="Docs"]'))
      const line = (label) => f.read((l) => { const r = document.querySelector(`[role=separator][aria-label="${l}"]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, window.innerWidth] }, label)
      const drag = async (label, to) => {
        const [x, y, W] = await line(label)
        await f.page.mouse.move(x, y)
        await f.page.mouse.down()
        await f.page.mouse.move(W * to, y, { steps: 4 })
        await f.page.mouse.up()
        await f.tick(OPEN)
      }
      await drag("Docs's width", 0.45)
      if (await page()) throw new Error('let go before the middle it became the page')
      await drag("Docs's width", 0.7)
      if (!(await page())) throw new Error('let go past the middle it is not the page')
      await f.expect('its column gone', (s) => s.place === 'docs' && s.columns.length === 0)
      await drag('Docs, the whole window', 0.8)
      if (!(await page())) throw new Error('let go still past the middle it left the page')
      await drag('Docs, the whole window', 0.3)
      if (await page()) throw new Error("dragged back before the middle it's still the page")
      await f.expect('beside the canvas again', (s) => s.place === 'docs' && s.columns.length === 1)
    },
  },
  {
    name: '2.7 Docs as the page, then beside the canvas again: the focus kept',
    stage: 'plane-focus',
    async run(f) {
      await f.click(PLACES[2].button)
      await f.tick(OPEN)
      await f.click('button[aria-label="full"]')
      await f.tick(OPEN)
      const page = () => f.read(() => !!document.querySelector('section[role=dialog][aria-label="Docs"]'))
      if (!(await page())) throw new Error('Docs is not the page')
      await f.expect('Docs the page, its column gone, the plane still in focus underneath', (s) => s.place === 'docs' && s.columns.length === 0 && s.focused)
      await f.click('button[aria-label="beside the canvas"]')
      await f.tick(LEAVE)
      if (await page()) throw new Error('Docs is still the page')
      await f.expect('Docs a column again, still in focus', (s) => s.place === 'docs' && s.columns.length === 1 && s.columns[0] === 'Docs' && s.focused)
      // Escape on the page steps back beside the canvas first (D-457), the place still open.
      await f.click('button[aria-label="full"]')
      await f.tick(LEAVE)
      await f.key('Escape')
      await f.tick(LEAVE)
      if (await page()) throw new Error('Escape left Docs the page')
      await f.expect('Escape put Docs back beside the canvas, still in focus', (s) => s.place === 'docs' && s.columns.length === 1 && s.focused)
      await f.click(PLACES[2].close)
      await f.tick(LEAVE)
      await f.expect('back in focus, nothing docked', inFocus)
      if (!(await f.count(CARD))) throw new Error("the plane's cards aren't drawn")
    },
  },
  {
    name: '2.14 Escape twice while Docs is still on its way to being the page: closed, the focus kept; the arrows keep the keyboard',
    stage: 'plane-focus',
    async run(f) {
      const page = () => f.read(() => !!document.querySelector('section[role=dialog][aria-label="Docs"]'))
      const held = () => f.read(() => document.activeElement?.getAttribute('aria-label'))
      await f.click(PLACES[2].button)
      await f.tick(OPEN)
      await f.click('button[aria-label="full"]')
      await f.tick(120)
      if ((await held()) !== 'beside the canvas') throw new Error(`the keyboard is on ${await held()}, not on the page's arrows`)
      await f.key('Escape')
      await f.tick(120)
      if ((await held()) !== 'full') throw new Error(`the keyboard is on ${await held()}, not on the column's arrows`)
      await f.key('Escape')
      await f.tick(LEAVE)
      if (await page()) throw new Error('Docs is still the page')
      await f.expect('back in focus, nothing docked', inFocus)
    },
  },
  {
    name: '2.15 from Talk as the page straight to Tasks as the page: nothing left travelling, the canvas hidden under it',
    stage: 'plane-focus',
    async run(f) {
      await f.click(PLACES[0].button)
      await f.tick(OPEN)
      await f.click('button[aria-label="full"]')
      await f.tick(LEAVE)
      await f.click(PLACES[1].button)
      await f.tick(LEAVE)
      const at = await f.read(() => ({ page: !!document.querySelector('section[role=dialog][aria-label="Tasks"]'), moving: document.documentElement.hasAttribute('data-place-moving'), clip: document.querySelector('section[role=dialog]')?.style.clipPath }))
      if (!at.page || at.moving || at.clip) throw new Error(`the page is still travelling: ${JSON.stringify(at)}`)
    },
  },
  {
    name: "2.9 unfocus with a card's panel open: the panel goes with the focus",
    stage: 'plane-focus',
    async run(f) {
      await openCard(f)
      await pressWord(f, 'unfocus')
      await f.tick(LEAVE)
      await f.expect('out of focus, no column, the sheet home', (s) => !s.focused && !s.cardSelected && s.columns.length === 0 && s.sheetRight === 0)
      await sheetHome(f, 'after unfocus')
    },
  },
  {
    name: '5.2 t opens Tasks in focus, but not while typing in a field',
    stage: 'plane-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      await f.key('t')
      await f.tick(OPEN)
      await f.expect('Tasks opened', (s) => s.place === 'tasks' && s.columns.length === 1 && s.columns[0] === 'Tasks')
      await f.key('t')
      await f.tick(LEAVE)
      await f.expect('t again closes it', (s) => !s.place && s.columns.length === 0)
      // Docs' find field: a place's own field, typed in.
      await f.click(PLACES[2].button)
      await f.tick(OPEN)
      await f.until("Docs' list is here (its code comes as it's opened, D-458)", async () => (await f.count('aside[role=dialog][aria-label="Docs"] input')) > 0)
      if (!(await focusOn(f, 'aside[role=dialog][aria-label="Docs"] input'))) throw new Error("Docs' find field took no focus")
      await f.key('t')
      await f.tick(OPEN)
      await f.expect('typing t stays in the field: Docs still open, Tasks not', (s) => s.place === 'docs' && s.columns.length === 1 && s.columns[0] === 'Docs')
      const typed = await f.read(() => document.activeElement?.value)
      if (typed !== 't') throw new Error(`the field didn't get the t: ${JSON.stringify(typed)}`)
    },
  },
  {
    name: "5.3 t, 0 and c typed in a card's notes are the field's",
    stage: 'plane-focus',
    async run(f) {
      await openCard(f)
      const NOTES = 'aside[role=dialog] textarea[aria-label="Notes"]'
      // No notes yet (D-516): `+ note` in the Add row opens the field with the keyboard in it.
      await pressWord(f, "+ note")
      await f.tick(300)
      await f.click(NOTES)
      const before = await f.read(() => ({ cam: JSON.stringify(window.__demoStores.useCanvasView.getState().planeCam ?? null), pins: window.__demoStores.useThreadView.getState().show }))
      for (const k of ['t', '0', 'c']) await f.key(k)
      await f.tick(OPEN)
      await f.expect('nothing opened, the panel stays', (s) => panelOpen(s) && !s.place && s.focused)
      const after = await f.read(() => ({ cam: JSON.stringify(window.__demoStores.useCanvasView.getState().planeCam ?? null), pins: window.__demoStores.useThreadView.getState().show }))
      if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error(`something moved or showed: ${JSON.stringify({ before, after })}`)
      const typed = await f.read((s) => [...document.querySelectorAll(s)].pop().value, NOTES)
      if (!typed.endsWith('t0c')) throw new Error(`the notes didn't get the keys: ${JSON.stringify(typed)}`)
    },
  },
  {
    name: "5.4 Delete in a card's panel leaves the card alone",
    stage: 'plane-focus',
    async run(f) {
      await openCard(f)
      const refused = await f.read(() => window.__demo.refused)
      // A button in the panel holding the keyboard (not a field: a field's Delete is the field's anyway).
      if (!(await focusOn(f, 'aside[role=dialog] button[aria-label="close"]'))) throw new Error("the panel's button took no focus")
      await f.key('Delete')
      await f.tick(OPEN)
      // The canvas's Delete lets go of the card before it deletes it (and the demo refuses the write): still selected
      // means it never tried.
      await f.expect('the card still selected, its panel open', panelOpen)
      if ((await f.read(() => window.__demo.refused)) !== refused) throw new Error('a write was tried')
      if (!(await f.count(CARD))) throw new Error('the card is gone')
      // The same key with the plane holding the keyboard does go for the card: what the check above would miss.
      await f.read(() => document.activeElement?.blur())
      await f.key('Delete')
      await f.tick(OPEN)
      await f.expect('on the plane, Delete goes for the selected card', (s) => !s.cardSelected)
    },
  },
]

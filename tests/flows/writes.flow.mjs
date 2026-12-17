// What writes, then undoes (D-046; docs/specs/flows.md §4.2–4.6) in the real app, on the situations' stage (Firebase in memory): a card made and
// named, one dropped while naming, a card dragged, a plane deleted through the hazard confirm, a task moved across a
// deck's columns. Each is one undo step and ⌘Z puts it back. The writes go to Firestore and back through its
// listeners, so the flow waits for each to land (`f.until`).
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'
import { DECK, deckFocus } from './seeds/deck.mjs'

const PLUS = '[aria-label="Add to the plane"]'
const card = (id) => `[data-target="card:${id}"]`
// The cards drawn, each once (dev draws some twice).
const cardsShown = (f) => f.read(() => [...new Set([...document.querySelectorAll('[data-target^="card:"]')].map((e) => e.dataset.target.slice(5)))])
const steps = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
const box = (f, sel) =>
  f.read((s) => {
    const all = document.querySelectorAll(s)
    const r = all[all.length - 1]?.getBoundingClientRect()
    return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null
  }, sel)
const undo = async (f) => {
  await f.page.keyboard.down('Meta')
  await f.page.keyboard.press('z')
  await f.page.keyboard.up('Meta')
}
// A press held on `from` and let go `by` px further, in steps (a drag starts past DRAG_PX).
const drag = async (f, from, by) => {
  const x = from.x + from.w / 2
  const y = from.y + from.h / 2
  await f.page.mouse.move(x, y)
  await f.page.mouse.down()
  for (let i = 1; i <= 10; i++) {
    await f.page.mouse.move(x + (by[0] * i) / 10, y + (by[1] * i) / 10)
    await f.tick(30)
  }
  await f.page.mouse.up()
  await f.tick(0)
}
const seeded = (f) => {
  if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
}

// `+` in focus, then a card type: a new card at the view's middle, its panel open with the title field typed in.
const startProblem = async (f) => {
  await f.click(PLUS)
  // The menu comes cell by cell (Appear): pressed once it's there, as a person would.
  await f.tick(400)
  await f.click('[data-learn="plus-menu"] [data-key="problem"]')
  const before = LUNCH.problems.length + LUNCH.customers.length + LUNCH.ideas.length
  const s = await f.until('a card was made, its panel open', async (s) => s.cardSelected && s.columns.length === 1 && (await cardsShown(f)).length === before + 1)
  await f.until('its title field has the keyboard', () => f.read(() => document.activeElement?.getAttribute('aria-label') === 'Title'))
  return s.cardSelected
}

export default [
  {
    name: '4.2 + → problem, a title, Enter: one card with that title, one undo step that ⌘Z takes away',
    seed: LUNCH,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const was = await steps(f)
      const id = await startProblem(f)
      await f.page.keyboard.type('Nobody cooks at noon')
      await f.key('Enter')
      await f.until('the card has its title', () => f.read((s) => document.querySelector(s)?.textContent.includes('Nobody cooks at noon'), card(id)))
      // Enter shuts the panel and keeps the card selected (D-250).
      await f.until('the card stays selected, its panel shut', (s) => s.cardSelected === id && s.columns.length === 0)
      if ((await steps(f)) !== was + 1) throw new Error(`making and naming should be one undo step: ${was} → ${await steps(f)}`)
      await undo(f)
      await f.until('⌘Z took the card away', async () => !(await cardsShown(f)).includes(id))
      const left = await cardsShown(f)
      if (left.length !== 3) throw new Error(`the seed's three cards should be left: ${left}`)
    },
  },
  {
    // D-508: Escape keeps what's new and typed; nothing typed, nothing made.
    name: '4.3 Escape while naming a just-made card: nothing typed leaves no card, a title typed keeps it',
    seed: LUNCH,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const was = await steps(f)
      const empty = await startProblem(f)
      await f.key('Escape')
      await f.until('the empty card went, nothing selected, still in focus', async (s) => !(await cardsShown(f)).includes(empty) && !s.cardSelected && s.focused)
      await f.tick(1000)
      if ((await cardsShown(f)).length !== 3) throw new Error(`only the seed's three cards: ${await cardsShown(f)}`)
      // Made and dropped: nothing left to undo either (or ⌘Z would bring back a card nobody named).
      if ((await steps(f)) !== was) throw new Error(`no undo step should be left: ${was} → ${await steps(f)}`)
      const id = await startProblem(f)
      await f.page.keyboard.type('Half a th')
      await f.key('Escape')
      await f.until('the named card stays, still in focus', async (s) => (await cardsShown(f)).includes(id) && s.focused)
      await f.tick(1000)
      if ((await cardsShown(f)).length !== 4) throw new Error(`the seed's three and the one named: ${await cardsShown(f)}`)
    },
  },
  {
    name: '4.4 a card dragged on the plane in focus goes back where it was with ⌘Z',
    seed: LUNCH,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const moved = card(f.ids.cards['Lunch is greasy and dear'])
      const still = card(f.ids.cards['Office workers'])
      // Where the card is against another card that stays: the view may glide as a panel opens, the plane doesn't.
      const apart = async () => {
        const [a, b] = [await box(f, moved), await box(f, still)]
        return { x: Math.round(a.x - b.x), y: Math.round(a.y - b.y) }
      }
      await f.until('the cards are drawn', async () => (await cardsShown(f)).length === 3)
      const was = await apart()
      const n = await steps(f)
      await drag(f, await box(f, moved), [300, 40])
      await f.until('the card moved right', async () => (await apart()).x > was.x + 100)
      await f.until('one undo step', async () => (await steps(f)) === n + 1)
      await undo(f)
      await f.until('⌘Z put it back', async () => {
        const now = await apart()
        return Math.abs(now.x - was.x) <= 1 && Math.abs(now.y - was.y) <= 1
      })
    },
  },
  {
    name: '4.5 a plane deleted in edit mode through the hazard confirm comes back with its cards on ⌘Z',
    seed: LUNCH,
    async run(f) {
      seeded(f)
      const id = f.ids.pieces['01 Lunch']
      const plane = `[data-target="plane:${id}"]`
      await f.until('the plane is drawn', async () => !!(await box(f, plane)))
      // Its spine opens while pointed at (D-500): `edit` there.
      const b = await box(f, plane)
      await f.page.mouse.move(b.x + b.w / 2, b.y + b.h / 2)
      await f.tick(300)
      await f.click(`${plane} button[aria-label="edit"]`)
      await f.until('edit mode, the plane selected', () => f.read((p) => {
        const v = window.__flow.stores.useCanvasView.getState()
        return v.selected === p && v.editing.includes(p)
      }, id))
      await f.key('Delete')
      await f.until('the hazard confirm asks', async () => (await f.count('[role=alertdialog]')) > 0)
      // It comes cell by cell (Appear, D-482): pressed once it's there, as a person would.
      await f.tick(400)
      // Nothing gone while it asks.
      if (!(await box(f, plane))) throw new Error('the plane went before the confirm was answered')
      const hazard = await f.page.$$('[role=alertdialog] button')
      let pressed = false
      for (const h of hazard) if ((await h.evaluate((el) => el.textContent.trim())) === 'delete') (await h.click(), (pressed = true))
      if (!pressed) throw new Error('no `delete` in the confirm')
      await f.until('the plane is gone, the confirm closed', async () => !(await box(f, plane)) && (await f.count('[role=alertdialog]')) === 0, 5000)
      await undo(f)
      await f.until('⌘Z brought the plane back', async () => !!(await box(f, plane)))
      // With its cards: into its focus, where each is drawn.
      await f.go(new URL(f.page.url()).pathname + `?focus=${id}`)
      await f.until('in its focus', () => f.read(() => !!window.__flow?.stores.useCanvasView.getState().focusArrived), 20000)
      await f.until('its three cards came back', async () => {
        const shown = await cardsShown(f)
        return Object.values(f.ids.cards).every((c) => shown.includes(c))
      })
    },
  },
  {
    name: "4.6 a deck's task dragged to the next column moves there, one undo step that ⌘Z puts back",
    seed: DECK,
    open: deckFocus,
    async run(f) {
      seeded(f)
      const title = 'Call ten home cooks'
      // The column a task is in, by its title (the import gave tasks new ids).
      const columnOf = (t) =>
        f.read((t) => {
          const all = [...document.querySelectorAll('[data-cell] [data-task]')].filter((e) => e.textContent.includes(t))
          return all.at(-1)?.closest('[data-cell]')?.dataset.col ?? null
        }, t)
      await f.until('the task is in todo', async () => (await columnOf(title)) === 'todo')
      const task = await f.read((t) => {
        const el = [...document.querySelectorAll('[data-cell] [data-task]')].filter((e) => e.textContent.includes(t)).at(-1)
        return el.dataset.task
      }, title)
      const from = await box(f, `[data-task="${task}"]`)
      const to = await box(f, '[data-cell][data-col="doing"]')
      const n = await steps(f)
      await drag(f, from, [to.x + to.w / 2 - (from.x + from.w / 2), to.y + 20 - (from.y + from.h / 2)])
      await f.until('the task moved to doing', async () => (await columnOf(title)) === 'doing')
      await f.until('one undo step', async () => (await steps(f)) === n + 1)
      await undo(f)
      await f.until('⌘Z put it back in todo', async () => (await columnOf(title)) === 'todo')
    },
  },
]

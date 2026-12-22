// The agent's orb in its corner (D-408) steps left of a column docked on the right (a card's panel: its foot's actions
// were under it, Agent.tsx's useBoxRoom) and comes back once the column has gone. Broken 2026-12-03 and found by hand: a
// closed card's panel never left the page, so the orb stayed beside it, mid-screen.
const CARD = '[data-target="card:r-greasy"]'
const ORB = '[data-learn=agent-orb]'
const LEAVE = 1500
const OPEN = 800

// Where the orb is (its box, rounded), and how far its right edge is from the window's.
const orb = (f) =>
  f.read((sel) => {
    const all = document.querySelectorAll(sel)
    const el = all[all.length - 1]
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), fromRight: Math.round(window.innerWidth - r.right) }
  }, ORB)

// The agent's code loads when the stage asks for it (views.tsx): asked from here, the page's own timers stand still.
async function orbShown(f) {
  for (let i = 0; i < 100; i++) {
    await f.tick(16)
    const at = await orb(f)
    if (at) return at
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error('the orb never came')
}

// The right column shown (the other one is behind it, inert), and its tabs.
const SHOWN = 'aside[role=dialog]:not([data-behind])'
// Tabs as segments (RightTabs.tsx), so a radiogroup.
const TABS = '[aria-label="What you opened"]'
const BOX = '[data-learn=agent-box]'
const OTHER = 'c-office'

const right = (f) => f.read(() => { const s = window.__demoStores.useRightColumn.getState(); return { things: s.things.map((t) => t.id), front: s.front } })
const boxAt = (f) => f.read((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, h: r.height, W: window.innerWidth } }, BOX)
async function toggle(f) {
  await f.page.keyboard.down('Meta')
  await f.page.keyboard.press('j')
  await f.page.keyboard.up('Meta')
}
async function ask(f) {
  await toggle(f)
  await f.tick(OPEN)
  await f.page.type('[data-agent-input]', 'hello')
  await f.key('Enter')
  await f.tick(2000)
  if (!(await f.count(BOX))) throw new Error("the agent's box didn't open")
}
// The panel never stands over the orb.
async function clearOfOrb(f) {
  const o = await f.read((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom } }, ORB)
  const b = await boxAt(f)
  if (b.right > o.x && b.x < o.right && b.bottom > o.y && b.y < o.bottom) throw new Error(`the box is over the orb: ${JSON.stringify([b, o])}`)
}

const same = (a, b) => a && b && Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1

export default [
  {
    name: "a card's panel opened and closed with Escape: the orb steps aside, then comes back to its corner",
    stage: 'plane-focus-agent',
    async run(f) {
      await f.tick(OPEN)
      const home = await orbShown(f)
      if (home.fromRight > 48) throw new Error(`the orb doesn't start in its corner: ${JSON.stringify(home)}`)
      await f.click(CARD)
      await f.tick(OPEN)
      await f.expect("the card's panel opened", (s) => s.cardSelected === 'r-greasy' && s.columns.length === 1)
      const aside = await orb(f)
      if (!aside || aside.x >= home.x - 100) throw new Error(`the orb didn't step left of the panel: home ${JSON.stringify(home)}, now ${JSON.stringify(aside)}`)
      await f.key('Escape')
      await f.tick(LEAVE)
      // The orb first: it's what a person sees stuck.
      const back = await orb(f)
      if (!same(back, home)) throw new Error(`the orb isn't back in its corner: home ${JSON.stringify(home)}, now ${JSON.stringify(back)}`)
      await f.expect('the panel left, still in focus', (s) => s.focused && s.columns.length === 0 && s.sheetRight === 0)
    },
  },
  {
    name: "a card's panel closed by its ×: the orb back in its corner",
    stage: 'plane-focus-agent',
    async run(f) {
      await f.tick(OPEN)
      const home = await orbShown(f)
      await f.click(CARD)
      await f.tick(OPEN)
      await f.click('aside[role=dialog] button[aria-label="close"]')
      await f.tick(LEAVE)
      const back = await orb(f)
      if (!same(back, home)) throw new Error(`the orb isn't back in its corner: home ${JSON.stringify(home)}, now ${JSON.stringify(back)}`)
      await f.expect('the panel left', (s) => s.columns.length === 0 && s.sheetRight === 0)
    },
  },
  {
    // docs/specs/flows.md 2.11: the right holds the thing you opened, no tabs (D-527), and the agent's box is none of it (D-516).
    name: "the agent's box stays open beside a card's panel; a second card takes the first's place, no tab, its × closes it",
    stage: 'plane-focus-agent',
    // The agent answers from its dev stub: no model, no key.
    query: 'agentStub=1',
    async run(f) {
      await f.tick(OPEN)
      const home = await orbShown(f)
      await ask(f)
      // Off its field: with the keyboard in it a card pressed is what the words are about (D-535).
      await f.page.mouse.click(700, 60)
      if ((await right(f)).things.length) throw new Error('the box took a place in the right column')
      await f.click(CARD)
      await f.tick(OPEN)
      if (!(await f.count(BOX))) throw new Error('picking a card closed the box')
      await clearOfOrb(f)
      let r = await right(f)
      if (r.things.length !== 1 || (await f.count(TABS))) throw new Error(`one thing opened has no tabs: ${JSON.stringify(r)}`)
      // Another card, from the panel (the first is out of the box's way or not, the panel always is).
      await f.read((id) => window.__demoStores.useCanvasView.setState({ cardSelected: id }), OTHER)
      await f.tick(OPEN)
      r = await right(f)
      if (r.things.length !== 1 || r.front !== OTHER || (await f.count(TABS))) throw new Error(`the second card isn't alone in the right column: ${JSON.stringify(r)}`)
      await f.click(`${SHOWN} button[aria-label="close"]`)
      await f.tick(LEAVE)
      if ((await right(f)).things.length) throw new Error('something is left in the right column')
      await toggle(f)
      await f.tick(LEAVE)
      if (await f.count(BOX)) throw new Error("⌘J didn't close the box")
      if (!same(await orb(f), home)) throw new Error("the orb isn't back in its corner")
      await f.expect('still in focus', (s) => s.focused && s.columns.length === 0 && s.sheetRight === 0)
    },
  },
  {
    // D-535: the pair goes where its panel's head is dragged, the orb always beside it.
    name: 'the panel dragged by its head takes the orb along, stays when let go; the orb put back by its corner goes home',
    stage: 'plane-focus-agent',
    query: 'agentStub=1',
    async run(f) {
      await f.tick(OPEN)
      const home = await orbShown(f)
      await ask(f)
      await f.tick(4000)
      const at = await boxAt(f)
      const [x, y] = [at.x + 60, at.y + 24]
      await f.page.mouse.move(x, y)
      await f.page.mouse.down()
      await f.page.mouse.move(x - 160, y - 100, { steps: 6 })
      await f.page.mouse.up()
      await f.tick(LEAVE)
      const moved = await orb(f)
      if (Math.abs(moved.x - home.x + 160) > 30) throw new Error(`the orb didn't go along: ${JSON.stringify([home, moved])}`)
      await clearOfOrb(f)
      await toggle(f)
      await f.tick(LEAVE)
      if (!same(await orb(f), moved)) throw new Error("closed, the orb didn't stay where it was put")
      await f.page.mouse.move(moved.x + 30, moved.y + 30)
      await f.page.mouse.down()
      await f.page.mouse.move(home.x + 20, home.y + 20, { steps: 6 })
      await f.page.mouse.up()
      await f.tick(LEAVE)
      if (!same(await orb(f), home)) throw new Error("let go by its corner, it didn't go home")
    },
  },
  {
    // D-535: no button under a card; the orb is taken to it.
    name: 'the orb dropped on a card is asked about it; a card pressed while writing joins it; both go with the words',
    stage: 'plane-focus-agent',
    query: 'agentStub=1',
    async run(f) {
      await f.tick(OPEN)
      const home = await orbShown(f)
      const mid = (sel) => f.read((s) => { const all = document.querySelectorAll(s); const r = all[all.length - 1].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } }, sel)
      const card = await mid(CARD)
      await f.page.mouse.move(home.x + 30, home.y + 30)
      await f.page.mouse.down()
      await f.page.mouse.move(card.x, card.y, { steps: 8 })
      await f.page.mouse.up()
      await f.tick(LEAVE)
      const chips = () => f.read((b) => [...document.querySelectorAll(`${b} [aria-label="What it's about"] > span`)].length, BOX)
      if ((await chips()) !== 1) throw new Error(`the card isn't what it's about: ${await chips()}`)
      await f.expect('no panel opened', (s) => s.cardSelected === null)
      const other = await mid('[data-target="card:c-office"]')
      await f.page.mouse.click(other.x, other.y)
      await f.tick(OPEN)
      if ((await chips()) !== 2) throw new Error("a card pressed while writing didn't join")
      await f.expect('still no panel', (s) => s.cardSelected === null)
      await f.page.keyboard.type('hello')
      await f.key('Enter')
      await f.tick(4000)
      if ((await chips()) !== 0) throw new Error('the cards stayed after the words went')
    },
  },
  {
    name: 'the box: a press on the canvas leaves it open, space held sees through it, the whole window and Escape back, then closed',
    stage: 'plane-focus-agent',
    query: 'agentStub=1',
    async run(f) {
      await f.tick(OPEN)
      await orbShown(f)
      await ask(f)
      await f.page.mouse.click(700, 60)
      await f.tick(OPEN)
      if (!(await f.count(BOX))) throw new Error('a press on the canvas closed the box')
      await f.page.keyboard.down('Space')
      await f.tick(300)
      if (!(await f.count(`${BOX}[data-through]`))) throw new Error("space doesn't see through it")
      await f.page.keyboard.up('Space')
      await f.tick(300)
      if (await f.count(`${BOX}[data-through]`)) throw new Error('it stayed see-through')
      await f.click('[aria-label="the whole window"]')
      await f.tick(OPEN)
      const full = await boxAt(f)
      if (full.y !== 0 || Math.abs(full.right - full.W) > 1) throw new Error(`it isn't the whole window: ${JSON.stringify(full)}`)
      if (!(await orb(f))) throw new Error('the orb went')
      await f.key('Escape')
      await f.tick(OPEN)
      if ((await boxAt(f)).y < 50) throw new Error("Escape didn't bring the box back")
      await f.key('Escape')
      await f.tick(OPEN)
      if (await f.count(BOX)) throw new Error("Escape didn't close the box")
      await f.expect('still in focus', (s) => s.focused)
    },
  },
  {
    name: "the box as the whole window with the keyboard nowhere: Delete reaches nothing under it, Escape is its own",
    stage: 'plane-focus-agent',
    async run(f) {
      await f.tick(OPEN)
      await orbShown(f)
      await ask(f)
      await f.click('button[aria-label="the whole window"]')
      await f.tick(OPEN)
      await f.read(() => document.activeElement.blur())
      const cards = () => f.read(() => document.querySelectorAll('[data-target^="card:"]').length)
      const was = await cards()
      await f.key('Delete')
      await f.tick(OPEN)
      if ((await cards()) !== was) throw new Error('Delete took a card under the window')
      await f.key('Escape')
      await f.tick(OPEN)
      if ((await boxAt(f)).y < 50) throw new Error("Escape didn't bring the box back")
      await f.expect('still in focus', (s) => s.focused)
    },
  },
]

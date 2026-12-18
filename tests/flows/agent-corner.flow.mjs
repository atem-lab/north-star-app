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
// The box never stands over the orb's corner.
async function clearOfOrb(f) {
  const o = await f.read((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.x, y: r.y } }, ORB)
  const b = await boxAt(f)
  if (b.right > o.x && b.bottom > o.y) throw new Error(`the box is over the orb: ${JSON.stringify([b, o])}`)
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
    // docs/specs/flows.md 2.11: the right holds what you opened, by tabs, and the agent's box is none of it (D-516).
    name: "the agent's box stays open beside a card's panel; a second card is a tab, its × brings the first back, Escape lets go of both",
    stage: 'plane-focus-agent',
    // The agent answers from its dev stub: no model, no key.
    query: 'agentStub=1',
    async run(f) {
      await f.tick(OPEN)
      const home = await orbShown(f)
      await ask(f)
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
      if (r.things.length !== 2 || r.front !== OTHER) throw new Error(`the second card isn't a tab in front: ${JSON.stringify(r)}`)
      await f.click(`${SHOWN} button[aria-label="close"]`)
      await f.tick(LEAVE)
      r = await right(f)
      if (r.things.length !== 1 || r.front !== 'r-greasy') throw new Error(`the first card didn't come forward: ${JSON.stringify(r)}`)
      await f.expect('its panel is up', (s) => s.cardSelected === 'r-greasy')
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
    name: 'the box dragged to the right edge sticks along it, over the orb; its head double-clicked, it goes home',
    stage: 'plane-focus-agent',
    query: 'agentStub=1',
    async run(f) {
      await f.tick(OPEN)
      await orbShown(f)
      await ask(f)
      const at = await boxAt(f)
      const [x, y] = [at.x + 60, at.y + 14]
      await f.page.mouse.move(x, y)
      await f.page.mouse.down()
      await f.page.mouse.move(x + 80, y - 200, { steps: 4 })
      await f.tick(100)
      const free = await boxAt(f)
      if (Math.abs(free.x - at.x - 80) > 3) throw new Error(`the box didn't follow the pointer: ${JSON.stringify([at, free])}`)
      await f.page.mouse.move(at.W - 40, y - 200, { steps: 4 })
      await f.page.mouse.up()
      await f.tick(OPEN)
      const stuck = await boxAt(f)
      if (stuck.y > 30 || stuck.W - stuck.right > 30 || stuck.h < 400) throw new Error(`it didn't stick along the right edge: ${JSON.stringify(stuck)}`)
      await clearOfOrb(f)
      await f.page.mouse.click(stuck.x + 60, stuck.y + 14, { clickCount: 2 })
      await f.tick(OPEN)
      const back = await boxAt(f)
      if (Math.abs(back.x - at.x) > 2) throw new Error(`it didn't go home: ${JSON.stringify([at, back])}`)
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
      if (full.y !== 0 || full.right !== full.W) throw new Error(`it isn't the whole window: ${JSON.stringify(full)}`)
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
    name: "the box as the whole window with the keyboard nowhere: it grew from where it stood, Delete reaches nothing under it, Escape is its own",
    stage: 'plane-focus-agent',
    async run(f) {
      await f.tick(OPEN)
      await orbShown(f)
      await ask(f)
      const from = await boxAt(f)
      await f.click('button[aria-label="the whole window"]')
      const clip = await f.read((sel) => document.querySelector(sel).getAnimations().map((a) => a.effect.getKeyframes()[0].clipPath).find(Boolean), BOX)
      if (!clip || Math.abs(parseFloat(clip.slice(6)) - from.y) > 2) throw new Error(`it didn't grow from where it stood (${from.y}): ${clip}`)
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

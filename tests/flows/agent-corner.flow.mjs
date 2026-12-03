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
]

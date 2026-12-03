// Escape out of a plane's focus (D-184, D-219, D-359), with what opens on the way. Each Escape closes what opened last;
// the one after reaches the focus and leaves it. Broken 2026-12-03 and found by hand: a card's panel closed by Escape
// stayed on the page as it left, kept Escape for good, and held the sheet drawn back (the agent's orb stuck mid-screen).
const CARD = '[data-target="card:r-greasy"]'
// The panel's leaving (the sheet back over it, DUR.slow) and the focus's (700 ms), with room.
const LEAVE = 1500

const inFocus = (s) => s.focused && s.columns.length === 0
const openCard = async (f) => {
  await f.expect('starts in focus', inFocus)
  await f.click(CARD)
  await f.tick(800)
  await f.expect("the card's panel opened", (s) => s.cardSelected === 'r-greasy' && s.columns.length === 1 && s.sheetRight > 0)
}
const left = (s) => !s.focused && s.columns.length === 0 && s.sheetRight === 0

export default [
  {
    name: 'Escape leaves focus',
    stage: 'plane-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      await f.key('Escape')
      await f.tick(LEAVE)
      await f.expect('left focus', left)
    },
  },
  {
    name: "a card's panel: Escape closes it, it leaves, the next Escape leaves focus",
    stage: 'plane-focus',
    async run(f) {
      await openCard(f)
      await f.key('Escape')
      await f.tick(LEAVE)
      await f.expect("the panel left and the sheet is back, still in focus", (s) => s.focused && !s.cardSelected && s.columns.length === 0 && s.sheetRight === 0)
      await f.key('Escape')
      await f.tick(LEAVE)
      await f.expect('left focus', left)
    },
  },
  {
    name: "a card's panel: the next Escape while it's still leaving leaves focus too",
    stage: 'plane-focus',
    async run(f) {
      await openCard(f)
      await f.key('Escape')
      await f.tick(100)
      await f.key('Escape')
      await f.tick(LEAVE)
      await f.expect('left focus', left)
    },
  },
]

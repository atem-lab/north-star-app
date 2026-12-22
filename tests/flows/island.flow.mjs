// The island (D-534, docs/specs/island.md §1): a focus's dock floats over what's open, steps back once the pointer has
// rested away from the foot, and comes back as the pointer moves, nears the foot or the keyboard reaches it; it stays
// while its drawer is open.
const ISLAND = '[role=toolbar][data-at="foot"]'
// The one with its buttons (dev draws twice; a stage may hold an empty one).
const pick = (s) => [...document.querySelectorAll(s)].filter((e) => e.querySelector('button')).pop()
const away = (f) => f.read((s, p) => new Function(`return ${p}`)()(s)?.hasAttribute('data-away'), ISLAND, pick.toString())
const foot = (f) =>
  f.read((s, p) => {
    const r = new Function(`return ${p}`)()(s).getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, bottom: innerHeight - r.bottom }
  }, ISLAND, pick.toString())

export default [
  {
    name: 'island: it floats over the foot, steps back while you work and comes back',
    stage: 'plane-focus',
    async run(f) {
      await f.tick(1000)
      // Up as the pointer comes near the foot (it may have stepped back while the stage came).
      await f.page.mouse.move(480, 560)
      await f.tick(400)
      const at = await foot(f)
      if (at.bottom < 4) throw new Error(`it stands on the foot, not over it (${at.bottom} px)`)
      await f.page.mouse.move(400, 150)
      await f.tick(2000)
      if (!(await away(f))) throw new Error('still up after the pointer rested away from the foot')
      await f.page.mouse.move(420, 170)
      await f.tick(50)
      if (await away(f)) throw new Error('not back as the pointer moved')
      await f.tick(2000)
      if (!(await away(f))) throw new Error('not gone again')
      await f.page.mouse.move(at.x, at.y - 60)
      await f.tick(2000)
      if (await away(f)) throw new Error('gone with the pointer near the foot')
    },
  },
  {
    name: 'island: it stays while its drawer is open',
    stage: 'plane-focus',
    async run(f) {
      await f.tick(1000)
      const at = await foot(f)
      await f.page.mouse.move(at.x, at.y)
      await f.read((s) => [...document.querySelectorAll(`${s} button`)].find((b) => b.getAttribute('aria-label') === 'filter').click(), ISLAND)
      await f.tick(300)
      await f.page.mouse.move(400, 150)
      await f.tick(2500)
      if (await away(f)) throw new Error('gone with its drawer open')
    },
  },
]

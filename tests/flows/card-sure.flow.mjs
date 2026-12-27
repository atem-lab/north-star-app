// One rule for how sure (D-538, founder-bundle.md §8 step 1.6), in the real app on the situations' stage: a made type
// with a plan rests on what a feature does. Its card's panel offers `+ card` for what backs it; the idea picked there
// is linked in one undo step and shown with the problem it solves, and its confidence is worked out from both as a
// feature's is. The link is not listed a second time under tied to.
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

const BET = { id: 'ct-bet', name: 'Bet', tone: 'gold', plan: true, createdAt: 1 }
const SEED = {
  ...LUNCH,
  problems: LUNCH.problems.map((p) => ({ ...p, validation: 'testing' })),
  ideas: LUNCH.ideas.map((i) => ({ ...i, validation: 'validated' })),
  cardTypes: [BET],
  cards: [{ id: 'b-oven', type: 'ct-bet', pieceId: 'p-lunch', title: 'A second oven', x: 600, y: 100, values: {} }],
}

const view = (f) => f.read(() => window.__flow.stores.useCanvasView.getState())
const steps = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
const seeded = (f) => {
  if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
}
const section = (f, head) => f.read((h) => [...document.querySelectorAll('section > header h3')].find((e) => e.textContent.trim().toLowerCase() === h)?.closest('section')?.textContent ?? '', head)

export default [
  {
    name: 'a made planned type: what backs it picked in its panel, one undo step; its confidence as a feature’s; not listed twice',
    seed: SEED,
    open: lunchFocus,
    async run(f) {
      seeded(f)
      const card = `[data-target="card:${f.ids.cards['A second oven']}"]`
      await f.until('the bet is drawn', async () => (await f.count(card)) > 0, 10000)
      await (await f.page.$$(card)).at(-1).click()
      await f.until('its panel is open', async () => (await view(f)).cardSelected === f.ids.cards['A second oven'], 5000)
      await f.tick(400)
      if (await section(f, 'what backs it')) throw new Error('with nothing behind it, the section waits in the Add row')
      const add = await f.page.evaluateHandle(() => [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === '+ card').at(-1))
      if (!(await add.evaluate((b) => !!b))) throw new Error('no `+ card` in the panel’s Add row')
      const before = await steps(f)
      await add.click()
      await f.until('the tested cards are offered', async () => (await f.count('[role=option], [role=menuitem]')) > 0, 5000)
      await f.read(() => [...document.querySelectorAll('[role=option], [role=menuitem]')].find((e) => /Pre-order from home cooks/.test(e.textContent))?.click())
      await f.until('the idea backs it, with the problem it solves', async () => {
        const said = await section(f, 'what backs it')
        return /Pre-order from home cooks/.test(said) && /Lunch is greasy and dear/.test(said)
      }, 5000)
      if ((await steps(f)) !== before + 1) throw new Error(`linking it should be one undo step, it took ${(await steps(f)) - before}`)
      // validated 2 + testing 1 of 4: high, as a feature's would be.
      await f.until('its confidence is high', async () => /confidence\s*high/.test(await section(f, 'what backs it')), 5000)
      if (/Pre-order from home cooks/.test(await section(f, 'tied to'))) throw new Error('the idea is listed again under tied to')
    },
  },
]

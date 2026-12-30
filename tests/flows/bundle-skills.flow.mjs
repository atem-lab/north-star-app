// A bundle's skills (D-538 phase 3): its page lists them and what they may do, and the agent's `/` menu offers them
// under the bundle's name only while it is installed: Test an idea's /compare where it is, not in a workspace that
// sells and has it to add. Checked in the real app on the situations' stage.
import { LUNCH } from './seeds/lunch.mjs'
import { openBundle, openBundles, bundlesSays } from './bundles.mjs'

const SOLD = { name: 'Sold', uses: ['sell'], pieces: LUNCH.pieces, bundles: [{ id: 'sales', version: '1.0', owner: 'northstar', ids: {}, at: 1, by: 'someone' }] }
const MENU = '[data-skill-menu]'

// The agent's box opened (⌘J), `/` typed in its field: what its menu lists.
async function slashMenu(f) {
  for (let i = 0; i < 40 && !(await f.count('[data-agent-input]')); i++) {
    await f.page.keyboard.down('Meta')
    await f.page.keyboard.press('j')
    await f.page.keyboard.up('Meta')
    await f.tick(800)
  }
  await f.page.type('[data-agent-input]', '/')
  await f.until('the / menu', async () => (await f.count(MENU)) > 0, 5000)
  // The bundles' skills come as a part: wait for the app's last group, then a moment more.
  await f.tick(1500)
  return f.read((sel) => document.querySelector(sel)?.textContent ?? '', MENU)
}

export default [
  {
    name: "a bundle's page lists its skills and what they may do; the / menu offers them while it is here",
    seed: LUNCH,
    async run(f) {
      await openBundles(f)
      await openBundle(f, 'Test an idea')
      await f.until('its skills', async () => /\/compare/.test(await bundlesSays(f)), 5000)
      const said = await bundlesSays(f)
      for (const w of ['/test', '/swot', '/lean-canvas', 'may propose changes', 'They only propose']) if (!said.includes(w)) throw new Error(`Test an idea's page says ${w}: ${said.slice(-500)}`)
      await openBundles(f)
      await openBundle(f, 'Sell')
      await f.until('Sell’s page', async () => /pipeline/.test(await bundlesSays(f)), 5000)
      if ((await bundlesSays(f)).includes('/compare')) throw new Error('Sell’s page lists no skills')
      const menu = await slashMenu(f)
      for (const w of ['gaps', 'Test an idea', 'compare', 'swot']) if (!menu.includes(w)) throw new Error(`the / menu lists ${w}: ${menu.slice(0, 600)}`)
    },
  },
  {
    name: 'without Test an idea, the / menu lists the app’s skills and none of its',
    seed: SOLD,
    async run(f) {
      const menu = await slashMenu(f)
      if (!menu.includes('gaps')) throw new Error(`the / menu lists the app's skills: ${menu.slice(0, 400)}`)
      for (const w of ['Test an idea', 'compare', 'swot']) if (menu.includes(w)) throw new Error(`the / menu lists no ${w}: ${menu.slice(0, 600)}`)
    },
  },
]

// Card types, item 37 of the user's test list (2026-12-23): a new workspace's tile asks what it is for (D-530); what is
// ticked there brings its bundle's types, shown on the tile before it is made, and only those are the new workspace's
// (Bundles, beside the canvas as it opens). Checked in the real app on the situations' stage, from the workspaces page.
import { LUNCH } from './seeds/lunch.mjs'

const useCase = (f, name) =>
  f.read((n) => {
    const o = [...document.querySelectorAll('[role=group][aria-label="What will you do here"] [role=checkbox]')].find((e) => e.textContent.trim() === n)
    if (!o) return null
    o.click()
    return o.getAttribute('aria-checked')
  }, name)
const startsWith = (f) => f.read(() => [...document.querySelectorAll('[aria-label="The card types it starts with"] li')].map((e) => e.textContent.trim().toLowerCase()))

export default [
  {
    name: 'item 37 a new tile: Sell ticked and Test an idea unticked shows Sales’ types; made, it has them and none of the six',
    seed: LUNCH,
    open: () => '/workspaces',
    async run(f) {
      await f.until('the workspaces page', async () => (await f.count('[data-ws-new]')) > 0, 15000)
      await f.click('[data-ws-new]')
      await f.until('the new tile', async () => (await f.count('[aria-label="The new workspace’s name"]')) > 0, 5000)
      await f.until('what it is for', async () => (await f.count('[role=group][aria-label="What will you do here"]')) > 0, 10000)
      const was = await startsWith(f)
      if (!was.includes('customer')) throw new Error(`a new tile tests an idea first: ${was.join(', ')}`)
      if ((await useCase(f, 'Test an idea')) === null || (await useCase(f, 'Sell')) === null) throw new Error('no Test an idea or Sell to tick')
      await f.tick(200)
      const now = await startsWith(f)
      if (now.includes('customer') || !['account', 'deal'].every((t) => now.includes(t))) throw new Error(`Sell alone starts with Sales’ types: ${now.join(', ')}`)
      await (await f.page.$('[aria-label="The new workspace’s name"]')).type('Shop sales')
      await f.key('Enter')
      await f.until('the new workspace opens', () => f.read(() => /^\/workspaces\/[^/]+/.test(location.pathname) && document.querySelectorAll('[aria-label="Settings"]').length > 0), 20000)
      // Bundles beside the canvas, saying what came in (D-538 phase 2 step 4): Sell here, Test an idea to add.
      await f.until('Bundles is open beside the canvas', () => f.read(() => /in this workspace/i.test(document.body.textContent) && /you could add/i.test(document.body.textContent)), 15000)
      const said = (await f.read(() => document.body.textContent)).replace(/\s+/g, ' ')
      const here = said.slice(said.search(/in this workspace/i), said.search(/you could add/i))
      if (!/Sell/.test(here)) throw new Error(`Sell came in: ${here.slice(0, 300)}`)
      if (/Test an idea/.test(here)) throw new Error(`Test an idea unticked is not here: ${here.slice(0, 300)}`)
      // Its types are here: Sell's page names them.
      await f.read(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('Sell') && /types?$/.test(b.textContent.trim()))?.click())
      await f.until('Sell’s page lists Account and Deal', () => f.read(() => /take it out/i.test(document.body.textContent) && /Account/.test(document.body.textContent) && /Deal/.test(document.body.textContent)), 8000)
    },
  },
]

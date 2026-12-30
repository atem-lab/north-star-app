// A bundle's words (D-538 phase 2 step 7): its page says what each means, Test an idea's here and Sell's to add. The
// lessons' coloured words are the gallery's `Pages: a bundle’s word`; the agent's map is held by bundleWords.test.ts.
// What is installed travels with a workspace's file (step 8): a seed is the app's own import, so a file that had Sell
// and not Test an idea comes in so. Checked in the real app on the situations' stage.
import { LUNCH } from './seeds/lunch.mjs'
import { openBundle, openBundles, bundlesSays } from './bundles.mjs'

const SOLD = { name: 'Sold', uses: ['sell'], pieces: LUNCH.pieces, bundles: [{ id: 'sales', version: '1.0', owner: 'northstar', ids: {}, at: 1, by: 'someone' }] }

export default [
  {
    name: "a bundle's page lists its words with what they mean, installed or to add",
    seed: LUNCH,
    async run(f) {
      await openBundles(f)
      await openBundle(f, 'Test an idea')
      await f.until('its words', async () => /segment/.test(await bundlesSays(f)), 5000)
      const said = await bundlesSays(f)
      for (const w of ['segment', 'A group of people who share a problem', 'coverage', 'MVP']) if (!said.includes(w)) throw new Error(`Test an idea's page says ${w}: ${said.slice(-400)}`)
      await openBundles(f)
      await openBundle(f, 'Sell')
      await f.until('Sell’s words', async () => /pipeline/.test(await bundlesSays(f)), 5000)
      if (!(await bundlesSays(f)).includes('The one thing that moves a deal on')) throw new Error('Sell’s page says what a next step is')
    },
  },
  {
    name: 'imported: a file with Sell and not Test an idea comes in with Sell installed and Test an idea to add',
    seed: SOLD,
    async run(f) {
      await openBundles(f)
      await openBundle(f, 'Sell')
      await f.until('Sell is here', async () => /take it out/.test(await bundlesSays(f)), 5000)
      await openBundles(f)
      await openBundle(f, 'Test an idea')
      await f.until('Test an idea is to add', async () => /add to this workspace/.test(await bundlesSays(f)), 5000)
    },
  },
]

// Field groups (D-538, founder-bundle.md §8 step 1.2), in the real app on the situations' stage: a made type's fields
// under small heads in its card's panel, a section for each group in the order each first comes, the rest under details;
// a value typed in a group's row is kept, one undo step.
import { LUNCH, lunchFocus } from './seeds/lunch.mjs'

const LEAD = {
  id: 'ct-lead',
  name: 'Lead',
  tone: 'fuchsia',
  fields: [
    { key: 'email', label: 'Email', kind: 'text', show: 'face' },
    { key: 'budget', label: 'Budget', kind: 'money', show: 'face' },
    { key: 'phone', label: 'Phone', kind: 'text', show: 'panel' },
    { key: 'notes', label: 'Notes', kind: 'long', show: 'panel' },
  ],
  groups: { email: 'Contact', budget: 'Money', phone: 'Contact' },
  createdAt: 1,
}
const SEED = {
  ...LUNCH,
  cardTypes: [LEAD],
  cards: [{ id: 'l-lenz', type: 'ct-lead', pieceId: 'p-lunch', title: 'Bakery Lenz', x: 450, y: 100, values: { email: 'hi@lenz.de', budget: 4000, phone: '030 123', notes: 'Met at the market.' } }],
}

const cardSel = (f, title) => `[data-target="card:${f.ids.cards[title]}"]`
const view = (f) => f.read(() => window.__flow.stores.useCanvasView.getState())
const steps = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
// The panel's section heads, top to bottom, and the rows under one.
const heads = (f) => f.read(() => [...document.querySelectorAll('section > header h3')].map((e) => e.textContent.trim()))

export default [
  {
    name: "a made type's fields stand under their groups' heads in its panel; a value typed in one is kept, one undo step",
    seed: SEED,
    open: lunchFocus,
    async run(f) {
      if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
      await f.until('Bakery Lenz is drawn', async () => (await f.count(cardSel(f, 'Bakery Lenz'))) > 0, 10000)
      await (await f.page.$$(cardSel(f, 'Bakery Lenz'))).at(-1).click()
      await f.until('Bakery Lenz is open', async () => (await view(f)).cardSelected === f.ids.cards['Bakery Lenz'], 5000)
      await f.tick(400)
      const order = (await heads(f)).filter((h) => ['contact', 'money', 'details'].includes(h.toLowerCase()))
      if (order.join(',').toLowerCase() !== 'contact,money,details') throw new Error(`the groups in the order each first comes, the rest under details: ${(await heads(f)).join(' | ')}`)
      const inContact = await f.read(() => [...document.querySelectorAll('section > header h3')].find((e) => e.textContent.trim().toLowerCase() === 'contact')?.closest('section')?.textContent ?? '')
      if (!/email/i.test(inContact) || !/phone/i.test(inContact) || /budget/i.test(inContact)) throw new Error(`Contact holds email and phone, not budget: ${inContact}`)
      const before = await steps(f)
      const phone = (await f.page.$$('[aria-label="Phone"]')).at(-1)
      if (!phone) throw new Error('no Phone field in the panel')
      await phone.click({ clickCount: 3 })
      await f.page.keyboard.type('030 999')
      await f.key('Enter')
      await f.until('the phone kept', async () => (await f.read(() => [...document.querySelectorAll('[aria-label="Phone"]')].at(-1)?.value ?? [...document.querySelectorAll('[aria-label="Phone"]')].at(-1)?.textContent)) === '030 999', 5000)
      if ((await steps(f)) !== before + 1) throw new Error(`a value typed should be one undo step, it took ${(await steps(f)) - before}`)
    },
  },
]

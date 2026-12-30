// Bundles as a place (D-538 phase 2 steps 3 and 5) as situations (D-472, docs/specs/situations.md): opened from the
// address, beside the canvas and as the page; a bundle added and its record written, then taken out; adding and taking
// out refused by the rules, said at the foot with nothing changed; a bundle's type changed here and put back as its file
// has it (`back to Sell's`), and that refused.
import type { Situation } from '../../../situations/situation'

type S = Parameters<NonNullable<Situation['steps']>>[0]

// On Sell's page: added, then one of its types picked by its row (its name, then its meaning).
const addSell = async (s: S) => {
  await s.press('add to this workspace')
  await s.sees('take it out')
}
const pickType = (s: S, name: string) =>
  s.until(`${name} should open`, async () => {
    if (await s.read((n) => document.querySelector('[data-type-pane] h2')?.textContent?.trim() === n, name)) return true
    await s.read((n) => [...document.querySelectorAll<HTMLElement>('article[aria-label="Sell"] button, article[aria-label="Sell"] [role=button]')].find((b) => b.textContent?.trim().startsWith(n))?.click(), name)
    return false
  })
// Its pane's `edit`, its name written anew.
const renameType = async (s: S, to: string) => {
  await s.press('edit')
  await s.until('its name should be there to change', () => s.read(() => !!document.querySelector('[data-type-pane] [aria-label="Its name"]')))
  await s.read(() => {
    const f = document.querySelector<HTMLInputElement | HTMLTextAreaElement>('[data-type-pane] [aria-label="Its name"]')
    f?.focus()
    f?.select()
  })
  await s.type(to)
  await s.key('Enter')
}
const paneName = (s: S) => s.read(() => document.querySelector('[data-type-pane] h2')?.textContent?.trim() ?? '')

const situations: Situation[] = [
  {
    name: 'a bundle’s skills come slowly to its page',
    system: 'bundles',
    page: 'workspace',
    path: '/workspaces/pazar?page=bundles&bundle=founder',
    given: { faults: ['code:their skills:slow:3000'] },
    sees: 'Test an idea’s page whole at once, its types and words; its skills join under them when they come.',
    steps: async (s) => {
      await s.sees('segment', 2500)
      await s.sees('/compare', 10_000)
    },
    covers: ['part:bundles: their skills:waits'],
    from: 'D-538',
  },
  {
    name: 'a bundle’s skills can’t come to its page',
    system: 'bundles',
    page: 'workspace',
    path: '/workspaces/pazar?page=bundles&bundle=founder',
    given: { faults: ['code:their skills:fails'] },
    sees: 'Test an idea’s page as ever, with no skills; nothing says so. The agent reads a skill of it as a plain message.',
    steps: async (s) => {
      await s.sees('segment', 8000)
      s.check('nothing should say the skills failed', !(await s.read(() => /didn’t (come|open)|couldn’t/.test(document.body.innerText))))
    },
    covers: ['part:bundles: their skills:fails'],
    from: 'D-538',
  },
  {
    name: 'bundles: beside the canvas, the list',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?place=bundles',
    sees: 'Bundles beside the canvas: All, and how they link; in this workspace Test an idea and Made here (Pazar’s Supplier); you could add the other three.',
    steps: async (s) => {
      await s.sees('All, and how they link')
      await s.sees('Test an idea')
      await s.sees('Made here')
      await s.sees('Build and ship')
    },
    from: 'D-538',
  },
  {
    name: 'bundles: the + menu’s more types…',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: 'In a plane’s `+`, `more types…` its last row: Bundles opens beside the canvas with the bundles you could add (D-538 phase 2 step 4).',
    steps: async (s) => {
      await s.press('Add to the plane')
      await s.until('the + should offer more types…', () => s.read(() => !!document.querySelector('[role=menu] [data-key="more"]')))
      await s.read(() => [...document.querySelectorAll<HTMLElement>('[role=menu] [data-key="more"]')].at(-1)?.click())
      await s.sees('you could add')
      await s.sees('Build and ship')
    },
    from: 'D-538',
  },
  {
    name: 'bundles: as the page, the map',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?page=bundles',
    sees: 'Bundles as the page: the list on the left and the map beside it, a frame a bundle with its types in it.',
    steps: async (s) => {
      await s.sees('All bundles, and how they link')
      await s.until('a frame should hold Sell’s Account', () => s.read(() => !!document.querySelector('section[aria-label="Sell"] [data-type-at]')))
    },
    from: 'D-538',
  },
  {
    name: 'bundles: Sell added, then taken out',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?page=bundles&bundle=sales',
    sees: '`add to this workspace` on Sell’s page: its three types come, it moves under in this workspace, and the page offers `take it out`; taken out, its types go again (none has cards) and it is to add once more.',
    steps: async (s) => {
      await addSell(s)
      await s.sees('Types with cards stay.')
      await s.press('take it out')
      await s.sees('add to this workspace')
      s.check('nothing of Sell stays', !(await s.read(() => document.body.textContent?.includes('stays:'))))
    },
    from: 'D-538',
  },
  {
    name: 'bundles: adding refused',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?page=bundles&bundle=sales',
    given: { faults: ['write:bundles:refused'] },
    sees: '`add to this workspace` on Sell’s page, its record refused by the rules: the foot says so, nothing comes, the page still offers to add it.',
    steps: async (s) => {
      await s.press('add to this workspace')
      await s.sees('the server refused it')
      s.check('Sell is still to add', !(await s.read(() => document.body.textContent?.includes('take it out'))))
    },
    covers: ['action:add the bundle *:refused', 'data:bundles:write-refused'],
    from: 'D-538',
  },
  {
    name: 'bundles: taking out refused',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?page=bundles&bundle=founder',
    given: { faults: ['write:workspaces:refused'] },
    sees: '`take it out` on Test an idea’s page, refused by the rules: the foot says so and Test an idea stays.',
    steps: async (s) => {
      await s.press('take it out')
      await s.sees('the server refused it')
      await s.sees('take it out')
    },
    covers: ['action:take out the bundle *:refused'],
    from: 'D-538',
  },
  {
    name: "bundles: a type changed here, put back as Sell has it",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?page=bundles&bundle=sales',
    sees: "Sell added, its Deal renamed Order in its pane: `Changed in this workspace.` and `back to Sell's`; pressed (nothing would go from a card, so nothing is asked), it is Deal again and no longer changed (D-538 phase 2 step 5).",
    steps: async (s) => {
      await addSell(s)
      await pickType(s, 'Deal')
      await renameType(s, 'Order')
      await s.until('it should be Order', async () => (await paneName(s)) === 'Order')
      await s.sees('Changed in this workspace.')
      await s.press("back to Sell's")
      await s.until('it should be Deal again', async () => (await paneName(s)) === 'Deal')
      await s.until('no longer changed', () => s.read(() => !document.body.textContent?.includes('Changed in this workspace.')))
    },
    from: 'D-538',
  },
  {
    name: "bundles: putting a type back refused",
    system: 'cards',
    page: 'workspace',
    // Only the putting back writes a type and a card at once (the field it takes holds a card's value).
    path: '/workspaces/pazar?focus=p-lunch&page=bundles&bundle=sales',
    given: { faults: ['write:cardTypes workspaces/pazar/cards:refused'] },
    sees: "Sell added, its Deal given a Source field, a deal on 01 Lunch given one; `back to Sell's` asks first (Source goes from every card), and put back, the rules refuse it: the foot says so, and Deal still has Source, changed here.",
    steps: async (s) => {
      await addSell(s)
      await pickType(s, 'Deal')
      await s.press('edit')
      await s.until("a new field's name should be there", () => s.read(() => !!document.querySelector('[data-type-pane] [aria-label="A new field\'s name"]')))
      await s.read(() => document.querySelector<HTMLElement>('[data-type-pane] [aria-label="A new field\'s name"]')!.focus())
      await s.type('Source\n')
      await s.sees('Changed in this workspace.')
      await s.read(() => [...document.querySelectorAll<HTMLElement>('[aria-label="Close Bundles"]')].at(-1)?.click())
      await s.until('Bundles should close', () => s.read(() => !document.querySelector('[data-type-pane]')))
      await s.press('Add to the plane')
      await s.until('Deal should be in the +', () => s.read(() => !!document.querySelector('[data-learn="plus-menu"] [data-key="ct-deal"]')))
      await s.read(() => [...document.querySelectorAll<HTMLElement>('[data-learn="plus-menu"] [data-key="ct-deal"]')].at(-1)?.click())
      await s.until("the new deal's title should have the keyboard", () => s.read(() => !!document.activeElement?.closest('aside[role=dialog]')))
      await s.type('Acme lunch\n')
      // Named, and its panel shut: opened again by a press on it.
      // Its panel holds only what it has: `+ source` in its Add row offers the field.
      await s.until('its Source should be there', async () => {
        if (await s.read(() => !!document.querySelector('aside[role=dialog] [aria-label="Source"]'))) return true
        if (await s.read(() => {
          const b = [...document.querySelectorAll<HTMLElement>('aside[role=dialog] button')].find((e) => e.textContent?.replace(/\s/g, '') === '+source')
          b?.click()
          return !!b
        })) return false
        const at = await s.read(() => {
          const r = [...document.querySelectorAll<HTMLElement>('[data-target^="card:"]')].filter((e) => e.textContent?.includes('Acme lunch')).at(-1)?.getBoundingClientRect()
          return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 }
        })
        if (at) await (s.page as { mouse: { click: (x: number, y: number) => Promise<void> } }).mouse.click(at.x, at.y)
        return false
      })
      await s.read(() => document.querySelector<HTMLElement>('aside[role=dialog] [aria-label="Source"]')!.focus())
      await s.type('Fair\n')
      await s.until('the deal should hold its Source', () => s.read(() => document.querySelector<HTMLInputElement>('aside[role=dialog] [aria-label="Source"]')?.value === 'Fair'))
      await s.press('Add to the plane')
      await s.until('the + should offer more types…', () => s.read(() => !!document.querySelector('[role=menu] [data-key="more"]')))
      await s.read(() => [...document.querySelectorAll<HTMLElement>('[role=menu] [data-key="more"]')].at(-1)?.click())
      // Sell's row in the list (its words and its count of types).
      await s.until('Sell should open', async () => {
        if (await s.read(() => !!document.querySelector('article[aria-label="Sell"]'))) return true
        await s.read(() => [...document.querySelectorAll<HTMLElement>('button, [role=button]')].find((e) => /^Sell\d/.test(e.textContent?.trim() ?? ''))?.click())
        return false
      })
      await pickType(s, 'Deal')
      await s.press("back to Sell's")
      await s.sees('these go from every card: Source')
      await s.press('put it back')
      await s.sees('the server refused it')
      await s.sees('Changed in this workspace.')
    },
    covers: ['action:put * back as * has it:refused'],
    from: 'D-538',
  },
  {
    name: 'Bundles as the page: its code comes slowly',
    system: 'places',
    page: 'workspace',
    path: '/workspaces/pazar?page=bundles',
    given: { faults: ['code:bundles:slow:3000'] },
    sees: 'Bundles’ name with its arrows and `×`, soft lines where its list will be; then the list.',
    steps: async (s) => {
      await s.until('its head should be there before its list', () => s.read(() => !!document.querySelector('[data-learn="page-bundles"] button[aria-label="Close Bundles"]')))
      await s.sees('All, and how they link')
    },
    covers: ['part:bundles:waits'],
    from: 'D-538',
  },
  {
    name: 'Bundles’ code can’t be fetched',
    system: 'places',
    page: 'workspace',
    path: '/workspaces/pazar?page=bundles',
    given: { faults: ['code:bundles:fails'] },
    sees: 'Under Bundles’ name why, with `try again`; `×` still closes it.',
    steps: async (s) => {
      await s.sees('try again')
      s.check('its way back', await s.read(() => !!document.querySelector('[data-learn="page-bundles"] button[aria-label="Close Bundles"]')))
    },
    covers: ['part:bundles:fails'],
    from: 'D-538',
  },
]

export default situations

// Card types made by people (D-499 step 3.1, docs/specs/card-types.md) as situations (D-472, docs/specs/situations.md):
// the window opened from a plane's `+`, a type named in it, and that type's card in the `+`; a viewer reads the types,
// and an editor reads the Founder pack's (`see its type…`, never `edit`); Settings' page of them, opening one over itself;
// on Pazar, kept as every moved workspace (D-499's move), a card's type changed, and each write of the window and of a
// card's type refused by the rules; the window's code slow and failing.
import type { Situation } from '../../../situations/situation'

// Pressed in the page by its selector: the menu's rows and the side list's item say their words in capitals.
const click = (sel: string) => {
  const all = document.querySelectorAll<HTMLElement>(sel)
  all[all.length - 1]?.click()
  return all.length > 0
}

// A right-click on the plane's last card (a customer, problem or idea of the Founder pack on 01 Lunch).
const rightClickLastCard = () => {
  const card = [...document.querySelectorAll('[data-target^="card:"]')].at(-1)
  const r = card?.getBoundingClientRect()
  if (r) card!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 2 }))
}
// The menu's row for the card's type, and what it says (its label, without its icon's words).
const TYPE_ROW = '[role=menu] [data-key="type"]'
const rowWords = (sel: string) => document.querySelector(sel)?.textContent?.trim().toLowerCase() ?? ''

type S = Parameters<NonNullable<Situation['steps']>>[0]

// A card's right-click on 01 Lunch, its `change type…`, `idea` picked and `make it an idea` pressed: what each retype
// situation does, the write landing or refused.
// The problem's right-click and its `change type…` pressed: the window asked for.
const askRetype = async (s: S) => {
  await s.sees('Delivery lunch is greasy')
  await s.read(() => {
    const card = [...document.querySelectorAll('[data-target="card:r-greasy"]')].at(-1)
    const r = card?.getBoundingClientRect()
    if (r) card!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 2 }))
  })
  await s.until('its menu should offer change type…', () => s.read(() => !!document.querySelector('[role=menu] [data-key="retype"]')))
  await s.read(click, '[role=menu] [data-key="retype"]')
}
const retypeGreasy = async (s: S) => {
  await askRetype(s)
  await s.sees('Make Delivery lunch is greasy')
  await s.until('the window should offer idea', () =>
    s.read(() => {
      const b = [...document.querySelectorAll<HTMLElement>('[role=dialog] button, [role=dialog] [role=tab], [role=dialog] [role=radio]')].filter((e) => e.textContent?.trim().toLowerCase() === 'idea').at(-1)
      b?.click()
      return !!b
    }),
  )
  await s.press('make it an idea')
}
const typeOf = (s: S) =>
  s.read(() => {
    const at = [...document.querySelectorAll('[data-target="card:r-greasy"]')].at(-1)
    return (at?.matches('[data-type]') ? at : at?.querySelector('[data-type]'))?.getAttribute('data-type') ?? null
  })

// The + menu's `card types…` pressed on 01 Lunch.
const openTypes = async (s: S, ready = 'Office workers') => {
  await s.sees(ready)
  await s.press('Add to the plane')
  await s.until('the + menu should offer card types…', () => s.read(() => !!document.querySelector('[data-learn="plus-menu"] [data-key="types"]')))
  await s.read(click, '[data-learn="plus-menu"] [data-key="types"]')
}

// `Sell` ticked on `what you do here` with a write refused: the foot says so, nothing ticked, nothing brought.
async function sellRefused(s: S) {
  await openTypes(s)
  await s.press('what you do here')
  await s.sees('Tick all that fit')
  await s.read(() => (document.querySelector('[role=dialog] [data-value="sell"]') as HTMLElement | null)?.click())
  await s.sees('the server refused it')
  await s.until('Sell should not stay ticked', () => s.read(() => document.querySelector('[role=dialog] [data-value="sell"]')?.getAttribute('aria-checked') === 'false'))
  s.check('no Accounts brought', !(await s.read(() => document.querySelector('[role=dialog]')?.textContent?.includes('Accounts'))))
}

// The card types window on Pazar's own type, Supplier (the stage's seed).
const openSupplier = async (s: S) => {
  await openTypes(s)
  await s.sees('how they link')
  await s.until('the window should list Suppliers', () =>
    s.read(() => {
      const b = [...document.querySelectorAll<HTMLElement>('[role=dialog] button, [role=dialog] [role=option], [role=dialog] a')].filter((e) => e.textContent?.trim().toLowerCase() === 'suppliers').at(-1)
      b?.click()
      return !!b
    }),
  )
  await s.until('the window should show Supplier', () => s.read(() => !!document.querySelector('[aria-label="Its name"]')))
}

// The window's map of how the types link (D-517), Supplier picked on it and linked to the idea from the list under it (the
// keyboard's way; the drag is tests/flows/card-types.flow.mjs').
const LINK = '[data-link="ct-supplier>idea"]'
const openMap = async (s: S) => {
  await openTypes(s)
  await s.sees('how they link')
  await s.press('how they link')
  await s.until('the map should show Supplier', () => s.read(() => !!document.querySelector('[data-type-map] [data-type="ct-supplier"]')))
}
const linkSupplier = async (s: S) => {
  await openMap(s)
  await s.read(click, '[data-type-map] [data-type="ct-supplier"]')
  await s.until('link it to… should open', () => s.read(click, '[aria-label="Link Supplier to"]'))
  await s.until('idea should be picked', () =>
    s.read(() => {
      const o = [...document.querySelectorAll<HTMLElement>('[role=option], [role=menuitem]')].filter((e) => e.textContent?.trim().toLowerCase() === 'idea').at(-1)
      o?.click()
      return !!o
    }),
  )
}

// Pazar's Bakery Lenz (a Grocer, a type with a list inside; the stage's seed) on 02 Product, its panel open: its one row,
// Croissant, under PRODUCTS.
const openCard = async (s: S, id: string, title: string) => {
  await s.sees(title)
  // A real press on it, on its band when it holds cards (a drag is ready from there, so a made-up event won't do).
  await s.until(`${title}'s panel should open`, async () => {
    if (await s.read(inPanel, title)) return true
    const at = await s.read((sel) => {
      const el = [...document.querySelectorAll<HTMLElement>(sel)].at(-1)
      const r = (el?.querySelector('[data-learn="package-band"]') ?? el)?.getBoundingClientRect()
      return r && { x: r.x + r.width / 2, y: r.y + Math.min(r.height / 2, 30) }
    }, `[data-target="card:${id}"]`)
    if (at) await (s.page as { mouse: { click: (x: number, y: number) => Promise<void> } }).mouse.click(at.x, at.y)
    return false
  })
}
const openLenz = async (s: S) => {
  await openCard(s, 'w-lenz', 'Bakery Lenz')
  await s.until('its row should be there', () => s.read(() => !!document.querySelector('aside[role=dialog]')?.textContent?.includes('Croissant')))
}
const inPanel = (words: string) => !!document.querySelector('aside[role=dialog]')?.textContent?.includes(words)
// A row's buttons in the panel say what they do on hover (`title`), not in words.
const pressTitled = (s: S, title: string) => s.until(`${title} should be pressed`, () => s.read(click, `aside[role=dialog] [title="${title}"]`))

// `+ new type` in the window, described to the agent (its dev stub): the windows go, its preview holds a card of the type.
const describeFarm = async (s: S) => {
  await s.until('a new type should be describable', async () => {
    if (await s.read(() => !!document.querySelector('[aria-label="What the new type is for"]'))) return true
    await s.press('+ new type')
    return false
  })
  await s.read(() => document.querySelector<HTMLElement>('[aria-label="What the new type is for"]')!.focus())
  await s.type('Farms: price per box, boxes a week')
  await s.press('describe it')
  await s.until('the agent should show a card of it', () => s.read(() => !!document.querySelector('[data-type-sample="ct-farm"] [data-type]')))
  await s.until('no window should be left over it', () => s.read(() => !document.querySelector('[role=dialog][aria-modal=true]')))
}

const situations: Situation[] = [
  {
    name: 'card types: a type made from the + joins the +',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: "01 Lunch in focus; the + menu's `card types…` opens the window on the customer, `+ new type` named Partner makes it, and Partner joins the + as a small card in its colour.",
    steps: async (s) => {
      await s.sees('Office workers')
      await s.press('Add to the plane')
      await s.until('the + menu should offer card types…', () => s.read(() => !!document.querySelector('[data-learn="plus-menu"] [data-key="types"]')))
      await s.read(click, '[data-learn="plus-menu"] [data-key="types"]')
      await s.sees('how they link')
      await s.press('+ new type')
      await s.type('Partner\n')
      await s.until('the window should show Partner', () => s.read(() => !!document.querySelector('[aria-label="Its name"]')))
      await s.key('Escape')
      await s.until('the window should close', () => s.read(() => !document.querySelector('[role=dialog]')))
      await s.press('Add to the plane')
      await s.until('Partner should be in the +', () => s.read(() => !!document.querySelector('[data-learn="plus-menu"] [data-key="ct-partner"]')))
    },
    from: 'D-499',
  },
  {
    name: 'card types: one described, the agent shows it before it is made',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch&agentStub=1',
    sees: "01 Lunch in focus, the agent's box open over it: a new card type, Farm, as a card of it with its two fields, waiting to be applied.",
    steps: async (s) => {
      await openTypes(s)
      await s.sees('how they link')
      await describeFarm(s)
    },
    from: 'D-517',
  },
  {
    name: 'card types: one described from Settings, which gives way to the agent',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?agentStub=1',
    sees: "Settings and the card types window over it closed, the agent's box open with the type it proposes.",
    steps: async (s) => {
      await s.until('the settings button should be there', () => s.read(() => !!document.querySelector('button[aria-label^="Settings"]')))
      await s.read(click, 'button[aria-label^="Settings"]')
      await s.press('card types')
      await s.sees('made here')
      await s.press('+ new type')
      await describeFarm(s)
    },
    from: 'D-517',
  },
  {
    name: 'card types: a type made to hold cards and to keep a list, a card of it given a row',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: "The window on Supplier: `holds cards` and `a list inside` ticked (its rows called `item`, the list's name and fields under it); then a Supplier drawn as a frame from the + (D-531), its panel open, and `+ item` there adds Eggs.",
    steps: async (s) => {
      await openSupplier(s)
      const box = (label: string) => `[role=dialog] [aria-label="${label}"]`
      const ticked = (label: string) => s.read((sel) => document.querySelector(sel)?.getAttribute('aria-checked') === 'true', box(label))
      await s.read(click, box('Supplier holds cards'))
      await s.until('holds cards should be ticked', () => ticked('Supplier holds cards'))
      await s.read(click, box('Supplier has a list inside'))
      await s.until('a list inside should be ticked', () => ticked('Supplier has a list inside'))
      await s.until("the list's row name should show", () => s.read(() => !!document.querySelector('[aria-label="What one row is called"]')))
      await s.key('Escape')
      await s.until('the window should close', () => s.read(() => !document.querySelector('[role=dialog]')))
      await s.press('Add to the plane')
      await s.until('Supplier should be in the +', () => s.read(() => !!document.querySelector('[data-learn="plus-menu"] [data-key="ct-supplier"]')))
      await s.read(click, '[data-learn="plus-menu"] [data-key="ct-supplier"]')
      // A type that holds cards is drawn (D-531): a frame dragged on the plane, then it's selected with its panel open.
      await s.until('the pointer should draw a supplier', () => s.read(() => !!document.querySelector('[aria-label="Draw a supplier"]')))
      const area = await s.read(() => {
        const r = document.querySelector('[aria-label="Draw a supplier"]')!.getBoundingClientRect()
        return { x: r.left + r.width * 0.7, y: r.top + r.height * 0.7 }
      })
      const mouse = (s.page as { mouse: { move: (x: number, y: number, o?: object) => Promise<void>; down: () => Promise<void>; up: () => Promise<void> } }).mouse
      await mouse.move(area.x, area.y)
      await mouse.down()
      await mouse.move(area.x + 80, area.y + 60, { steps: 4 })
      await mouse.move(area.x + 160, area.y + 120, { steps: 4 })
      await mouse.up()
      await s.sees('Supplier 1')
      // The section's add: `+` and its word, no space between them in the page.
      await s.until("its panel's + item should be pressed", () =>
        s.read(() => {
          const b = [...document.querySelectorAll<HTMLElement>('aside[role=dialog] button')].filter((e) => e.textContent?.replace(/\s/g, '') === '+item').at(-1)
          b?.click()
          return !!b
        }),
      )
      await s.until("the row's name field should have the keyboard", () => s.read(() => document.activeElement?.getAttribute('aria-label') === "A new item's name"))
      await s.type('Eggs\n')
      await s.sees('Eggs')
    },
    from: 'D-499',
  },
  {
    name: 'card types: a type given a plan and tested, like a problem',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: 'The window on Supplier: `what it is like` says a problem, `can be tested` ticked with it, then `has a plan`, its card beside them rated and tested; then in an idea’s panel, what it solves picked from problems and suppliers.',
    steps: async (s) => {
      await openSupplier(s)
      const ticked = (label: string) => s.until(`${label} should be ticked`, () => s.read((sel) => document.querySelector(sel)?.getAttribute('aria-checked') === 'true', `[role=dialog] [aria-label="${label}"]`))
      await s.read(click, '[role=dialog] [aria-label="What Supplier is like"]')
      await s.until('a problem should be among what it can be like', () =>
        s.read(() => {
          const row = [...document.querySelectorAll<HTMLElement>('[role=option]')].find((e) => e.textContent?.includes('a problem'))
          row?.click()
          return !!row
        }),
      )
      await ticked('Supplier can be tested')
      await s.read(click, '[role=dialog] [aria-label="Supplier has a plan"]')
      await ticked('Supplier has a plan')
      await s.key('Escape')
      await s.until('the window should close', () => s.read(() => !document.querySelector('[role=dialog]')))
      await openCard(s, 'i-preorder', 'Home cooks sell')
      await s.until('its problem should be there to pick', () =>
        s.read(() => {
          const b = [...document.querySelectorAll<HTMLElement>('aside[role=dialog] button')].find((e) => e.textContent?.trim().toLowerCase().replace(/^\+\s*/, '') === 'problem')
          b?.click()
          return !!b
        }),
      )
      await s.until('the list should take suppliers beside problems', () => s.read(() => [...document.querySelectorAll('input, textarea')].some((i) => /problems, suppliers/i.test(i.getAttribute('placeholder') ?? ''))))
    },
    covers: [],
    from: 'D-523, D-525',
  },
  {
    name: 'card types: a matrix of every card of one, its list unfolded into rows',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=m-cover',
    sees: "The matrix's setup on rows, GROCERS picked and `grocers into their products` ticked, opened all: Bakery Lenz and Corner Market down the side, Croissant and Baguette rows of their own under them.",
    steps: async (s) => {
      await s.press('setup')
      const pick = (words: string) =>
        s.until(`the setup should offer ${words}`, () =>
          s.read((w) => {
            const b = [...document.querySelectorAll<HTMLElement>('button, [role=option], [role=radio], [role=checkbox]')].filter((e) => (e.textContent ?? '').trim().toLowerCase().startsWith(w) || e.getAttribute('aria-label')?.toLowerCase() === w).at(-1)
            b?.click()
            return !!b
          }, words),
        )
      await pick('grocers')
      await s.sees('Bakery Lenz')
      await pick('grocers into their products')
      await pick('open all')
      await s.sees('Croissant')
      await s.sees('Baguette')
    },
    from: 'D-499',
  },
  {
    name: "card types: a plane's filter hides one of them",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-product',
    sees: "02 Product's filter open, its SHOW listing grocers and routes after the Founder pack's; grocers unticked: Bakery Lenz and Corner Market gone, Morning round still there.",
    steps: async (s) => {
      await s.sees('Bakery Lenz')
      await s.read(click, 'button[title="what this plane shows"]')
      await s.until('SHOW should list grocers', () => s.read(() => !!document.querySelector('[data-learn="filter-strip"] [data-key="ct-grocer"]')))
      await s.read(click, '[data-learn="filter-strip"] [data-key="ct-grocer"]')
      await s.until('the grocers should go', () => s.read(() => !document.querySelector('[data-target="card:w-lenz"]') && !!document.querySelector('[data-target="card:w-route"]')))
    },
    from: 'D-499',
  },
  {
    name: 'card types: a workspace made to learn from people too, then Pazar’s own brought in',
    system: 'cards',
    page: 'workspaces',
    path: '/workspaces',
    sees: 'A new workspace named with `Learn from people` ticked under its name beside `Test an idea` (D-530), its types shown as marks; opened, Settings → card types lists its four beside the six; `bring types in`, `a workspace`, lists Pazar’s own, and brought, its Supplier is shown.',
    steps: async (s) => {
      await s.sees('Your workspaces')
      await s.press('+ new')
      await s.type('Kitchen robots')
      await s.press('Learn from people')
      await s.sees('10 card types to start')
      await s.press('create Kitchen robots')
      await s.until('the workspace should open', () => s.read(() => /^\/workspaces\/.+/.test(location.pathname) && !!document.querySelector('button[aria-label^="Settings"]')), 10000)
      // The new page's gear, once the curtain is off it (the page left has one too).
      await s.until('the new workspace should be shown', () => s.read(() => !document.body.textContent?.includes('Your workspaces') && !!document.querySelector('button[aria-label^="Settings"]') && !!(window as unknown as { __curtain?: { getState: () => { revealed: boolean } } }).__curtain?.getState().revealed))
      await s.read(() => (document.querySelector('button[aria-label^="Settings"]') as HTMLElement).click())
      await s.press('card types')
      await s.sees('Interviews')
      await s.sees('Findings')
      await s.press('bring types in')
      await s.sees('my types')
      await s.press('a workspace')
      await s.sees('Suppliers')
      await s.press('bring in 3 types')
      await s.until('Pazar’s first should be shown', () => s.read(() => (document.querySelector('[aria-label="Its name"]') as HTMLInputElement | null)?.value === 'Supplier'))
    },
    from: 'D-522',
  },
  {
    name: 'card types: what a new workspace can start with, slow to come',
    system: 'cards',
    page: 'workspaces',
    path: '/workspaces',
    given: { faults: ['code:packs:slow:3000'] },
    sees: 'The new tile under its name: soft lines where the use cases will stand, then the use cases; `Sell` ticked, it is made and opens.',
    steps: async (s) => {
      await s.sees('Your workspaces')
      await s.press('+ new')
      await s.type('Kitchen robots')
      await s.until('soft lines should stand on the tile', () => s.read(() => !!document.querySelector('[aria-label="What it can start with, coming"]')))
      await s.press('Sell')
      await s.sees('9 card types to start')
      await s.press('create Kitchen robots')
      await s.until('the workspace should open', () => s.read(() => /^\/workspaces\/.+/.test(location.pathname)), 10000)
    },
    covers: ['part:packs:waits'],
    from: 'D-530',
  },
  {
    name: 'card types: what a new workspace can start with can’t come, and it is still made',
    system: 'cards',
    page: 'workspaces',
    path: '/workspaces',
    given: { faults: ['code:packs:fails'] },
    sees: 'The new tile under its name: the red lamp, why, and `try again` where the use cases would stand; `create` still makes it, testing an idea, and it opens.',
    steps: async (s) => {
      await s.sees('Your workspaces')
      await s.press('+ new')
      await s.type('Kitchen robots')
      await s.sees('try again')
      await s.press('create Kitchen robots')
      await s.until('the workspace should open', () => s.read(() => /^\/workspaces\/.+/.test(location.pathname)), 10000)
    },
    covers: ['part:packs:fails'],
    from: 'D-530',
  },
  {
    name: 'card types: the ones you kept, still coming',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['listen:my card types:hangs'] },
    sees: '`bring types in`, `my types`: soft lines where the types will stand, another workspace still there to pick.',
    steps: async (s) => {
      await openTypes(s)
      await s.sees('how they link')
      await s.press('+ bring types in')
      await s.press('my types')
      await s.until('soft lines should stand there', () => s.read(() => !!document.querySelector('[role=dialog] [aria-label="Card types coming"]')))
      await s.press('a workspace')
      await s.until('another workspace should be offered', () => s.read(() => /which workspace|no other workspace/i.test(document.querySelector('[role=dialog]')?.textContent ?? '')))
    },
    covers: ['said:src/views/workspace/cardTypes/BringTypes.tsx:Soft'],
    from: 'D-522',
  },
  {
    name: 'card types: the ones you kept can’t be read',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['listen:my card types:fails'] },
    sees: '`bring types in`, `my types`: the red lamp and that they couldn’t be read; another workspace still there to pick.',
    steps: async (s) => {
      await openTypes(s)
      await s.sees('how they link')
      await s.press('+ bring types in')
      await s.press('my types')
      await s.sees('couldn’t be read')
      await s.press('a workspace')
      await s.until('another workspace should be offered', () => s.read(() => /which workspace|no other workspace/i.test(document.querySelector('[role=dialog]')?.textContent ?? '')))
    },
    covers: ['said:src/views/workspace/cardTypes/BringTypes.tsx:Failed'],
    from: 'D-522',
  },
  {
    name: 'card types: bringing in, its page slow to come',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['code:bringing in:slow:3000'] },
    sees: '`+ bring types in` picked: soft lines in the window, then where to bring them from.',
    steps: async (s) => {
      await openTypes(s)
      await s.sees('how they link')
      await s.press('+ bring types in')
      await s.until('soft lines should stand there', () => s.read(() => !!document.querySelector('[role=dialog] [aria-label="Card types coming"]')))
      await s.sees('my types')
    },
    covers: ['part:card types: bringing in:waits'],
    from: 'D-522',
  },
  {
    name: 'card types: bringing in, its page can’t come',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['code:bringing in:fails'] },
    sees: '`+ bring types in` picked: the red lamp, why, and `try again`; the types in the list still open.',
    steps: async (s) => {
      await openTypes(s)
      await s.sees('how they link')
      await s.press('+ bring types in')
      await s.sees('try again')
      await s.press('problems')
      await s.until('a type should still open', () => s.read(() => !document.querySelector('[role=dialog]')?.textContent?.includes('try again')))
    },
    covers: ['part:card types: bringing in:fails'],
    from: 'D-522',
  },
  {
    name: 'card types: a viewer reads them and changes nothing',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { person: 'viewer' },
    sees: "A viewer's right-click on a card offers `see its type…`; the window reads the card's type, with no `+ new type` and nothing to type in.",
    steps: async (s) => {
      await s.sees('Office workers')
      await s.read(rightClickLastCard)
      await s.until('its menu should offer its type', () => s.read((sel) => !!document.querySelector(sel), TYPE_ROW))
      s.check('a viewer should be offered see its type…', (await s.read(rowWords, TYPE_ROW)) === 'see its type…')
      await s.read(click, TYPE_ROW)
      await s.sees('how they link')
      s.check('a viewer should get no + new type', !(await s.read(() => document.body.textContent?.toLowerCase().includes('+ new type'))))
    },
    from: 'D-499',
  },
  {
    name: "card types: an editor reads the Founder pack's types, never edits them",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: "An editor's right-click on a card of the Founder pack offers `see its type…` (only a workspace's own type offers `edit its type…`); Bundles opens as the page with it picked in Test an idea, read, with no `edit` (D-538 phase 2 step 4).",
    steps: async (s) => {
      await s.sees('Office workers')
      await s.read(rightClickLastCard)
      await s.until('its menu should offer its type', () => s.read((sel) => !!document.querySelector(sel), TYPE_ROW))
      s.check("an editor should be offered see its type… on a Founder pack's card", (await s.read(rowWords, TYPE_ROW)) === 'see its type…')
      await s.read(click, TYPE_ROW)
      await s.until('Bundles should show the type', () => s.read(() => !!document.querySelector('[data-type-pane]')))
      await s.sees('Test an idea')
      s.check('the six offer no edit', !(await s.read(() => [...document.querySelectorAll('[data-type-pane] button')].some((b) => b.textContent?.trim().toLowerCase() === 'edit'))))
    },
    from: 'D-499',
  },
  {
    name: 'card types: Settings lists them and opens one over itself',
    system: 'settings',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'Settings → card types: what the workspace is for with `change` (D-530), the Founder bundle with each type’s count, `made here` with `+ new type`; a type’s `open` shows it in the card types window over Settings, and Escape comes back to the list.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      // The gear says who waits to join after its name (`Settings, 1 waiting`).
      await s.until('the gear should be there', () => s.read(() => !!document.querySelector('button[aria-label^="Settings"]')))
      await s.read(() => (document.querySelector('button[aria-label^="Settings"]') as HTMLElement).click())
      await s.press('card types')
      await s.sees('What you do here')
      await s.sees('+ new type')
      const dialogs = () => s.read(() => document.querySelectorAll('[role=dialog]').length)
      const settings = await dialogs()
      // The customers' row's `open`.
      await s.read(() => {
        const rows = [...document.querySelectorAll('[role=dialog] button')].filter((b) => b.textContent?.trim().toLowerCase() === 'open')
        ;(rows[0] as HTMLElement | undefined)?.click()
      })
      await s.until('the card types window should open over Settings', async () => (await dialogs()) > settings)
      await s.sees('a group of people')
      await s.key('Escape')
      await s.until('Escape should close only the card types window', async () => (await dialogs()) === settings)
      await s.sees('What you do here')
    },
    covers: ['path:settings/types'],
    from: 'D-499',
  },
  {
    name: "card types: a card's type changed on a moved workspace",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: 'Pazar keeps its cards in one collection: a problem’s right-click `change type…`, `idea`, `make it an idea`, and the card is an idea where it was.',
    steps: async (s) => {
      await s.sees('Delivery lunch is greasy')
      s.check('the card should start a problem', (await typeOf(s)) === 'problem')
      await retypeGreasy(s)
      await s.until('the card should be an idea', async () => (await typeOf(s)) === 'idea')
    },
    from: 'D-499',
  },
  {
    name: "card types: a card's type change refused",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['write:cards:refused'] },
    sees: 'The rules refuse the change: the foot says it couldn’t make the card an idea, and the card is still a problem.',
    steps: async (s) => {
      await retypeGreasy(s)
      await s.sees('the server refused it')
      await s.until('the card should be a problem again', async () => (await typeOf(s)) === 'problem')
    },
    covers: ['action:make * *:refused'],
    from: 'D-499',
  },
  {
    name: 'card types: a type’s change refused',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['write:cardTypes:refused'] },
    sees: 'Supplier renamed Grower in the window: the rules refuse it, the foot says so, and the type is still Supplier (its list says Suppliers).',
    steps: async (s) => {
      await openSupplier(s)
      await s.read(() => {
        const f = document.querySelector<HTMLInputElement | HTMLTextAreaElement>('[aria-label="Its name"]')
        f?.focus()
        f?.select()
      })
      await s.type('Grower')
      await s.key('Enter')
      await s.sees('the server refused it')
      s.check('its list should still say Suppliers', await s.read(() => [...document.querySelectorAll('[role=dialog] button, [role=dialog] [role=option], [role=dialog] a')].some((e) => e.textContent?.trim().toLowerCase() === 'suppliers')))
    },
    covers: ['action:change the card type *:refused', 'data:cardTypes:write-refused'],
    from: 'D-499',
  },
  {
    name: 'card types: two types linked on the map',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: 'The window’s `how they link`: Supplier pressed and linked to the idea from the list under the map; the new link is picked, its kind, `every supplier needs one` and its name on the idea under it.',
    steps: async (s) => {
      await linkSupplier(s)
      await s.until('the new link should be picked', () => s.read((sel) => document.querySelector(sel)?.getAttribute('aria-pressed') === 'true', LINK))
      await s.sees('every supplier needs one')
    },
    from: 'D-517',
  },
  {
    name: 'card types: a link between types refused',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['write:cardTypes:refused'] },
    sees: 'Supplier linked to the idea on the map: the rules refuse it, the foot says so, and the map has no such link.',
    steps: async (s) => {
      await linkSupplier(s)
      await s.sees('the server refused it')
      await s.until('the link should be gone', async () => !(await s.read((sel) => !!document.querySelector(sel), LINK)))
    },
    from: 'D-517',
  },
  {
    name: 'card types: a viewer reads the map of types',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { person: 'viewer' },
    sees: 'A viewer’s `see its type…` opens Bundles; `All bundles` shows the map, every bundle a frame of its types; Made here’s page offers nothing to add, take out or change (D-538 phase 2 step 4).',
    steps: async (s) => {
      await s.sees('Office workers')
      await s.read(rightClickLastCard)
      await s.until('its type should be pressed', () => s.read(click, TYPE_ROW))
      await s.until('Bundles should show the type', () => s.read(() => !!document.querySelector('[data-type-pane]')))
      await s.press('All bundles')
      await s.until('the map should hold Made here’s Supplier', () => s.read(() => !!document.querySelector('section[aria-label="Made here"] [data-type-at="ct-supplier"]')))
      await s.read(() => [...document.querySelectorAll<HTMLElement>('section[aria-label="Test an idea"] button')][0]?.click())
      await s.sees('A group of people with the same need')
      s.check('a viewer should not be offered to take it out', !(await s.read(() => document.body.textContent?.toLowerCase().includes('take it out'))))
    },
    from: 'D-517',
  },
  {
    name: "card types: a list's row refused",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-product',
    given: { faults: ['write:items:refused'] },
    sees: "Bakery Lenz's panel on 02 Product: `+ product` and Bread typed, the rules refuse it, the foot says so, and its products are still Croissant alone.",
    steps: async (s) => {
      await openLenz(s)
      await s.until("its panel's + product should be pressed", () =>
        s.read(() => {
          const b = [...document.querySelectorAll<HTMLElement>('aside[role=dialog] button')].filter((e) => e.textContent?.replace(/\s/g, '') === '+product').at(-1)
          b?.click()
          return !!b
        }),
      )
      await s.until("the row's name field should have the keyboard", () => s.read(() => document.activeElement?.getAttribute('aria-label') === "A new product's name"))
      await s.type('Bread\n')
      await s.sees('the server refused it')
      await s.until('Bread should not stay', async () => !(await s.read(inPanel, 'Bread')))
    },
    covers: ['action:add a row:refused', 'action:add * *:refused'],
    from: 'D-499',
  },
  {
    name: "card types: a list's row's change refused",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-product',
    given: { faults: ['write:items:refused'] },
    sees: 'Croissant opened in Bakery Lenz’s panel and renamed Brioche: the rules refuse it, the foot says so, and the row is Croissant again.',
    steps: async (s) => {
      await openLenz(s)
      await pressTitled(s, 'Open Croissant')
      await s.until("the row's name should be there", () => s.read(() => !!document.querySelector('[aria-label="Product\'s name"]')))
      await s.read(() => {
        const f = document.querySelector<HTMLInputElement | HTMLTextAreaElement>('[aria-label="Product\'s name"]')
        f?.focus()
        f?.select()
      })
      await s.type('Brioche')
      await s.key('Enter')
      await s.sees('the server refused it')
      await s.until('the row should be Croissant again', () => s.read(() => document.querySelector<HTMLInputElement>('[aria-label="Product\'s name"]')?.value === 'Croissant'))
    },
    covers: ['action:edit a row:refused', 'action:edit * *:refused'],
    from: 'D-499',
  },
  {
    name: "card types: a list's row's delete refused",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-product',
    given: { faults: ['write:items:refused'] },
    sees: 'Croissant taken out of Bakery Lenz’s panel: the rules refuse it, the foot says so, and Croissant is still there.',
    steps: async (s) => {
      await openLenz(s)
      await pressTitled(s, 'Remove Croissant')
      await s.sees('the server refused it')
      await s.until('Croissant should still be there', () => s.read(inPanel, 'Croissant'))
    },
    covers: ['action:remove a row:refused'],
    from: 'D-499',
  },
  {
    name: "card types: a list's row's match refused",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-product',
    given: { faults: ['write:items:refused'] },
    sees: 'Grocer’s products compared with features in the window; Croissant opened in Bakery Lenz’s panel and matched to a feature: the rules refuse it, the foot says so, and the row matches nothing (D-538).',
    steps: async (s) => {
      await openTypes(s, 'Bakery Lenz')
      await s.until('the window should show Grocer', () =>
        s.read(() => {
          if (document.querySelector(`[aria-label="What Grocer's products are compared with"]`)) return true
          ;[...document.querySelectorAll<HTMLElement>('[role=dialog] button, [role=dialog] [role=option], [role=dialog] a')].filter((e) => e.textContent?.trim().toLowerCase() === 'grocers').at(-1)?.click()
          return false
        }),
      )
      await s.read(click, `[aria-label="What Grocer's products are compared with"]`)
      await s.until('features should be offered', () =>
        s.read(() => {
          const o = [...document.querySelectorAll<HTMLElement>('[role=option]')].find((e) => e.textContent?.trim().toLowerCase() === 'features')
          o?.click()
          return !!o
        }),
      )
      await s.until('the list should be compared with features', () => s.read(() => document.querySelector(`[aria-label="What Grocer's products are compared with"]`)?.textContent?.toLowerCase().includes('features') ?? false))
      await s.key('Escape')
      await openLenz(s)
      await pressTitled(s, 'Open Croissant')
      await s.until('the row should offer a feature to match', () => s.read(click, '[aria-label="The feature Croissant matches"]'))
      // A real press on a feature (the first row is `none`).
      await s.until('a feature should be offered', () => s.read(() => document.querySelectorAll('[role=option]').length > 1))
      const page = s.page as { $$: (sel: string) => Promise<{ click: () => Promise<void> }[]> }
      await (await page.$$('[role=option]'))[1].click()
      await s.sees('the server refused it')
      await s.until('the row should match nothing again', () => s.read(() => document.querySelector('[aria-label="The feature Croissant matches"]')?.textContent?.trim().toLowerCase().startsWith('none') ?? false))
    },
    covers: ['action:match a row:refused'],
    from: 'D-538',
  },
  {
    name: "card types: a list's row of a kind that is no choice any more",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-product',
    sees: "Corner Market's one product, Baguette, is of `bread`, a kind its type no longer offers: its panel counts it and lists it under BREAD, where it opens, as the card's face does.",
    steps: async (s) => {
      await openCard(s, 'w-market', 'Corner Market')
      await pressTitled(s, 'Open Baguette')
      await s.until('Baguette should open', () => s.read(() => document.querySelector<HTMLInputElement>('[aria-label="Product\'s name"]')?.value === 'Baguette'))
    },
    from: 'D-499',
  },
  {
    name: 'card types: what a card holds refused',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-product',
    given: { faults: ['write:cards:refused'] },
    sees: 'Morning round (a Route, a type that holds cards) given Bakery Lenz in its panel: the rules refuse it, the foot says so, and it holds nothing.',
    steps: async (s) => {
      await openCard(s, 'w-route', 'Morning round')
      await s.until('its + card should be pressed', () =>
        s.read(() => {
          const b = [...document.querySelectorAll<HTMLElement>('aside[role=dialog] button')].filter((e) => e.textContent?.replace(/\s/g, '') === '+card').at(-1)
          b?.click()
          return !!b
        }),
      )
      await s.until('the list of cards should offer Bakery Lenz', () => s.read(inPanel, 'Bakery Lenz'))
      await s.until('its field should have the keyboard', () => s.read(() => !!document.activeElement?.matches('aside[role=dialog] input')))
      await s.type('Bakery Lenz')
      // Narrowed to it before Enter picks it.
      await s.until('only Bakery Lenz should be left', () => s.read(() => document.querySelectorAll('aside[role=dialog] [role=option], aside[role=dialog] [role=menuitem]').length === 1))
      await s.key('Enter')
      await s.sees('the server refused it')
      await s.until('it should hold nothing', async () => !(await s.read(inPanel, 'Bakery Lenz')))
    },
    from: 'D-499',
  },
  {
    name: "card types: a made type's field refused",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-product',
    given: { faults: ['write:cards:refused'] },
    sees: "Morning round's Day changed from Monday to Friday in its panel: the rules refuse it, the foot says so, and Day is Monday again.",
    steps: async (s) => {
      await openCard(s, 'w-route', 'Morning round')
      await s.read(() => {
        const f = document.querySelector<HTMLInputElement>('aside[role=dialog] [aria-label="Day"]')
        f?.focus()
        f?.select()
      })
      await s.type('Friday')
      await s.key('Enter')
      await s.sees('the server refused it')
      await s.until('Day should be Monday again', () => s.read(() => document.querySelector<HTMLInputElement>('aside[role=dialog] [aria-label="Day"]')?.value === 'Monday'))
    },
    from: 'D-499',
  },
  {
    name: 'card types: a type’s delete refused',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['write:cardTypes:refused'] },
    sees: 'Supplier’s `delete`, asked and confirmed: the rules refuse it, the foot says so, and Supplier is still in the +.',
    steps: async (s) => {
      await openSupplier(s)
      await s.press('delete')
      await s.press('delete the type')
      await s.sees('the server refused it')
      await s.key('Escape')
      await s.until('the window should close', () => s.read(() => !document.querySelector('[role=dialog]')))
      await s.press('Add to the plane')
      await s.until('Supplier should still be in the +', () => s.read(() => !!document.querySelector('[data-learn="plus-menu"] [data-key="ct-supplier"]')))
    },
    covers: ['action:delete the card type *:refused'],
    from: 'D-499',
  },
  {
    name: "card types: a workspace's own types can't be read",
    system: 'data',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['listen:cardTypes:fails'] },
    sees: "Pazar's own types are part of it: Part of this workspace couldn't be read, with reload and the way back.",
    steps: async (s) => {
      await s.sees('Part of this workspace couldn’t be read')
      await s.sees('back to workspaces')
    },
    covers: ['data:cardTypes:read-fails'],
    from: 'D-499',
  },
  {
    name: "card types: changing a card's type comes slowly",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['code:changing a card’s type:slow:2500'] },
    sees: "A problem's `change type…`: nothing stands in its place while its code comes, then the window asking first; the change goes through.",
    steps: async (s) => {
      await retypeGreasy(s)
      await s.until('the card should be an idea', async () => (await typeOf(s)) === 'idea')
    },
    covers: ['part:card types: changing a card’s type:waits'],
    from: 'D-499',
  },
  {
    name: "card types: changing a card's type can't come",
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['code:changing a card’s type:fails'] },
    sees: "A problem's `change type…`: it says it couldn't be fetched, with `try again`; the card is still a problem.",
    steps: async (s) => {
      await askRetype(s)
      await s.sees('couldn’t be fetched')
      s.check('the card should still be a problem', (await typeOf(s)) === 'problem')
    },
    covers: ['part:card types: changing a card’s type:fails'],
    from: 'D-499',
  },
  {
    name: 'card types: the window comes slowly',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['code:card types: the window:slow:2500'] },
    sees: '`card types…` pressed: nothing stands in its place while its code comes, then the window on Pazar’s first own type.',
    steps: async (s) => {
      await openTypes(s)
      s.check('no window yet while its code comes', !(await s.read(() => document.body.textContent?.includes('how they link'))))
      await s.sees('how they link')
    },
    covers: ['part:card types: the window:waits'],
    from: 'D-499',
  },
  {
    name: 'card types: the window can’t come',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['code:card types: the window:fails'] },
    sees: '`card types…` pressed: it says the window couldn’t be fetched, with `try again`; the plane goes on.',
    steps: async (s) => {
      await openTypes(s)
      await s.sees('couldn’t be fetched')
      await s.sees('Office workers')
    },
    covers: ['part:card types: the window:fails'],
    from: 'D-499',
  },
  {
    name: 'card types: what you do here, selling ticked and unticked',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: 'The window’s `what you do here` (D-530): `Sell` ticked brings Accounts, Deals and Objections into the list; unticked, they go again (none has cards), the six and Pazar’s own still there.',
    steps: async (s) => {
      await openTypes(s)
      await s.press('what you do here')
      await s.sees('Tick all that fit')
      const sell = () => s.read(() => (document.querySelector('[role=dialog] [data-value="sell"]') as HTMLElement | null)?.click())
      await sell()
      await s.sees('Objections')
      await sell()
      await s.until('the sales types should go', () => s.read(() => !document.querySelector('[role=dialog]')?.textContent?.includes('Objections')))
      await s.sees('Suppliers')
      await s.sees('Customers')
    },
    from: 'D-530',
  },
  {
    name: 'card types: what you do here, refused',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['write:cardTypes:refused'] },
    sees: '`Sell` ticked on `what you do here`: the rules refuse its types, the foot says so, and nothing is ticked or brought: no Accounts in the list.',
    steps: (s) => sellRefused(s),
    covers: ['action:what this workspace is for: *:refused'],
    from: 'D-530',
  },
  {
    name: 'card types: what you do here, its record refused',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { faults: ['write:bundles:refused'] },
    sees: '`Sell` ticked on `what you do here`: its types would come, but the record of the bundle installed (D-538) is refused, so the whole step is: the foot says so, nothing is ticked or brought.',
    steps: (s) => sellRefused(s),
    covers: ['data:bundles:write-refused'],
    from: 'D-538',
  },
  {
    name: "card types: the bundles installed can't be read",
    system: 'data',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['listen:bundles:fails'] },
    sees: "What's installed is part of the workspace (D-538): Part of this workspace couldn't be read, with reload and the way back.",
    steps: async (s) => {
      await s.sees('Part of this workspace couldn’t be read')
      await s.sees('back to workspaces')
    },
    covers: ['data:bundles:read-fails'],
    from: 'D-538',
  },
]

export default situations

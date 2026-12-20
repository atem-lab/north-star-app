// A place as the page (D-516, docs/specs/panels.md step 5) as situations (D-472): its list at the left, what's open
// beside it, its actions in the spine; a viewer's has nothing to make.
import type { Situation } from '../../../situations/situation'

const PAGE = (name: string) => `section[role="dialog"][aria-label="${name}"]`
type Touch = { touchscreen: { tap: (x: number, y: number) => Promise<void> } }
const whole = (sel: string) => {
  const r = document.querySelector(sel)?.getBoundingClientRect()
  return !!r && r.right === window.innerWidth && r.top === 0 && getComputedStyle(document.querySelector(sel)!).clipPath === 'none'
}

// A matrix's or a table's first head tapped at its left: what takes it out can't be pressed before, and is seen after.
const tapHead = async (s: Parameters<NonNullable<Situation['steps']>>[0]) => {
  const seen = () =>
    s.read(() => {
      const b = document.querySelector('button[aria-label="Take it out"]')
      return b && [getComputedStyle(b).opacity, getComputedStyle(b).pointerEvents].join(' ')
    })
  await s.until('there should be something to take out', async () => !!(await seen()))
  s.check('it should wait unseen, not to be pressed', (await seen()) === '0 none')
  const [x, y] = await s.read(() => {
    const r = document.querySelector('button[aria-label="Take it out"]')!.parentElement!.getBoundingClientRect()
    return [r.left + r.width / 3, r.top + r.height / 2]
  })
  await (s.page as Touch).touchscreen.tap(x, y)
  await s.until('its head tapped, it should be seen and pressed', async () => (await seen()) === '1 auto')
}

const situations: Situation[] = [
  {
    name: 'Tasks as the page',
    system: 'places',
    page: 'workspace',
    path: '/workspaces/pazar?page=tasks',
    sees: 'The decks as a list at the left, 05 Launch named beside it: its board, its days under it; a new task and the days in the spine.',
    steps: async (s) => {
      await s.until('Tasks should be the whole window', () => s.read(whole, PAGE('Tasks')))
      await s.sees('05 Launch')
      await s.press('Days')
      await s.until('its days should go', () => s.read(() => !document.querySelector('[role=separator][aria-label="The deck and its days"]')))
    },
    from: 'D-516',
  },
  {
    name: 'Docs as the page, put back beside the canvas',
    system: 'places',
    page: 'workspace',
    path: '/workspaces/pazar?page=docs',
    sees: 'The folders at the left, all files beside them; the arrows put Docs back beside the canvas.',
    steps: async (s) => {
      await s.until('Docs should be the whole window', () => s.read(whole, PAGE('Docs')))
      // Its head is drawn again as its code comes (D-458): a press in that moment would land on the one that left.
      await s.until('its folders', () => s.read(() => !!document.querySelector('[aria-label="Delete Pilot"]')))
      await s.press('beside the canvas')
      await s.until('Docs should be a column again', () => s.read((p) => !document.querySelector(p) && !!document.querySelector('aside[aria-label="Docs"]'), PAGE('Docs')))
    },
    from: 'D-516',
  },
  {
    name: 'a viewer’s Tasks page makes nothing',
    system: 'places',
    page: 'workspace',
    path: '/workspaces/pazar?page=tasks',
    given: { person: 'viewer' },
    sees: 'The same page with no new task in the spine, the days still there.',
    steps: async (s) => {
      await s.until('Tasks should be the whole window', () => s.read(whole, PAGE('Tasks')))
      s.check('there should be no new task', await s.read(() => !document.querySelector('button[aria-label="New task"]') && !!document.querySelector('button[aria-label="Days"]')))
    },
    from: 'D-516',
  },
  {
    name: 'Docs on a phone: a folder’s tools are seen before they can be pressed',
    system: 'places',
    page: 'workspace',
    path: '/workspaces/pazar?place=docs',
    given: { device: 'phone' },
    sees: 'Each folder’s row with its rename and delete at its end, how much is in it beside them, nothing over anything.',
    steps: async (s) => {
      await s.until('Pilot’s tools should be seen', () => s.read(() => getComputedStyle(document.querySelector('button[aria-label="Delete Pilot"]')?.parentElement ?? document.body).opacity === '1' && !!document.querySelector('button[aria-label="Delete Pilot"]')))
      s.check(
        'the tools should stand clear of what the row says',
        await s.read(() => {
          const tools = document.querySelector('button[aria-label="Rename Pilot"]')!.parentElement!
          const says = [...tools.parentElement!.querySelectorAll('[data-into] *')].map((e) => e.getBoundingClientRect().right)
          return Math.max(...says) <= tools.getBoundingClientRect().left
        }),
      )
    },
    from: 'D-459',
  },
  {
    name: 'a card’s links on a tablet: taking one out is seen',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { device: 'tablet' },
    sees: 'The card’s panel beside its plane, a `×` at the end of each link and each piece of evidence.',
    steps: async (s) => {
      const card = () =>
        s.read(() => {
          const r = [...document.querySelectorAll('[data-target="card:i-plan"]')].at(-1)?.getBoundingClientRect()
          return r ? [r.left + r.width / 2, r.top + r.height / 2] : null
        })
      await s.until('the card should be there', async () => !!(await card()))
      const [x, y] = (await card())!
      await (s.page as Touch).touchscreen.tap(x, y)
      await s.until('its panel should have a link to take out', () => s.read(() => !!document.querySelector('aside button[title="Unlink"]')))
    },
    from: 'D-221',
  },
  {
    name: 'a matrix on a tablet: a row is taken out only by a `×` that is seen',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar?focus=m-cover',
    given: { device: 'tablet' },
    sees: 'No `×` until a head is tapped, then its own in its corner.',
    steps: async (s) => {
      await tapHead(s)
    },
    from: 'D-212',
  },
  {
    name: 'a table on a tablet: a row is taken out only by a `×` that is seen',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar?focus=t-features',
    given: { device: 'tablet' },
    sees: 'No `×` until a row’s name is tapped, then its own after it.',
    steps: async (s) => {
      await tapHead(s)
    },
    from: 'D-212',
  },
  {
    name: 'Docs on a phone: a folder moved into another from its row',
    system: 'documents',
    page: 'workspace',
    path: '/workspaces/pazar?place=docs',
    given: { device: 'phone' },
    sees: 'Over the list the folders it may go into, under its name; picked, it’s in there.',
    steps: async (s) => {
      const at = (sel: string, words = '') =>
        s.read(([q, w]) => {
          const r = [...document.querySelectorAll<HTMLElement>(q)].find((e) => e.innerText.includes(w))?.getBoundingClientRect()
          return r ? [r.left + r.width / 2, r.top + r.height / 2] : null
        }, [sel, words] as const)
      const tap = async (what: string, sel: string, words?: string) => {
        // Still, or the tap lands where it was (a menu on its way in).
        let was = ''
        await s.until(`${what} should be there, still`, async () => {
          const now = String(await at(sel, words))
          const still = now !== 'null' && now === was
          was = now
          return still && (await s.read(() => !document.getAnimations().some((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime))))
        })
        const [x, y] = (await at(sel, words))!
        await (s.page as Touch).touchscreen.tap(x, y)
      }
      await tap('what moves Research', 'button[aria-label="Move Research into a folder"]')
      await tap('Pilot among its folders', '[role^="menuitem"], [role="option"]', 'Pilot')
      await s.until('Research should be gone from the top', () => s.read(() => !document.querySelector('[aria-label="Delete Research"]') && !!document.querySelector('[aria-label="Delete Pilot"]')))
    },
    from: 'D-459',
  },
  {
    name: 'Docs beside the canvas in a low window: its tools under the canvas’s',
    system: 'places',
    page: 'workspace',
    path: '/workspaces/pazar?place=docs',
    sees: 'On the left edge the canvas’s tools, then Docs’ own, then the pages, none over another; Docs’ head has only its arrows and `×`.',
    steps: async (s) => {
      await s.until('Docs’ tools should be on the left edge', () => s.read(() => !!document.querySelector('nav[aria-label="Workspace"] button[aria-label="Write a document"]')))
      await s.until('the canvas’s tools, Docs’ and the pages one after the other', () =>
        s.read(() => {
          const nav = document.querySelector('nav[aria-label="Workspace"]')!
          const box = (name: string) => nav.querySelector(`[aria-label="${name}"]`)!.getBoundingClientRect()
          return nav.firstElementChild!.getBoundingClientRect().bottom <= box('Tools').top && box('Tools').bottom <= box("Docs's tools").top && box("Docs's tools").bottom <= box('Pages').top
        }),
      )
      s.check('its head has only its arrows and its close', await s.read(() => document.querySelectorAll('[data-learn="place-docs"] header button').length === 2))
    },
    from: 'D-524',
  },
  {
    name: 'Docs as the page: its code comes slowly',
    system: 'documents',
    page: 'workspace',
    path: '/workspaces/pazar?page=docs',
    given: { faults: ['code:docs:slow:3000'] },
    sees: 'Docs’ name with its arrows and `×`, its tools in the spine, soft lines where the folders will be; then the folders.',
    steps: async (s) => {
      await s.until('its head and what makes things should be there before its list', () =>
        s.read(() => !!document.querySelector('[data-learn="page-docs"] button[aria-label="Close Docs"]') && !!document.querySelector('button[aria-label="Write a document"]') && !document.querySelector('[aria-label="Delete Pilot"]')),
      )
      await s.until('then its folders', () => s.read(() => !!document.querySelector('[aria-label="Delete Pilot"]')))
    },
    covers: ['part:docs:waits', 'said:src/views/workspace/places/Places.tsx:Soft'],
    from: 'D-458',
  },
  {
    name: 'Docs’ code can’t be fetched',
    system: 'documents',
    page: 'workspace',
    path: '/workspaces/pazar?page=docs',
    given: { faults: ['code:docs:fails'] },
    sees: 'Under Docs’ name why, with `try again`; `×` still closes it.',
    steps: async (s) => {
      await s.sees('try again')
      s.check('its way back', await s.read(() => !!document.querySelector('[data-learn="page-docs"] button[aria-label="Close Docs"]')))
    },
    covers: ['part:docs:fails'],
    from: 'D-458',
  },
  {
    name: 'a folder dragged into another, refused',
    system: 'places',
    page: 'workspace',
    path: '/workspaces/pazar?page=docs',
    given: { faults: ['write:folders:refused'] },
    sees: 'Research let go over Pilot in the tree: it stays where it was, and a line says the server refused it.',
    steps: async (s) => {
      await s.until('Docs should be the whole window', () => s.read(whole, PAGE('Docs')))
      const spot = (name: string) =>
        s.read((n) => {
          const r = [...document.querySelectorAll('nav[aria-label="Folders"] [data-into]')].find((e) => e.textContent?.includes(n))?.getBoundingClientRect()
          return r ? [r.left + r.width / 2, r.top + r.height / 2] : null
        }, name)
      await s.until('the folders should be in the tree', async () => !!(await spot('Research')) && !!(await spot('Pilot')))
      const [from, to] = [(await spot('Research'))!, (await spot('Pilot'))!]
      const { mouse } = s.page as { mouse: { move: (x: number, y: number, o?: { steps: number }) => Promise<void>; down: () => Promise<void>; up: () => Promise<void> } }
      await mouse.move(from[0], from[1])
      await mouse.down()
      await mouse.move(to[0], to[1], { steps: 8 })
      await s.until('Pilot should be lit', () => s.read(() => !!document.querySelector('nav[aria-label="Folders"] [data-over]')))
      await mouse.up()
      await s.sees('the server refused it')
      await s.until('Research should still be at the top', async () => !!(await spot('Research')))
    },
    covers: ['action:move a folder:refused', 'data:folders:write-refused'],
    from: 'D-459',
  },
]

export default situations

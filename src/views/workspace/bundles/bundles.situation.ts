// Bundles as a place (D-538 phase 2 step 3) as situations (D-472, docs/specs/situations.md): opened from the address,
// beside the canvas and as the page; a bundle added and its record written, and adding and taking out refused by the
// rules, said at the foot with nothing changed.
import type { Situation } from '../../../situations/situation'

const situations: Situation[] = [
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
    sees: 'In a plane’s `+`, `more types…` under `card types…`: Bundles opens beside the canvas with the bundles you could add (D-538 phase 2 step 4).',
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
    name: 'bundles: Sell added',
    system: 'cards',
    page: 'workspace',
    path: '/workspaces/pazar?page=bundles&bundle=sales',
    sees: '`add to this workspace` on Sell’s page: its three types come, it moves under in this workspace, and the page offers `take it out`.',
    steps: async (s) => {
      await s.press('add to this workspace')
      await s.sees('take it out')
      await s.sees('Types with cards stay.')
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
    covers: ['action:add the bundle *:refused'],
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

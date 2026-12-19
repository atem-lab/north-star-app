// A place as the page (D-516, docs/specs/panels.md step 5) as situations (D-472): its list at the left, what's open
// beside it, its actions in the spine; a viewer's has nothing to make.
import type { Situation } from '../../../situations/situation'

const PAGE = (name: string) => `section[role="dialog"][aria-label="${name}"]`
const whole = (sel: string) => {
  const r = document.querySelector(sel)?.getBoundingClientRect()
  return !!r && r.right === window.innerWidth && r.top === 0 && getComputedStyle(document.querySelector(sel)!).clipPath === 'none'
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

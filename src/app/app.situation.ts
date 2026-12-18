// The app's start and its failures (D-470, D-471; the refactor's letters A and B), as situations (D-472,
// docs/specs/situations.md): opened by `npm run check:situations` on the stage, each by its address.
import type { Situation } from '../situations/situation'
import { KEY } from '../state/local'

const situations: Situation[] = [
  {
    name: 'the landing, signed out',
    system: 'boot',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out' },
    sees: 'The name over the backdrop and a way to sign in.',
    steps: async (s) => s.sees('sign in'),
    covers: ['path:/', 'generated:/@person=signed-out'],
  },
  {
    name: 'the workspaces page, its owner',
    system: 'boot',
    page: 'workspaces',
    path: '/workspaces',
    sees: 'Pazar as the big tile, one person asking to join it under “Waiting for you”, the tasks given to Sam.',
    steps: async (s) => {
      await s.sees('Your workspaces')
      await s.sees('open Pazar')
      await s.sees('asks to join')
      await s.sees('Waiting for you')
    },
    covers: ['path:/workspaces', 'generated:/workspaces@person=owner'],
  },
  {
    name: 'the workspaces page, someone new',
    system: 'boot',
    page: 'workspaces',
    path: '/workspaces',
    given: { person: 'new', data: 'none' },
    sees: 'No workspace yet: how the first one starts.',
    steps: async (s) => s.sees('Your first workspace'),
    covers: ['generated:/workspaces@person=new'],
  },
  {
    name: 'a workspace, its canvas',
    system: 'boot',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: "Pazar's canvas, its pieces with their names.",
    steps: async (s) => {
      await s.sees('LUNCH')
      await s.sees('WHO COVERS WHAT')
    },
    covers: ['path:/workspaces/:id', 'generated:/workspaces/:id@person=owner'],
  },
  {
    name: 'a plane in focus, as a viewer',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { person: 'viewer' },
    sees: 'The plane full, its cards; nothing to add with.',
    steps: async (s) => {
      await s.sees('Office workers')
      s.check('a viewer has no + to add with', !(await s.read(() => !!document.querySelector('[aria-label="Add to the plane"]'))))
    },
    covers: ['path:?focus', 'generated:/workspaces/:id@person=viewer'],
  },

  // Letter A (D-470): the settings painted before the app runs, and old keys kept.
  {
    name: 'light theme, a larger interface, less motion from the computer',
    system: 'settings',
    page: 'workspaces',
    path: '/workspaces',
    given: { theme: 'light', size: 125, motion: 'system', os: { reduced: true } },
    sees: 'The page light, a quarter larger, still.',
    steps: async (s) => s.sees('Pazar'),
    covers: ['generated:/workspaces@theme=light', 'generated:/workspaces@motion=reduced'],
    from: 'D-470',
  },
  {
    name: "an older version's key for the theme",
    system: 'settings',
    page: 'workspaces',
    path: '/workspaces',
    given: { kept: { 'northstar.theme': 'light' } },
    sees: 'The theme chosen in an older version still chosen: the page light.',
    steps: async (s) => {
      await s.until('the theme should be light', () => s.read(() => document.documentElement.dataset.theme === 'light'))
      s.check('the old key should be gone, the new one kept', await s.read((key) => localStorage.getItem('northstar.theme') === null && localStorage.getItem(key) === 'light', KEY.theme)) // kit-ok: the check reads the browser's own storage, run inside the page
    },
    from: 'D-470',
  },

  // Fetched ahead (D-470, D-451): someone signed in here last time gets the workspaces page's code as the app starts.
  {
    name: 'the landing, signed in here last time',
    system: 'loading',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out', kept: { [KEY.signedIn]: '1' } },
    sees: "The landing; the workspaces page's code already on its way.",
    steps: async (s) => {
      await s.sees('sign in')
      // Written down when the code has come (state/loads.ts): waited for, as a slow machine takes its time.
      await s.until("the workspaces page's code should be fetched ahead", () => s.read(() => (window as unknown as { __loads: { kind: string; name: string }[] }).__loads.some((l) => l.kind === 'part' && l.name === 'workspaces page')))
    },
    from: 'D-470',
  },
  {
    name: 'the landing, never signed in here',
    system: 'loading',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out' },
    sees: 'The landing, and nothing of a signed-in page fetched (only the landing’s own parts: the other ways in and the email form, D-474, and the ATEM mark, D-477).',
    steps: async (s) => {
      await s.sees('sign in')
      // A moment for anything asked for to show, then neither came nor asked for (the page's own requests).
      await new Promise((r) => setTimeout(r, 1500))
      s.check(
        'nothing of the workspaces page should be fetched',
        !(await s.read(() => (window as unknown as { __loads: { kind: string; name: string }[] }).__loads.some((l) => l.kind === 'part' && !['sign-in ways', 'sign-in by email', 'the ATEM mark'].includes(l.name)) || performance.getEntriesByType('resource').some((e) => e.name.includes('views/workspaces/')))),
      )
    },
    from: 'D-451',
  },

  // Letter B (D-471): no blank page on an error, offline told apart.
  {
    name: 'the shell fails drawing',
    system: 'boot',
    page: 'any',
    path: '/workspaces',
    given: { faults: ['throw:shell:throws'] },
    sees: 'Something went wrong drawing this page, with a way back; never a blank page.',
    steps: async (s) => {
      await s.sees('Something went wrong drawing this page')
      await s.sees('back to workspaces')
    },
    covers: ['said:src/app/Crash.tsx:Failed'],
    from: 'D-471',
  },
  {
    name: 'the backdrop and the curtain fail',
    system: 'boot',
    page: 'workspaces',
    path: '/workspaces',
    given: { faults: ['throw:backdrop:throws', 'throw:curtain:throws'] },
    sees: 'The page as ever, without its backdrop.',
    steps: async (s) => s.sees('Pazar'),
    from: 'D-471',
  },
  {
    name: "a page's code can't come while offline",
    system: 'boot',
    page: 'workspaces',
    path: '/workspaces',
    given: { faults: ['code:workspaces page:offline'] },
    sees: "You're offline, with try again in place; no reload spent.",
    steps: async (s) => {
      await s.sees('You’re offline')
      await s.sees('try again')
      s.check('it should not reload', (await s.loads()) === 1)
    },
    covers: ['part:workspaces page:fails'],
    from: 'D-471',
  },
  {
    name: "a page's code comes slowly",
    system: 'boot',
    page: 'workspaces',
    path: '/workspaces',
    given: { faults: ['code:workspaces page:slow:3000'] },
    early: true,
    sees: 'The curtain holds, saying what it waits for; then the page.',
    steps: async (s) => {
      await s.sees('LOADING WORKSPACES')
      s.check('the curtain should still be down', !(await s.read(() => (window as unknown as { __curtain?: { getState: () => { revealed: boolean } } }).__curtain?.getState().revealed)))
      await s.sees('Your workspaces')
    },
    covers: ['part:workspaces page:waits'],
    from: 'D-471',
  },
  // Joining by a code while the connection is gone (REFACTOR-PLAN D9): said as that, never as a bad code.
  {
    name: 'a code pasted while offline',
    system: 'joining',
    page: 'workspaces',
    path: '/workspaces',
    given: { faults: ['read:inviteCodes:offline'] },
    sees: 'You’re offline, not that the code is wrong.',
    steps: async (s) => {
      await s.sees('Your workspaces')
      await s.read(() => document.querySelector<HTMLInputElement>('input')?.focus())
      await s.type('ABCD-EFGH')
      await s.key('Enter')
      await s.sees('You’re offline')
      s.check('it should not blame the code', !/code (does not exist|is no longer valid)|Check the code/.test(await s.text()))
    },
    covers: ['data:inviteCodes:read-fails'],
    from: 'REFACTOR-PLAN D9',
  },
  // The workspaces page from each person's glances (docs/specs/glance.md): one not made yet is asked for.
  {
    name: "a workspace's glance comes late",
    system: 'data',
    page: 'workspaces',
    path: '/workspaces',
    given: { faults: ['call:glanceMe:slow:3000'] },
    sees: "Pazar's tile with its line soft while its glance is made; then who asks to join.",
    steps: async (s) => {
      await s.sees('Your workspaces')
      s.check('the tile should be soft while its glance is made', await s.read(() => !document.body.innerText.includes('asks to join')))
      await s.sees('asks to join')
    },
    covers: ['call:glanceMe:slow', 'said:src/views/workspaces/pieces.tsx:Soft'],
  },
  {
    name: "a workspace's glance can't be fetched",
    system: 'data',
    page: 'workspaces',
    path: '/workspaces',
    given: { faults: ['call:glanceMe:fails'] },
    sees: 'Pazar’s tile says what moved there couldn’t be fetched; the page works.',
    steps: async (s) => {
      await s.sees('couldn’t be fetched')
      await s.sees('open Pazar')
    },
    covers: ['call:glanceMe:fails'],
  },
  {
    name: "part of a workspace can't be read",
    system: 'data',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['listen:cards:fails'] },
    sees: "Part of this workspace couldn't be read, with reload and the way back.",
    steps: async (s) => {
      await s.sees('Part of this workspace couldn’t be read')
      await s.sees('back to workspaces')
    },
    covers: ['said:src/views/workspace/canvas/OpenWorkspace.tsx:Failed'],
    from: 'D-471',
  },
  {
    // A workspace whose cards are still kept as before D-499's move reads the six's own collections, while the app
    // reads that way.
    name: "part of a workspace not moved yet can't be read",
    system: 'data',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { data: 'pazar-old', faults: ['listen:customers:fails'] },
    sees: "Part of this workspace couldn't be read, with reload and the way back.",
    steps: async (s) => {
      await s.sees('Part of this workspace couldn’t be read')
      await s.sees('back to workspaces')
    },
    covers: ['data:customers:read-fails'],
    from: 'D-471',
  },
]
export default situations

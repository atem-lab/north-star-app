import { example, type StateSpec } from '../../gallery/example'
import type { AuthUser } from '../../data/auth'
import { coachDev } from '../../onboarding/Coach'
import { FEW, INVITES, ME, MANY, REQUESTS, worldOf } from '../../gallery/workspacesSamples'
import { JoinWindow, Workspaces } from './Workspaces'

// The workspaces page (D-480) on made-up workspaces planted in Firebase in memory (gallery/workspacesSamples.ts'
// `worldOf`, D-494): its lists read as in the app, its glances made by the server's refresh when the page asks.
type Ctx = Parameters<NonNullable<StateSpec['setup']>>[0]
// The coach's welcome would open over the page on a fresh gallery: its queue kept quiet.
const quietCoach = async (c: Ctx) => {
  for (let i = 0; i < 40 && !coachDev.current; i++) await c.wait(50) // tokens-ok: polls the lazy coach for 2 s
  coachDev.current?.quiet(true)
}

const page = (lists: Parameters<typeof worldOf>[0], more: Partial<StateSpec> = {}, user: AuthUser = ME): StateSpec => ({
  size: 'full',
  route: '/workspaces',
  world: () => worldOf(lists),
  bare: true,
  ...more,
  setup: async (c) => {
    await quietCoach(c)
    await more.setup?.(c)
  },
  render: () => <Workspaces user={user} />,
})
const typed = (text: string) => async (c: Ctx) => {
  c.click('[data-ws-prompt]')
  c.type(text, '[data-ws-prompt]')
}

export default example({
  name: 'Workspaces',
  place: 'screens/workspaces',
  file: 'src/views/workspaces/Workspaces.tsx',
  note: 'the page after sign-in (D-480): a greeting with what waits for you and what moved, the one field; your workspaces as tiles in their own colours on the left, what waits for you and what happened while you were away on the right; made-up workspaces in Firebase in memory, every write refused',
  states: {
    'a few': page({ workspaces: FEW, invites: INVITES, requests: REQUESTS }),
    'first visit': { ...page({}), note: '“Ayna” (D-481): the big tile is the workspace you’re about to make, its name typed on it (D-506); joining and bringing one in under it' },
    'first visit, a name typed': { ...page({}, { setup: typed('Kitchen robots') }), note: 'the name typed on the big tile itself, its button `create Kitchen robots`' },
    'first visit, selling ticked too': {
      ...page({}, {
        setup: async (c) => {
          await typed('Bike market')(c)
          await c.wait(400)
          c.click('[aria-label="What will you do here"] [data-value="sell"]')
          await c.wait(50)
        },
      }),
      note: 'under the name what it will be for (D-530): use cases ticked, several at once, the card types they bring as marks and how many',
    },
    'address not confirmed': { ...page({ workspaces: FEW }, {}, { ...ME, ways: ['microsoft'], confirmed: false }), note: 'signed in by Microsoft with an address it didn’t confirm (D-474): invites can’t reach it, `confirm it` opens Settings → account' },
    one: { ...page({ workspaces: [FEW[2]] }), note: 'one tile, `Bring one in` (a .zip) always the last tile (D-506); joining is the field’s `join`' },
    many: page({ workspaces: MANY }),
    '+ new pressed': {
      ...page({ workspaces: FEW }, { setup: async (c) => (c.click('[data-ws-new]'), await c.wait(100), c.type('Kitchen robots')) }),
      note: '`+ new` (D-506): a new tile at the head of the grid in the next colour, its name typed on it; Enter or `create` makes it, Escape drops it',
    },
    'join pressed': { ...page({ workspaces: FEW }, { setup: async (c) => (c.click('[data-ws-join]'), await c.wait(100), c.type('ABCDEFGH')) }), note: '`join` (D-506): a window, the code in eight boxes as it’s typed or pasted, what happens next under it' },
    'join window, sent': {
      size: 'full',
      render: () => <JoinWindow busy={false} onCancel={() => {}} onAsk={async () => null} />,
      setup: async (c) => (await c.wait(100), c.type('ABCDEFGH', '[data-ws-code]'), await c.wait(50), c.key('Enter', '[data-ws-code]')),
      note: 'asked (D-506): no list of steps; the same window says it was sent and what comes next, the code held in green, `done` closes it',
    },
    'first visit, join pressed': { ...page({}, { setup: async (c) => (c.click('[data-ws-join]'), await c.wait(100)) }), note: 'on a first visit `join` at the top and on its tile open the same window' },
    'typed a name': page({ workspaces: FEW }, { setup: typed('pa') }),
    'typed a name you have': { ...page({ workspaces: FEW }, { setup: typed('Pazar') }), note: 'the match first (↵ opens it); `+ new` can still make a second one by that name' },
    'typed a code': page({ workspaces: FEW }, { setup: typed('ABCD-EFGH') }),
    'typed an 8-letter name': { ...page({ workspaces: FEW }, { setup: typed('Pazarlar') }), note: 'a name first; a code only offered beside it (no dash, so it reads as a name)' },
    'a menu': page({ workspaces: FEW }, { setup: (c) => c.click('[aria-label="more for Pazar"]') }),
  },
})

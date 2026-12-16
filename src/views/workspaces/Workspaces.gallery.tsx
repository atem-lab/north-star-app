import { example, type StateSpec } from '../../gallery/example'
import type { AuthUser } from '../../data/auth'
import { coachDev } from '../../onboarding/Coach'
import { FEW, INVITES, ME, MANY, REQUESTS, worldOf } from '../../gallery/workspacesSamples'
import { Workspaces } from './Workspaces'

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
    'first visit': { ...page({}), note: '“Ayna” (D-481): the big tile is the workspace you’re about to make; joining and bringing one in under it' },
    'first visit, a name typed': { ...page({}, { setup: typed('Kitchen robots') }), note: 'what’s typed in the field is written on the big tile, its button `create Kitchen robots`' },
    'address not confirmed': { ...page({ workspaces: FEW }, {}, { ...ME, ways: ['microsoft'], confirmed: false }), note: 'signed in by Microsoft with an address it didn’t confirm (D-474): invites can’t reach it, `confirm it` opens Settings → account' },
    one: { ...page({ workspaces: [FEW[2]] }), note: 'one tile, the dashed one beside it; `join with a code` and `import a .zip` under them (the three ways in only on a first visit, D-480)' },
    many: page({ workspaces: MANY }),
    'typed a name': page({ workspaces: FEW }, { setup: typed('pa') }),
    'typed a name you have': { ...page({ workspaces: FEW }, { setup: typed('Pazar') }), note: 'the match first (↵ opens it); `+ new` can still make a second one by that name' },
    'typed a code': page({ workspaces: FEW }, { setup: typed('ABCD-EFGH') }),
    'typed an 8-letter name': { ...page({ workspaces: FEW }, { setup: typed('Pazarlar') }), note: 'a name first; a code only offered beside it (no dash, so it reads as a name)' },
    'a menu': page({ workspaces: FEW }, { setup: (c) => c.click('[aria-label="more for Pazar"]') }),
  },
})

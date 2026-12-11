// The landing and signing in (the refactor's letter C), as situations (D-472, docs/specs/situations.md).
import type { Situation } from '../../situations/situation'

const at = () => location.pathname + location.search

const situations: Situation[] = [
  {
    name: 'a link opened signed out goes on after signing in, a reload between',
    system: 'sign-in',
    page: 'landing',
    path: '/workspaces/pazar?focus=p-lunch',
    given: { person: 'signed-out' },
    sees: 'The landing; signed in, the plane the link was for, even when the landing was loaded again first.',
    steps: async (s) => {
      await s.sees('sign in')
      await s.reload()
      await s.sees('sign in')
      await s.press('sign in with Google')
      await s.until('it should go on to the link', async () => (await s.read(at)).startsWith('/workspaces/pazar?focus=p-lunch'))
      await s.sees('Office workers')
    },
    from: 'C2',
  },
  {
    name: 'signing out from a workspace, then in again',
    system: 'sign-in',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'Signed out, the landing; signed in again, the workspaces page, not the workspace left.',
    steps: async (s) => {
      await s.sees('LUNCH')
      await s.press('Account: Sam Kaya')
      await s.press('sign out')
      await s.sees('sign in with Google')
      await s.press('sign in with Google')
      await s.until('it should go to the workspaces page', async () => (await s.read(at)) === '/workspaces')
    },
    from: 'C2',
  },
  {
    name: 'a workspace path with more after it',
    system: 'routes',
    page: 'workspace',
    path: '/workspaces/pazar/cards/old?focus=p-lunch',
    sees: 'The workspace itself, the plane in focus: what came after its id is let go, its `?` kept.',
    steps: async (s) => {
      await s.until('it should open the workspace', async () => (await s.read(at)).startsWith('/workspaces/pazar?focus=p-lunch'))
      await s.sees('Office workers')
    },
    from: 'C3',
  },
  {
    name: 'a path the app doesn’t know, signed in',
    system: 'routes',
    page: 'workspaces',
    path: '/nowhere?focus=p-lunch&agentServer=1',
    sees: 'The workspaces page, keeping only what means something there (agentServer), not a workspace’s focus.',
    steps: async (s) => {
      await s.sees('CONTINUE')
      await s.until('it should keep agentServer and let focus go', async () => {
        const q = new URLSearchParams((await s.read(at)).split('?')[1] ?? '')
        return (await s.read(at)).startsWith('/workspaces?') && q.get('agentServer') === '1' && !q.has('focus')
      })
    },
    from: 'C3',
  },
]
export default situations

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
      await s.sees('CONTINUE')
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
  // The ways in (D-474, docs/specs/sign-in.md).
  {
    name: 'the three ways in',
    system: 'sign-in',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out' },
    sees: 'Google’s way first, then Microsoft’s and the email way, one under the other.',
    steps: async (s) => {
      await s.sees('sign in with Google')
      await s.sees('sign in with Microsoft')
      await s.sees('sign in with email')
    },
    from: 'D-474',
  },
  {
    name: 'signing in by a link sent by email',
    system: 'sign-in',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out' },
    sees: 'The address typed, the link sent, what to do next; the link opened, signed in on the workspaces page.',
    steps: async (s) => {
      await s.press('sign in with email')
      await s.sees('email me a link')
      await s.type('sam@example.com')
      await s.press('email me a link')
      await s.sees('Check your inbox')
      await s.sees('sam@example.com')
      await s.press('the link (dev)')
      await s.sees('CONTINUE')
      s.check('the address should lose the link', !(await s.read(() => location.search.includes('oobCode'))))
    },
    from: 'D-474',
  },
  {
    name: 'a link opened in another browser asks for its address',
    system: 'sign-in',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out' },
    sees: '“Which address was the link sent to?”; a wrong one refused in words, the right one signs in.',
    steps: async (s) => {
      await s.press('sign in with email')
      await s.sees('email me a link')
      await s.type('sam@example.com')
      await s.press('email me a link')
      await s.sees('Check your inbox')
      // Another browser: the address isn't kept there.
      await s.read((key) => {
        const link = (document.querySelector('a[href*="oobCode"]') as HTMLAnchorElement).href
        localStorage.removeItem(key) // kit-ok: playing another browser, run inside the page
        setTimeout(() => (location.href = link), 0)
      }, 'north-star.sign-in-email')
      await s.sees('Which address was the link sent to?')
      await s.read(() => void (document.querySelector('input[type=email]') as HTMLInputElement).focus())
      await s.type('someone@else.com')
      await s.press('sign in')
      await s.sees('That’s not the address the link was sent to.')
      await s.read(() => ((document.querySelector('input[type=email]') as HTMLInputElement).select(), true))
      await s.type('sam@example.com')
      await s.press('sign in')
      await s.sees('CONTINUE')
    },
    from: 'D-474',
  },
  {
    name: 'a link used twice',
    system: 'sign-in',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out' },
    sees: 'The second time its address is asked for, then: “This link has been used or is too old. Send a new one.”',
    steps: async (s) => {
      await s.press('sign in with email')
      await s.sees('email me a link')
      await s.type('sam@example.com')
      await s.press('email me a link')
      await s.sees('Check your inbox')
      const link = await s.read(() => (document.querySelector('a[href*="oobCode"]') as HTMLAnchorElement).href)
      await s.press('the link (dev)')
      await s.sees('CONTINUE')
      await s.press('Account: Sam Kaya')
      await s.press('sign out')
      await s.sees('sign in with Google')
      await s.read((href) => void setTimeout(() => (location.href = href), 0), link)
      // The address was let go once the link was used, so it's asked for first (as Firebase needs it to try).
      await s.sees('Which address was the link sent to?')
      await s.read(() => void (document.querySelector('input[type=email]') as HTMLInputElement).focus())
      await s.type('sam@example.com')
      await s.press('sign in')
      await s.sees('This link has been used or is too old. Send a new one.')
    },
    from: 'D-474',
  },
  {
    name: 'signing in with Microsoft',
    system: 'sign-in',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out' },
    sees: 'Microsoft’s window (on the stage at once), then the workspaces page.',
    steps: async (s) => {
      await s.press('sign in with Microsoft')
      await s.sees('CONTINUE')
    },
    from: 'D-474',
  },
  {
    name: 'the ways’ code can’t come',
    system: 'sign-in',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out', faults: ['code:sign-in ways:fails'] },
    sees: 'Microsoft pressed: why it failed in words under the ways; Google’s still there.',
    steps: async (s) => {
      await s.press('sign in with Microsoft')
      await s.until('a failure should be said', () => s.read(() => !!document.querySelector('[role=alert]')))
      await s.sees('sign in with Google')
    },
    covers: ['part:sign-in ways:fails'],
    from: 'D-474',
  },
  {
    name: 'the ways’ code comes slowly',
    system: 'sign-in',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out', faults: ['code:sign-in ways:slow:3000'] },
    sees: 'Microsoft pressed: its button at work until the code is here, then signed in.',
    steps: async (s) => {
      await s.press('sign in with Microsoft')
      await s.until('the button should be at work', () => s.read(() => !!document.querySelector('button[aria-busy=true], button[data-working]')))
      await s.sees('CONTINUE')
    },
    covers: ['part:sign-in ways:waits'],
    from: 'D-474',
  },
  {
    name: 'the email way’s form can’t come',
    system: 'sign-in',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out', faults: ['code:sign-in by email:fails'] },
    sees: 'Email pressed: in its place why it failed, with a way to try again.',
    steps: async (s) => {
      await s.press('sign in with email')
      await s.until('a failure should be said', () => s.read(() => !!document.querySelector('[data-failed], [role=alert]')))
    },
    covers: ['part:sign-in by email:fails'],
    from: 'D-474',
  },
  {
    name: 'the email way’s form comes slowly',
    system: 'sign-in',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out', faults: ['code:sign-in by email:slow:3000'] },
    sees: 'Email pressed: a soft place where the form will be, then the form.',
    steps: async (s) => {
      await s.press('sign in with email')
      await s.sees('email me a link')
    },
    covers: ['part:sign-in by email:waits'],
    from: 'D-474',
  },
]
export default situations

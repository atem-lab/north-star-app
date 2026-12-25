// The landing and signing in (the refactor's letter C), as situations (D-472, docs/specs/situations.md).
import type { Situation } from '../../situations/situation'

const at = () => location.pathname + location.search
// The email way's field is open under the other ways (D-477): typing starts there.
const focusMail = () => void (document.querySelector('input[type=email]') as HTMLInputElement).focus()

// The address our mail's link was sent to, kept in this browser (D-537).
const SENT_TO_SAM = { 'north-star.sign-in-email': JSON.stringify({ email: 'sam@example.com', at: 9e12 }) }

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
      await s.sees('Your workspaces')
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
      await s.sees('Your workspaces')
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
    sees: 'Google’s way first, then Microsoft’s, then the email way’s field open under a rule.',
    steps: async (s) => {
      await s.sees('sign in with Google')
      await s.sees('sign in with Microsoft')
      await s.sees('or with email')
      await s.sees('send link')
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
      await s.sees('send link')
      await s.read(focusMail)
      await s.type('sam@example.com')
      await s.press('send link')
      await s.sees('Check your inbox')
      await s.sees('sam@example.com')
      await s.press('the link (dev)')
      await s.sees('Your workspaces')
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
      await s.sees('send link')
      await s.read(focusMail)
      await s.type('sam@example.com')
      await s.press('send link')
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
      await s.sees('Your workspaces')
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
      await s.sees('send link')
      await s.read(focusMail)
      await s.type('sam@example.com')
      await s.press('send link')
      await s.sees('Check your inbox')
      const link = await s.read(() => (document.querySelector('a[href*="oobCode"]') as HTMLAnchorElement).href)
      await s.press('the link (dev)')
      await s.sees('Your workspaces')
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
      await s.sees('Your workspaces')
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
      await s.sees('Your workspaces')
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
    sees: 'Under the ways, in the email form’s place why it failed, with a way to try again.',
    steps: async (s) => {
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
    sees: 'Under the ways, a soft place where the email form will be, then the form.',
    steps: async (s) => {
      await s.sees('send link')
    },
    covers: ['part:sign-in by email:waits'],
    from: 'D-474',
  },
  {
    name: 'the ATEM mark comes slowly',
    system: 'sign-in',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out', faults: ['code:the ATEM mark:slow:3000'] },
    sees: 'The landing whole at once, `by` with an empty place beside it; then the word drawn there.',
    steps: async (s) => {
      await s.sees('North Star')
      await s.sees('sign in with Google')
      await s.until('the word should be drawn', () => s.read(() => (document.querySelector('canvas[aria-label="ATEM"]') as HTMLCanvasElement | null)?.width! > 0), 8000)
    },
    covers: ['part:the ATEM mark:waits'],
    from: 'D-477',
  },
  {
    name: 'the ATEM mark can’t come',
    system: 'sign-in',
    page: 'landing',
    path: '/',
    given: { person: 'signed-out', faults: ['code:the ATEM mark:fails'] },
    sees: 'The landing as ever, the place beside `by` left empty: nothing said, nothing in the way of signing in.',
    steps: async (s) => {
      await s.sees('sign in with Google')
      await new Promise((r) => setTimeout(r, 1000))
      s.check('nothing should be said about it', !(await s.read(() => !!document.querySelector('[role=alert], [data-failed]'))))
    },
    covers: ['part:the ATEM mark:fails'],
    from: 'D-477',
  },
  {
    name: 'our mail’s link opened, the server answering late',
    system: 'sign-in',
    page: 'landing',
    path: '/workspaces?signin=ns_made-up',
    given: { person: 'signed-out', kept: SENT_TO_SAM, faults: ['call:useSignInLink:slow:3000'] },
    sees: 'Never the ways in while the link is being used; then the workspaces page, the code gone from the address.',
    early: true,
    steps: async (s) => {
      await new Promise((r) => setTimeout(r, 1500))
      s.check('the ways in should not show meanwhile', !(await s.text()).toLowerCase().includes('sign in with google'))
      await s.sees('Your workspaces', 10000)
      s.check('the address should lose the code', !(await s.read(() => location.search.includes('signin'))))
    },
    covers: ['call:useSignInLink:slow'],
    from: 'D-537',
  },
  {
    name: 'our mail’s link opened, the server failing',
    system: 'sign-in',
    page: 'landing',
    path: '/workspaces?signin=ns_made-up',
    given: { person: 'signed-out', kept: SENT_TO_SAM, faults: ['call:useSignInLink:fails'] },
    sees: 'The landing saying the link didn’t sign you in and to send a new one, the ways in as ever.',
    steps: async (s) => {
      await s.sees('The link didn’t sign you in. Send a new one.')
      await s.sees('sign in with Google')
      await s.sees('send link')
    },
    covers: ['call:useSignInLink:fails'],
    from: 'D-537',
  },
]
export default situations

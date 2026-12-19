// Settings → account: how you sign in, confirming the address, adding a way, deleting the account by your own way
// (D-474, docs/specs/sign-in.md §4), as situations (D-472, docs/specs/situations.md).
import type { Situation, Steps } from '../../situations/situation'

// The email way's field is open under the other ways (D-477): typing starts there.
const focusMail = () => void (document.querySelector('input[type=email]') as HTMLInputElement).focus()

const openAccount = async (s: Steps, who = 'Account: Sam Kaya') => {
  await s.sees('Your workspaces')
  await s.press(who)
  await s.sees('sign out')
}

// Signs in on the landing by a link sent by email, then opens the account page.
const byLink = async (s: Steps) => {
  await s.sees('send link')
  await s.read(focusMail)
  await s.type('sam@example.com')
  await s.press('send link')
  await s.press('the link (dev)')
  await openAccount(s)
}

const openKeyPage = async (s: Steps) => {
  // The spine's gear: a glyph while it's folded, so it has no word to press; pressed until the window is here, since a
  // workspace still coming may draw it anew.
  await s.until('Settings should open', () =>
    s.read(() => {
      if (document.querySelector('[role=dialog]')) return true
      ;(document.querySelector('button[aria-label^="Settings"]') as HTMLElement | null)?.click()
      return false
    }),
  )
  // Its row says `no key yet` under its name too, so it's found by how it starts.
  await s.until('the agent key’s row should be there', () =>
    s.read(() => {
      const row = [...document.querySelectorAll<HTMLElement>('[role=dialog] button')].find((b) => b.innerText.trim().toLowerCase().startsWith('agent key'))
      row?.click()
      return !!row
    }),
  )
}

const situations: Situation[] = [
  {
    name: 'Settings’ window comes slowly',
    system: 'settings',
    page: 'workspaces',
    path: '/workspaces',
    given: { faults: ['code:settings:slow:3000'] },
    sees: 'The gear pressed: it works (its rule running) until the window is here, then the window on the account page.',
    steps: async (s) => {
      await s.sees('Your workspaces')
      await s.press('Settings')
      await s.until('the gear should be at work', () => s.read(() => !!document.querySelector('button[data-working]')))
      await s.sees('sign out')
    },
    covers: ['part:settings:waits'],
    from: 'D-491',
  },
  {
    name: 'Settings’ window can’t come',
    system: 'settings',
    page: 'workspaces',
    path: '/workspaces',
    given: { faults: ['code:settings:fails'] },
    sees: 'The gear pressed: its ring red, and at the foot “Settings didn’t open” with why; the page goes on.',
    steps: async (s) => {
      await s.sees('Your workspaces')
      await s.press('Settings')
      await s.sees('Settings didn’t open')
      await s.sees('Your workspaces')
    },
    covers: ['part:settings:fails'],
    from: 'D-491',
  },
  {
    name: 'a workspace’s page in Settings comes slowly',
    system: 'settings',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:settings: the workspace:slow:2500'] },
    sees: 'Settings → agent key: soft lines where the page will be, then who may use the key and the key’s field.',
    steps: async (s) => {
      await openKeyPage(s)
      s.check('no key field yet while its code comes', !(await s.read(() => !!document.querySelector('input[placeholder="sk-…"]'))))
      await s.until('the key’s field should come', () => s.read(() => !!document.querySelector('input[placeholder="sk-…"]')))
    },
    covers: ['part:settings: the workspace:waits'],
    from: 'D-523',
  },
  {
    name: 'a workspace’s page in Settings can’t come',
    system: 'settings',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:settings: the workspace:fails'] },
    sees: 'Settings → agent key: it couldn’t be fetched, with `try again`; the other pages work.',
    steps: async (s) => {
      await openKeyPage(s)
      await s.sees('couldn’t be fetched')
      await s.press('export')
      await s.sees('A copy for you')
    },
    covers: ['part:settings: the workspace:fails'],
    from: 'D-523',
  },
  {
    name: 'the account page says how you sign in, and adds a way',
    system: 'sign-in',
    page: 'workspaces',
    path: '/workspaces',
    sees: '“signed in with Google”; `add Microsoft` pressed, “signed in with Google or Microsoft” and the button gone.',
    steps: async (s) => {
      await openAccount(s)
      await s.sees('signed in with Google')
      await s.press('add Microsoft')
      await s.sees('signed in with Google or Microsoft')
      s.check('nothing more should be offered to add', !(await s.read(() => document.body.innerText.includes('add Microsoft'))))
    },
    from: 'D-474',
  },
  {
    name: 'an address Microsoft didn’t confirm',
    system: 'sign-in',
    page: 'workspaces',
    path: '/',
    given: { person: 'signed-out' },
    sees: '“address not confirmed” with `confirm it`; the mail sent, said; opened again once confirmed, the row is gone.',
    steps: async (s) => {
      await s.press('sign in with Microsoft')
      await openAccount(s)
      await s.sees('signed in with Microsoft')
      await s.sees('address not confirmed')
      await s.press('confirm it')
      await s.sees('We sent a mail to sam@example.com')
      await s.key('Escape')
      await openAccount(s)
      await s.until('the row should be gone once confirmed', async () => !(await s.read(() => document.body.innerText.includes('address not confirmed'))))
    },
    from: 'D-474',
  },
  {
    name: 'an unconfirmed address on the workspaces page',
    system: 'sign-in',
    page: 'workspaces',
    path: '/',
    given: { person: 'signed-out' },
    sees: 'Under “Waiting for you”: the address isn’t confirmed, invites reach it once it is; `confirm it` opens Settings → account.',
    steps: async (s) => {
      await s.press('sign in with Microsoft')
      await s.sees('your address isn’t confirmed')
      await s.press('confirm it')
      await s.sees('address not confirmed')
    },
    from: 'D-474',
  },
  {
    name: 'deleting the account signs in again by Google',
    system: 'sign-in',
    page: 'workspaces',
    path: '/workspaces',
    sees: 'The confirm says Google’s sign-in comes again; confirmed, the account goes and the landing is back.',
    steps: async (s) => {
      await openAccount(s)
      await s.press('delete…')
      await s.sees('you’ll sign in with Google again'.replace('’', "'"))
      await s.press('delete account')
      await s.sees('sign in with Google')
      // Once the window has gone, the keyboard is on the landing: the window and the gear it gives the focus back to
      // leave with the workspaces page, the landing drawn a moment after (CI's runs 49612922493, 49661188175: a Tab
      // there in between reached nothing).
      await s.until('the window should go', () => s.read(() => !document.querySelector('[role=dialog]')))
      const kept = await s.read(() => !!document.activeElement && document.activeElement !== document.body && document.activeElement.isConnected)
      s.check('the keyboard should be on the landing once the window has gone, not fallen to nothing', kept)
      await s.key('Tab')
      const reached = await s.read(() => {
        const el = document.activeElement
        if (!el || el === document.body) return false
        const r = el.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight
      })
      s.check('Tab should reach something on the landing once the window has gone', reached)
    },
    from: 'D-474',
  },
  {
    name: 'deleting the account by a link opened in another tab',
    system: 'sign-in',
    page: 'workspaces',
    path: '/',
    given: { person: 'signed-out' },
    sees: 'Signed in by a link: the confirm says a link will be mailed; sent, the page waits; opened in another tab, it goes on.',
    steps: async (s) => {
      await byLink(s)
      await s.sees('signed in with a link by email')
      await s.press('delete…')
      await s.sees('we’ll email you a link to open')
      await s.press('delete account')
      await s.sees('We sent a link to sam@example.com')
      await s.until('the link should be sent', () => s.read(() => !!(window as { __signInLink?: string }).__signInLink?.includes('workspaces')))
      // Opened in another tab of this browser (it has this tab's session, as a tab opened from it does).
      await s.read(() => void ((window as { __other?: Window | null }).__other = window.open((window as { __signInLink?: string }).__signInLink)))
      await s.sees('sign in with Google')
      await s.read(() => (window as { __other?: Window | null }).__other?.close())
    },
    from: 'D-474',
  },
  {
    name: 'deleting the account by a link, stopped',
    system: 'sign-in',
    page: 'workspaces',
    path: '/',
    given: { person: 'signed-out' },
    sees: 'Waiting for the link, `cancel` stops it: “Your account was not deleted.”',
    steps: async (s) => {
      await byLink(s)
      await s.press('delete…')
      await s.press('delete account')
      await s.sees('We sent a link to sam@example.com')
      await s.press('cancel')
      await s.sees('Your account was not deleted.')
    },
    from: 'D-474',
  },
]
export default situations

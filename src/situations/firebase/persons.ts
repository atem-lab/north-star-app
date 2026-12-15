// Who a situation is seen as (D-472, docs/specs/situations.md §2, `?person=`): Pazar's team for its roles (the demo's
// fixture, src/demo/fixtures/pazar.ts), people of their own for the rest. Light on purpose: sign-in reads it as the app
// starts, before the seed (seed.ts) has come, so it imports nothing of the app's: Pazar's ids are written here and the
// seed checks they are still the fixture's.

import type { Person } from '../../memory'

// The people a situation can be: Pazar's team for its roles, and people of their own for the rest.
export const PERSONS = {
  owner: { uid: 'demo', name: 'Sam Kaya', email: 'sam@example.com' },
  editor: { uid: 'u-ayla', name: 'Ayla Demir', email: 'ayla@example.com' },
  viewer: { uid: 'u-lena', name: 'Lena Hoffmann', email: 'lena@example.com' },
  new: { uid: 'u-new', name: 'Noor Haddad', email: 'noor@example.com' },
  invited: { uid: 'u-invited', name: 'Ines Costa', email: 'ines@example.com' },
  asking: { uid: 'u-asking', name: 'Arda Yıldız', email: 'arda@example.com' },
  'lab-admin': { uid: 'demo', name: 'Sam Kaya', email: 'sam@example.com' },
} satisfies Record<string, Person>
export type PersonKey = keyof typeof PERSONS | 'signed-out'

const param = (name: string) => (typeof location === 'undefined' ? null : new URLSearchParams(location.search).get(name))
// Who the address names, kept for the tab: the stage signs them in (stage.ts) and seeds for them (seed.ts); signing in
// or out on the page changes who is signed in, kept by memory's auth in the tab's session.
const SAVED = 'situation:person'
export function personKey(): PersonKey {
  const named = param('person') as PersonKey | null
  if (named) sessionStorage.setItem(SAVED, named) // kit-ok: the stage's own session, dev only
  return named ?? (sessionStorage.getItem(SAVED) as PersonKey | null) ?? 'owner' // kit-ok: the stage's own session, dev only
}

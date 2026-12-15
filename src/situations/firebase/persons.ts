// Who a situation is seen as (D-472, docs/specs/situations.md §2, `?person=`): a key for each, pointing at the one cast
// (src/demo/fixtures/cast.ts): Pazar's team for its roles, people of their own for the rest. Light on purpose: sign-in
// reads it as the app starts, before the seed (seed.ts) has come.
import { CAST } from '../../demo/fixtures/cast'

export const PERSONS = {
  owner: CAST.you,
  editor: CAST.ayla,
  viewer: CAST.lena,
  new: CAST.noor,
  invited: CAST.ines,
  asking: CAST.arda,
  'lab-admin': CAST.you,
}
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

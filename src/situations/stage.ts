// The situations' stage's first module (D-472, D-494; vite.situations.config.ts writes it into the page before the
// app's entry): the backend's ports answered by Firebase in memory, with the stage's people (persons.ts), who the
// address names signed in (`?person=`, kept for the tab as Firebase keeps a session), and the seed the address names
// (seed.ts) written when the app starts Firebase. Dev only, never built.
import { chooseBackend } from '../data/backend/choose'
import { memory, memoryBackend } from '../memory'
import { PERSONS, personKey } from './firebase/persons'

const TAB = 'memory:'
memory.host = {
  // The seed imports the app's fixtures and ops, which must not be read before boot (data/store.ts reads Firebase as it
  // loads): it comes as code of its own, when the app starts Firebase.
  start: () => import('./firebase/seed').then((m) => m.seedSituation()), // kit-ok: the situations' stage, dev only, never built; after boot on purpose
  people: [PERSONS.owner, ...Object.values(PERSONS).filter((p) => p !== PERSONS.owner)],
  session: {
    get: (k) => sessionStorage.getItem(TAB + k), // kit-ok: the stage's own session, dev only
    set: (k, v) => sessionStorage.setItem(TAB + k, v), // kit-ok: the stage's own session, dev only
  },
}
// The address names who is signed in; without it the tab keeps who it had, the owner at first.
const named = new URLSearchParams(location.search).get('person')
const key = personKey()
if (named || !memory.host.session.get('person')) memory.host.session.set('person', key === 'signed-out' ? 'signed-out' : PERSONS[key].uid)
chooseBackend(memoryBackend)

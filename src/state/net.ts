// A request made with `fetch` (D-458, docs/specs/loads.md): its one home, so every request the app makes outside
// Firebase's own is counted where it is made (check:kit's `rawFetch` refuses a bare `fetch(` anywhere else).
// Written to the loads list (state/loads.ts, on only in dev and in the measure's build): the name given here and how
// long the answer's head took. Never the address, the headers or the body: a model's request carries a person's key
// and their words (CLAUDE.md's rule on keys).
import { loadBegan } from './loads'
import { faulty } from '../situations/faults'

// A `fetch` that counts itself under `what` (`openai`, `claude`, `a font`).
export function request(what: string): typeof fetch {
  return async (...args) => {
    const answered = loadBegan('call', what)
    try {
      const res = await (import.meta.env.DEV ? faulty('fetch', what, () => fetch(...args)) : fetch(...args))
      answered(res.ok ? undefined : { failed: true })
      return res
    } catch (e) {
      answered({ failed: true })
      throw e
    }
  }
}

// A part (D-458, docs/specs/loads.md): code that comes later than the first screen, declared once and used through this
// one door, so every part waits, fails, is fetched ahead and is measured the same way.
//
// A part is declared in a `*.parts.ts` file beside what uses it (the only files that may write `import(…)`:
// check:kit's `laterCode`), with its name and its moment:
//   after      right after the first screen (a signed-in page's code)
//   workspace  when a workspace opens
//   opened     when someone opens it (settings' agent page, the editor, a PDF, importing)
// and what it shows: while it comes (`waits`) and when its fetch fails (`fails`). Drawn with `PartView`
// (src/ui/patterns/PartView.tsx), which draws both from the declaration; or used with `load()` in a handler, where
// the caller shows them (`as: 'caller'`, with the words for what that is). The gallery lists every part with both
// (PartView's example, "every part"), so what a person sees while code comes is looked at in one place.
import { loadBegan } from './loads'
import { reloadOnce } from './reload'
import { faulty } from '../situations/faults'


export type Moment = 'after' | 'workspace' | 'opened'

// While it comes: the curtain holds (a whole page; `says` is the curtain's line), soft lines in its place, soft in its
// page's shape, a line with
// the cursor, nothing at all (the page does without it meanwhile), or whatever its caller shows.
export type Waits =
  | { as: 'curtain'; key: string; says: string }
  | { as: 'soft'; says: string; lines?: number }
  // Soft, laid out as its page will be (D-466): its groups, rows and tools where they'll stand, the words already known
  // there from the start. The place that draws it knows its page, so it gives the shape (PartView's `shape`).
  | { as: 'shaped'; says: string }
  | { as: 'line'; says: string }
  | { as: 'nothing' }
  | { as: 'caller'; says: string }
// When its fetch fails: it stays and says so (D-453), it goes to the page's error boundary (a whole page), the page
// does without it, or whatever its caller shows.
export type Fails = 'says' | 'throws' | 'nothing' | { as: 'caller'; says: string }
export type Shows = { waits: Waits; fails: Fails }

export type Part<M> = {
  name: string
  moment: Moment
  shows: Shows
  // The part, fetched once. A fetch that failed is asked for anew the next time; a page left open across a deploy
  // can't fetch the old files, so the tab reloads once onto the new version (state/reload.ts) and the failure goes on
  // to whoever asked.
  load: () => Promise<M>
  // The part if it is already here, so what draws it needn't wait a frame for it.
  now: () => M | null
  // Asked for before it is needed. A failure here only waits: opening it tries again.
  ahead: () => void
}

// Every part declared so far (in the files loaded so far), for the gallery's list and the console (`window.__parts`
// in dev).
const PARTS: Part<unknown>[] = []
export const allParts = (): readonly Part<unknown>[] => PARTS
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __parts: Part<unknown>[] }).__parts = PARTS

// Dev only, for the gallery: a part kept from coming (`waiting`) or made to fail (`failed`), so what a person sees
// meanwhile can be looked at in its real place. Never in the app's build.
const HELD = import.meta.env.DEV ? new Map<string, 'waiting' | 'failed'>() : null
export function holdPart(name: string, how: 'waiting' | 'failed' | null) {
  if (how) HELD?.set(name, how)
  else HELD?.delete(name)
}

export function part<M>(name: string, moment: Moment, get: () => Promise<M>, shows: Shows): Part<M> {
  let here: M | null = null
  let asking: Promise<M> | null = null
  const ask = () => {
    const held = HELD?.get(name)
    if (held) return held === 'waiting' ? new Promise<M>(() => {}) : Promise.reject<M>(new Error(`${name}: held back as failed (dev)`))
    if (asking) return asking
    const came = loadBegan('part', name)
    return (asking = (import.meta.env.DEV ? faulty('code', name, get) : get()).then(
      (m) => (came(), (here = m)),
      (e) => {
        came({ failed: true })
        asking = null
        throw e
      },
    ))
  }
  const p: Part<M> = {
    name,
    moment,
    shows,
    load: () => ask().catch(reloadOnce),
    now: () => (HELD?.has(name) ? null : here),
    ahead: () => void ask().catch(() => {}),
  }
  PARTS.push(p as Part<unknown>)
  return p
}

// While nothing else is going on.
export function whenIdle(go: () => void) {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 3000 })
  else setTimeout(go, 1500)
}

// A part (D-458, docs/specs/loads.md): code that comes later than the first screen, declared once and used through this
// one door, so every part waits, fails, is fetched ahead and is measured the same way.
//
// A part is declared in a `*.parts.ts` file beside what uses it (the only files that may write `import(…)`:
// check:kit's `laterCode`), with its name and its moment:
//   after      right after the first screen (a signed-in page's code)
//   workspace  when a workspace opens
//   opened     when someone opens it (settings' agent page, the editor, a PDF, importing)
// Used with `load()` in a handler, or drawn with `PartView` (src/ui/patterns/PartView.tsx), which says what stands
// there while it comes and what a failure shows.
import { loadBegan } from './loads'
import { reloadOnce } from './reload'

export type Moment = 'after' | 'workspace' | 'opened'

export type Part<M> = {
  name: string
  moment: Moment
  // The part, fetched once. A fetch that failed is asked for anew the next time; a page left open across a deploy
  // can't fetch the old files, so the tab reloads once onto the new version (state/reload.ts) and the failure goes on
  // to whoever asked.
  load: () => Promise<M>
  // The part if it is already here, so what draws it needn't wait a frame for it.
  now: () => M | null
  // Asked for before it is needed. A failure here only waits: opening it tries again.
  ahead: () => void
}

// Every part declared so far, for the board and the console (`window.__parts` in dev).
const PARTS: Part<unknown>[] = []
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __parts: Part<unknown>[] }).__parts = PARTS

export function part<M>(name: string, moment: Moment, fetch: () => Promise<M>): Part<M> {
  let here: M | null = null
  let asking: Promise<M> | null = null
  const ask = () => {
    if (asking) return asking
    const came = loadBegan('part', name)
    return (asking = fetch().then(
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
    load: () => ask().catch(reloadOnce),
    now: () => here,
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

// Whether the whole workspace is here (D-458, docs/specs/loads.md): a workspace opens in tiers, what the canvas draws
// first and the rest a moment after, and **reading may be partial, writing never is**. Every delete, merge, undo and
// agent change decides what to write from the workspace in memory, so none may run on part of one: while this is
// false every tracked write is refused (history.ts' lock, set by the workspace's layout) and the agent waits.
// True when no workspace is open, and in the demo and the gallery, where everything is there from the start.
import { useSyncExternalStore } from 'react'

let whole = true
const subs = new Set<() => void>()

export const isWhole = () => whole

export function setWhole(now: boolean) {
  if (now === whole) return
  whole = now
  for (const s of [...subs]) s()
}

const listen = (on: () => void) => (subs.add(on), () => void subs.delete(on))

// Settles once the whole workspace is here (at once when it already is).
export function whenWhole(): Promise<void> {
  if (whole) return Promise.resolve()
  return new Promise((ok) => {
    const off = listen(() => {
      if (!whole) return
      off()
      ok()
    })
  })
}

export const useWhole = () => useSyncExternalStore(listen, isWhole)

// Dev only (check:flows): the second tier kept from being asked for (`?holdRest` on the address, read as the page
// starts), so a flow can stand in the moment before the whole workspace is here; `letRest()` lets it come.
let held = false
export const restHeld = () => held
export function holdRest(now: boolean) {
  if (now === held) return
  held = now
  for (const s of [...subs]) s()
}
export const useRestHeld = () => useSyncExternalStore(listen, restHeld)

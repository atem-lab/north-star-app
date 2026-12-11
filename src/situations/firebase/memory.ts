// What the situations' Firebase in memory keeps (D-472, docs/specs/situations.md §4): Firestore's documents by path, the
// Realtime Database's tree, Storage's files, who is signed in, and who is listening. One page load is one situation:
// it starts from the seed its address names (seed.ts) and is gone with the page.
type Look = () => void

const looks = new Set<Look>()
let telling = false
// The seed, once it is written: nothing answers before it (app.ts starts it).
let ready: Promise<unknown> = Promise.resolve()

export const memory = {
  docs: new Map<string, unknown>(),
  tree: {} as Record<string, unknown>,
  files: new Map<string, Blob>(),

  // Everything answers only once `p` (the seed) is done.
  waitFor(p: Promise<unknown>) {
    ready = p
  },

  // The time as the server would write it.
  now: () => Date.now(),

  // A new id as Firestore and the Realtime Database make them: letters and digits.
  newId(length: number) {
    const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    return Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => ABC[b % ABC.length]).join('')
  },

  // The server's answer to a read or a write: in a moment, never in the same breath (as a network is).
  answer: () => ready.then(() => new Promise<void>((done) => setTimeout(done, 0))),

  // Something was written: every listener looks again (once for a run of writes in the same breath).
  changed() {
    if (telling) return
    telling = true
    queueMicrotask(() => {
      telling = false
      for (const look of [...looks]) look()
    })
  },

  // A listener: it looks in a moment, then after every write. Gives back what lets go of it.
  listen(look: Look): () => void {
    let on = true
    const once = () => on && look()
    looks.add(once)
    void ready.then(() => setTimeout(once, 0))
    return () => {
      on = false
      looks.delete(once)
    }
  },
}

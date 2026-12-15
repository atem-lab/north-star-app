// What Firebase in memory keeps (D-494, docs/specs/demo-seam.md; first the situations' stage's, D-472): Firestore's
// documents by path, the Realtime Database's tree, Storage's files, and who is listening. The other adapter of the
// backend's ports (src/data/backend/), for the pages that have no Firebase: the situations' stage, the gallery, the
// demo realm. What a page starts from, who can sign in and what its tab keeps are the page's (`host`, set before the
// app starts); everything else is gone with the page.
type Look = () => void

export type Person = { uid: string; name: string; email: string }
// What the page gives the memory, before the app starts Firebase.
export type Host = {
  // What the page starts from, written when the app starts Firebase (`initializeApp`); nothing answers before it.
  start: () => unknown
  // Who can sign in; the first when signing in names no one.
  people: readonly Person[]
  // What the tab keeps across its pages (who is signed in, how, the sign-in links): the stage keeps it in the tab's
  // session, so a reload keeps it as a browser does; elsewhere only for the page.
  session: { get: (key: string) => string | null; set: (key: string, value: string) => void }
}
const kept = new Map<string, string>()

const looks = new Set<Look>()
let telling = false
// The seed, once it is written: nothing answers before it (app.ts starts it).
let ready: Promise<unknown> = Promise.resolve()

export const memory = {
  host: { start: () => {}, people: [], session: { get: (k) => kept.get(k) ?? null, set: (k, v) => void kept.set(k, v) } } as Host,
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

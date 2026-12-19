// What this browser holds on to until it is safe elsewhere (D-519): a recording's sound as it is made, a few seconds at
// a time, until it has been uploaded, so a crash or a closed tab loses nothing. In IndexedDB, the one place that takes
// sound; the settings are local.ts's. Never throwing: where the browser refuses it, nothing is kept and the recording is
// only in the page.
const DB = 'north-star'
const STORE = 'recordings'

export type KeptPart = { sound: ArrayBuffer; seconds: number; levels: number[] }

let opened: Promise<IDBDatabase> | null = null
const open = () =>
  (opened ??= new Promise<IDBDatabase>((ok, no) => {
    const asked = indexedDB.open(DB, 1)
    asked.onupgradeneeded = () => asked.result.createObjectStore(STORE)
    asked.onsuccess = () => ok(asked.result)
    asked.onerror = () => no(asked.error)
  }).catch((e) => {
    opened = null
    throw e
  }))

// A recording's parts have the keys [its id, 0], [its id, 1]…
const all = (id: string) => IDBKeyRange.bound([id, 0], [id, Infinity])

async function run<T>(mode: IDBTransactionMode, ask: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  try {
    const db = await open()
    return await new Promise<T>((ok, no) => {
      const t = db.transaction(STORE, mode)
      const asked = ask(t.objectStore(STORE))
      t.oncomplete = () => ok(asked.result)
      t.onabort = t.onerror = () => no(t.error)
    })
  } catch {
    return null
  }
}

export const keepPart = (id: string, n: number, part: KeptPart) => run('readwrite', (s) => s.put(part, [id, n]))
export const keptParts = async (id: string) => ((await run('readonly', (s) => s.getAll(all(id)))) ?? []) as KeptPart[]
export const forgetParts = (id: string) => run('readwrite', (s) => s.delete(all(id)))

// Which adapter answers the backend's ports in dev (D-494, docs/specs/demo-seam.md), where one server serves every page:
// Firebase itself unless the page chose another before anything read a port. Firebase in memory on the situations'
// stage, the gallery and the demo realm (src/memory/), chosen by their entries' first line. vite.config.ts'
// `backendSwitch` makes each port answer through `adapterOf`; a build has no switch, its adapter given by the build.
export type BackendPackage = 'app' | 'auth' | 'database' | 'firestore' | 'functions' | 'storage'
export type Backend = Record<BackendPackage, object>

let chosen: Backend | null = null
const read = new Set<BackendPackage>()

// The page's adapter, chosen once, before any port has been read (a port reads it as it loads).
export function chooseBackend(b: Backend) {
  if (read.size) throw new Error(`the backend was chosen after ${[...read].join(', ')} had been read: choose it in the page's entry, first`)
  chosen = b
}

// Whether the page chose an adapter: then Firebase starts whatever the build's config says (data/firebase.ts).
export const backendChosen = () => chosen !== null

export function adapterOf(p: BackendPackage): object | undefined {
  read.add(p)
  return chosen?.[p]
}

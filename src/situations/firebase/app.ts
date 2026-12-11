// `firebase/app` on the situations' stage (D-472, docs/specs/situations.md §4): starting the app is where the situation
// is seeded (seed.ts), as Firebase starts at boot (src/app/boot.ts). The seed comes as code of its own, after: it
// imports the app's fixtures and ops, which must not be read before boot (data/store.ts reads Firebase as it loads).
// Every answer from memory waits for it. Never in a build of the app.
import { memory } from './memory'

type App = { name: string; options: Record<string, unknown> }
let app: App | null = null

export function initializeApp(options: Record<string, unknown>): App {
  if (!app) memory.waitFor(import('./seed').then((m) => m.seed())) // kit-ok: the situations' stage, dev only, never built; after boot on purpose
  return (app ??= { name: '[DEFAULT]', options })
}
export const getApp = () => app
export const getApps = () => (app ? [app] : [])

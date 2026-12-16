// `firebase/app` in memory (D-494; first the situations' stage's, D-472): starting the app is where the page's data is
// written (`memory.host.start`), as Firebase starts at boot (src/app/boot.ts); every answer from memory waits for it.
import { memory } from './memory'
import { ORIGIN } from './database'

type App = { name: string; options: Record<string, unknown> }
let app: App | null = null

export function initializeApp(options: Record<string, unknown>): App {
  if (!app) memory.waitFor(Promise.resolve().then(() => memory.host.start()))
  // Memory always has a Realtime Database, whatever the config names.
  return (app ??= { name: '[DEFAULT]', options: { ...options, databaseURL: ORIGIN } })
}
export const getApp = () => app
export const getApps = () => (app ? [app] : [])

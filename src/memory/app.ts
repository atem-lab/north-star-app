// `firebase/app` in memory (D-494; first the situations' stage's, D-472): starting the app is where the page's data is
// written (`memory.host.start`), as Firebase starts at boot (src/app/boot.ts); every answer from memory waits for it.
import { memory } from './memory'

type App = { name: string; options: Record<string, unknown> }
let app: App | null = null

export function initializeApp(options: Record<string, unknown>): App {
  if (!app) memory.waitFor(Promise.resolve().then(() => memory.host.start()))
  return (app ??= { name: '[DEFAULT]', options })
}
export const getApp = () => app
export const getApps = () => (app ? [app] : [])

// The situations' stage (D-472, docs/specs/situations.md §4): the app itself (index.html, its boot, its routes, its data
// code and doors), with `firebase/*` answered by Firebase in memory (src/situations/firebase/), seeded by the address
// (`?person=`, `?data=`) and failed where the address says (`?fault=`). `npm run situations` serves it; it is never
// built. Its env comes from src/situations/.env.situations alone, so the real project's config never reaches it.
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin, type UserConfig } from 'vite'
import app from './vite.config'
import { PREF } from './src/state/prefs'

const memory = fileURLToPath(new URL('./src/situations/firebase/', import.meta.url))
const base = app as UserConfig

// The demo's fixtures count their dates from the demo's day (src/demo/clock.ts reads it from demo.html's clock). On the
// stage the time is now (the default of the `time` axis): the day is today and the clock is the browser's own, so
// nothing is held. Written first in the page, before any module.
const clock: Plugin = {
  name: 'situations-clock',
  transformIndexHtml: () => [
    {
      tag: 'script',
      injectTo: 'head-prepend',
      children:
        'window.__demoClock={real:{now:()=>performance.now(),raf:(f)=>requestAnimationFrame(f),caf:(i)=>cancelAnimationFrame(i),setTimeout:(f,ms)=>setTimeout(f,ms),Date},day:Date.now(),step(){},restart(){},sceneTime:()=>performance.now()}',
    },
  ],
}

// A page of the stage keeps its own storage, in memory: what the browser kept, what this tab's earlier pages wrote (a
// reload or a link opened here keeps it, as a browser does), then the settings and keys its address gives (`theme`,
// `motion`, `size`, `background`, `kept` as JSON), so the address always wins and the browser's own storage is never
// written.
// Written as the page's first script, before the first paint reads the settings (src/state/prefs.ts).
function pageStorage(keys: Record<string, string>) {
  const q = new URLSearchParams(location.search)
  const m = new Map<string, string>()
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)! // kit-ok: the stage's storage, before any module
      m.set(k, localStorage.getItem(k)!) // kit-ok: the stage's storage, before any module
    }
  } catch {
    // Storage refused: the address alone.
  }
  // What this tab's earlier pages wrote, as a browser keeps it across a reload or a link opened in the same tab.
  const TAB = 'situation:storage'
  try {
    for (const [k, v] of Object.entries(JSON.parse(sessionStorage.getItem(TAB) ?? '{}'))) m.set(k, String(v))
  } catch {
    // Nothing kept, or not readable: the browser's alone.
  }
  for (const [axis, key] of Object.entries(keys)) {
    const v = q.get(axis)
    if (v) m.set(key, v)
  }
  try {
    for (const [k, v] of Object.entries(JSON.parse(q.get('kept') ?? '{}'))) m.set(k, String(v))
  } catch {
    // A `kept` that isn't JSON: nothing kept.
  }
  const save = () => sessionStorage.setItem(TAB, JSON.stringify(Object.fromEntries(m)))
  const api: Record<string, unknown> = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: unknown) => void (m.set(k, String(v)), save()),
    removeItem: (k: string) => void (m.delete(k), save()),
    clear: () => void (m.clear(), save()),
    key: (i: number) => [...m.keys()][i] ?? null,
  }
  const store = new Proxy(api, {
    ownKeys: () => [...m.keys()],
    getOwnPropertyDescriptor: (_, k) => (typeof k === 'string' && m.has(k) ? { value: m.get(k), enumerable: true, configurable: true } : undefined),
    get: (_, k) => (k === 'length' ? m.size : typeof k === 'string' && k in api ? api[k] : typeof k === 'string' ? m.get(k) : undefined),
  })
  Object.defineProperty(window, 'localStorage', { value: store, configurable: true })
}
const storage: Plugin = {
  name: 'situations-storage',
  transformIndexHtml: (_, ctx) =>
    /(gallery|demo)\.html$/.test(ctx.filename)
      ? []
      : [{ tag: 'script', injectTo: 'head-prepend', children: `(${pageStorage.toString()})(${JSON.stringify({ theme: PREF.theme, motion: PREF.motion, size: PREF.size, background: PREF.background })})` }],
}

export default defineConfig({
  ...base,
  plugins: [...(base.plugins ?? []), clock, storage],
  mode: 'situations',
  envDir: fileURLToPath(new URL('./src/situations/', import.meta.url)),
  resolve: { ...base.resolve, alias: [{ find: /^firebase\/(app|auth|database|firestore|functions|storage)$/, replacement: `${memory}$1.ts` }] },
  // The real SDK is never asked for here, so it isn't bundled ahead for the browser either.
  optimizeDeps: { ...base.optimizeDeps, exclude: ['firebase'] },
  server: { port: 5290, strictPort: true },
})

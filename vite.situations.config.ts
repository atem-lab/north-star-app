// The situations' stage (D-472, docs/specs/situations.md §4): the app itself (index.html, its boot, its routes, its data
// code and doors), with `firebase/*` answered by Firebase in memory (src/situations/firebase/), seeded by the address
// (`?person=`, `?data=`) and failed where the address says (`?fault=`). `npm run situations` serves it; it is never
// built. Its env comes from src/situations/.env.situations alone, so the real project's config never reaches it.
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin, type UserConfig } from 'vite'
import app from './vite.config'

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

export default defineConfig({
  ...base,
  plugins: [...(base.plugins ?? []), clock],
  mode: 'situations',
  envDir: fileURLToPath(new URL('./src/situations/', import.meta.url)),
  resolve: { ...base.resolve, alias: [{ find: /^firebase\/(app|auth|database|firestore|functions|storage)$/, replacement: `${memory}$1.ts` }] },
  // The real SDK is never asked for here, so it isn't bundled ahead for the browser either.
  optimizeDeps: { ...base.optimizeDeps, exclude: ['firebase'] },
  server: { port: 5290, strictPort: true },
})

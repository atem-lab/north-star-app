import { createLogger, defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { firstPaintScript } from './src/state/prefs'

// `composes: x from './Other.module.css'` makes postcss-modules add `:import` declarations with no source file, and Vite's
// url() rewriter warns about each. They never hold a url(), so the warning is noise; every other warning still shows.
const logger = createLogger()
const warnOnce = logger.warnOnce
logger.warnOnce = (msg, options) => {
  if (msg.includes('did not pass the `from` option')) return
  warnOnce(msg, options)
}

// Each page's script before the first paint, written from the keys and defaults the app's stores read (src/state/prefs.ts),
// wherever a page says `<!-- first-paint -->` (the app's and the demo's, and the dev pages'), in dev and in the build.
const firstPaint = {
  name: 'first-paint',
  transformIndexHtml: (html: string) => html.replace('<!-- first-paint -->', firstPaintScript()),
}

// Signing in by Google's or Microsoft's page in the same tab comes back through Firebase's helper pages on this site
// (`/__/auth/handler`, public/__/auth/, D-493; docs/specs/sign-in.md §8), which check the key in their address against
// the project's own in `/__/firebase/init.json`: written here from the build's config, never kept in the repo. Only the
// public web config is in it (the same as in the app's code). Not for the emulators' builds.
let firebaseEnv: Record<string, string> = {}
const firebaseInit = () => {
  const e = firebaseEnv
  if (e.VITE_USE_EMULATORS === 'true' || !e.VITE_FIREBASE_API_KEY) return null
  return JSON.stringify({
    apiKey: e.VITE_FIREBASE_API_KEY,
    appId: e.VITE_FIREBASE_APP_ID,
    authDomain: e.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL: e.VITE_FIREBASE_DATABASE_URL,
    // An app id is `1:<sender>:web:<hash>`.
    messagingSenderId: e.VITE_FIREBASE_APP_ID?.split(':')[1],
    projectId: e.VITE_FIREBASE_PROJECT_ID,
    storageBucket: e.VITE_FIREBASE_STORAGE_BUCKET,
  })
}
const authHelper = {
  name: 'firebase-init-json',
  configResolved: (c: { env: Record<string, string> }) => void (firebaseEnv = c.env),
  generateBundle(this: { emitFile: (f: { type: 'asset'; fileName: string; source: string }) => void }) {
    const json = firebaseInit()
    if (json) this.emitFile({ type: 'asset', fileName: '__/firebase/init.json', source: json })
  },
}

// The backend's ports in dev (D-494, docs/specs/demo-seam.md): one server serves the app (Firebase) and the pages with
// none (the components' examples, the demo realm, the situations' stage: Firebase in memory), so each port's
// `firebase/*` is answered by a switch made from the port's own list of names, giving the adapter the page chose
// (src/data/backend/choose.ts), else the SDK. Only on the dev server: a build is one page's, its adapter given by the
// build, the port a plain re-export that costs nothing.
const PORTS = fileURLToPath(new URL('./src/data/backend/', import.meta.url))
const SWITCH = '\0backend-switch:'
const backendSwitch = {
  name: 'backend-switch',
  apply: 'serve' as const,
  enforce: 'pre' as const,
  resolveId(id: string, importer?: string) {
    const m = /^firebase\/(app|auth|database|firestore|functions|storage)$/.exec(id)
    if (m && importer?.split('?')[0] === `${PORTS}${m[1]}.ts`) return SWITCH + m[1]
  },
  load(this: { addWatchFile: (f: string) => void }, id: string) {
    if (!id.startsWith(SWITCH)) return
    const pkg = id.slice(SWITCH.length)
    // Made again whenever its port changes (a name added while the server runs).
    this.addWatchFile(`${PORTS}${pkg}.ts`)
    const list = /export \{([^}]*)\} from/.exec(readFileSync(`${PORTS}${pkg}.ts`, 'utf8'))?.[1] ?? ''
    const names = list.split(',').map((n) => n.trim()).filter(Boolean)
    return [
      `import * as sdk from 'firebase/${pkg}'`,
      `import { adapterOf } from '/src/data/backend/choose.ts'`,
      `const m = adapterOf('${pkg}') ?? sdk`,
      ...names.map((n) => `export const ${n} = m.${n}`),
    ].join('\n')
  },
}

// What the built app may frame (D-518): itself (Firebase's sign-in helper, the lessons' demo) and https sites. Not the
// emulators' builds, whose sign-in frame is on http.
const framePolicy = {
  name: 'frame-policy',
  apply: 'build' as const,
  transformIndexHtml: () =>
    firebaseEnv.VITE_USE_EMULATORS === 'true' ? [] : [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: "frame-src 'self' https:" }, injectTo: 'head-prepend' as const }],
}

// Served from the root of its own domain (north-star.atem-lab.com, D-430); CI sets BASE_PATH (deploy.yml).
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  customLogger: logger,
  plugins: [react(), firstPaint, authHelper, framePolicy, backendSwitch],
  // This app's own port, so it never lands on another project's 5173; strict, so it fails rather than moving.
  server: { port: 5288, strictPort: true },
  // The backend's switches (above) import the SDK themselves, which the dev server's first look at the pages doesn't
  // see: bundled at the start, so the server never bundles anew mid-page (a second React, every hook null).
  optimizeDeps: { include: ['firebase/app', 'firebase/auth', 'firebase/database', 'firebase/firestore', 'firebase/functions', 'firebase/storage'] },
  // The libraries every page needs at once in files of their own, named by what's in them: a deploy changes only the
  // app's own files, so a visitor keeps the libraries from before (D-288). The rest stays with what imports it (the
  // workspace's chunk, D-287).
  build: {
    // No modulepreload polyfill in the first load: only a browser without `modulepreload` (Safari before 17, Firefox
    // before 115) used it, and there the files still come, each when its importer asks; about 0.3 KB gzipped off
    // the first load's budget (D-451).
    modulePreload: { polyfill: false },
    rolldownOptions: {
      // The app. The onboarding's demo realm (demo.html, D-315) is a build of its own (vite.demo.config.ts), so the
      // modules it shares with the app never split the app's chunks. The dev server serves both pages.
      // Paths from the project's root (where npm runs Vite).
      input: {
        main: 'index.html',
      },
      // Files shared by several later parts stay files of their own: rolldown otherwise puts them into one of those parts
      // (the coach's), which then waits for files that wait for it, and no workspace opened (2026-12-19). The small ones
      // this leaves are gathered by `base` and `workspace-base` below; check:bundle refuses built files in a ring.
      experimental: { chunkOptimization: { mergeCommonChunks: false } },
      output: {
        codeSplitting: {
          groups: [
            // Firebase in the moments it is needed (D-451): the app and the sign-in with the landing; Firestore and the
            // Realtime Database with the first signed-in page; Storage and Functions when something asks for them. Each
            // with its `firebase/x` door (a re-export): left in the first group, it would bring the rest with the landing.
            // What they all stand on, and the sign-in, first: a group takes what its modules import too, so without
            // this the shared base would go to Firestore's file and the landing would fetch that after all.
            { name: 'firebase', test: /node_modules[\\/](@?firebase[\\/](app|auth|util|component|logger)|idb|tslib)[\\/]/, priority: 6 },
            { name: 'firebase-data', test: /node_modules[\\/](@?firebase[\\/](firestore|database|webchannel-wrapper)|re2js)[\\/]/, priority: 5 },
            { name: 'firebase-storage', test: /node_modules[\\/]@?firebase[\\/]storage[\\/]/, priority: 4 },
            { name: 'firebase-functions', test: /node_modules[\\/]@?firebase[\\/]functions[\\/]/, priority: 3 },
            // The app's own base that the first load and a later part both use (state, tokens, motion, the spinner): one
            // file, not a small one each (a part shared with the landing splits those out of main, D-491).
            { name: 'base', test: /src[\\/](state[\\/](local|part|loads|motion|theme|display|prefs|startPrefs|curtain)|styles[\\/]tokens|ui[\\/](foundation[\\/](feel|motionTokens|motion|arrived|usePart)|primitives[\\/](Spinner|Soft|Lamp|Loading|Button|ButtonGroup)|patterns[\\/]Failed))\b/, priority: 0 },
            // The same for a workspace: a few hundred bytes each, used by it and by parts opened in it. Only modules that
            // import nothing of the workspace's other files, or the two would wait for each other.
            { name: 'workspace-base', test: /src[\\/](data[\\/](shots|workspaceKey)|(model|ops)[\\/]retype|model[\\/]base64|views[\\/]workspace[\\/]documents[\\/](parting|shooting|live|useRoom))\.ts$/, priority: -1, includeDependenciesRecursively: false },
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|motion|motion-dom|motion-utils|framer-motion|zustand)[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
})

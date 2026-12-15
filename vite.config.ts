import { createLogger, defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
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

// Served from the root of its own domain (north-star.atem-lab.com, D-430); CI sets BASE_PATH (deploy.yml).
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  customLogger: logger,
  plugins: [react(), firstPaint],
  // This app's own port, so it never lands on another project's 5173; strict, so it fails rather than moving.
  server: { port: 5288, strictPort: true },
  // The libraries every page needs at once in files of their own, named by what's in them: a deploy changes only the
  // app's own files, so a visitor keeps the libraries from before (D-288). The rest stays with what imports it (the
  // workspace's chunk, D-287).
  build: {
    rolldownOptions: {
      // The app. The onboarding's demo realm (demo.html, D-315) is a build of its own (vite.demo.config.ts), so the
      // modules it shares with the app never split the app's chunks. The dev server serves both pages.
      // Paths from the project's root (where npm runs Vite).
      input: {
        main: 'index.html',
      },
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
            { name: 'base', test: /src[\\/](state[\\/](local|part|loads|motion|theme|display|prefs|startPrefs)|styles[\\/]tokens|ui[\\/](foundation[\\/](feel|motionTokens|motion)|primitives[\\/]Spinner))\b/, priority: 0 },
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|motion|motion-dom|motion-utils|framer-motion|zustand)[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
})

// Builds the browser's function (D-524) as functions/build.mjs does the others: the repo's own Vite, so it shares their
// guard on addresses (functions/src/link.ts); packages stay outside.
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const out = here('./lib')
rmSync(out, { recursive: true, force: true })
await build({
  root: here('..'),
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  envPrefix: 'NONE_',
  envDir: false,
  build: {
    ssr: true,
    outDir: out,
    target: 'node22',
    minify: false,
    rollupOptions: { external: (id) => /^[^./\0]/.test(id), input: { index: here('./src/index.ts') }, output: { format: 'es', entryFileNames: '[name].js', chunkFileNames: '[name]-[hash].js' } },
  },
})

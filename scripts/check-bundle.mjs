// What a visitor downloads before the first screen, kept from growing (D-451, docs/specs/loading.md). Two things, each
// held to scripts/bundle-baseline.json, which only shrinks:
//   reach   what src/main.tsx reaches by static imports is the first load: everything in it is fetched before anything
//           shows. KEPT_OUT names what belongs to a later moment (a signed-in page, a workspace, something opened);
//           one of them reached is refused, with the chain of imports that brings it. Fast: no build needed.
//   size    the first load's files as dist/index.html names them (its script, modulepreloads and stylesheets), gzipped,
//           against the budget. Needs a build (`npm run build`); without dist/ only `reach` runs, and says so.
//   npm run check:bundle                both (size only with a build there)
//   npm run check:bundle -- --reach     only the reach
//   npm run check:bundle -- --list      print the first load: every module reached, every file and its size
//   npm run check:bundle -- --write     lower the baseline to today's (never raises it)
// A static `import` is followed; `import type`, `import()` and `lazy(() => import())` are not: they are how something
// is kept for later.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { root } from './lib.mjs'

const baselinePath = path.join(root, 'scripts/bundle-baseline.json')
const args = process.argv.slice(2)
const ENTRY = 'src/main.tsx'
// The budget is written a little over what was measured (at least ROOM_KB, up to the next STEP_KB), so a few bytes more
// in a library's patch release, or CI's own config strings, don't refuse a build.
const STEP_KB = 5
const ROOM_KB = 3

// What the first load keeps out, by the moment it belongs to. A folder ends with `/`; anything else is a package (its
// subpaths too: `firebase/firestore` is not `firebase/auth`).
const KEPT_OUT = {
  'signed in (the workspaces page)': ['src/views/workspaces/', 'src/onboarding/', 'firebase/firestore', 'firebase/database'],
  'in a workspace': ['src/views/workspace/', 'src/ops/', 'src/data/workspaceData.ts'],
  'opened (settings, the agent, a document, an import or export)': [
    'src/agent/', 'src/io/', 'src/views/backoffice/', 'src/ui/patterns/Settings.tsx', 'src/data/importWorkspace.ts', 'src/data/exportWorkspace.ts',
    'firebase/storage', 'firebase/functions', 'fflate', 'pdfjs-dist', '@tiptap/', '@anthropic-ai/sdk', 'yjs',
  ],
}

// ---- reach: every module the entry reaches by static imports, each with the module that brought it first.
const IMPORT = /^[ \t]*(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]/gm
function resolve(from, spec) {
  const p = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec))
  return [p, `${p}.ts`, `${p}.tsx`, `${p}/index.ts`, `${p}/index.tsx`].find((c) => fs.existsSync(path.join(root, c)) && fs.statSync(path.join(root, c)).isFile())
}
function reach() {
  const from = new Map([[ENTRY, null]])
  const packages = new Map()
  const queue = [ENTRY]
  while (queue.length) {
    const f = queue.shift()
    const src = fs.readFileSync(path.join(root, f), 'utf8')
    for (const m of src.matchAll(IMPORT)) {
      const spec = m[1]
      if (!spec.startsWith('.')) {
        if (!packages.has(spec)) packages.set(spec, f)
        continue
      }
      const to = resolve(f, spec)
      if (!to || !/\.tsx?$/.test(to) || from.has(to)) continue
      from.set(to, f)
      queue.push(to)
    }
  }
  return { from, packages }
}
const chain = (from, f) => {
  const out = []
  for (let at = f; at; at = from.get(at)) out.push(at)
  return out.join(' ← ')
}
// { kept-out name: the chain that reaches it } for each one reached.
function reached({ from, packages }) {
  const found = {}
  for (const name of Object.values(KEPT_OUT).flat()) {
    if (name.startsWith('src/')) {
      const hit = [...from.keys()].find((f) => (name.endsWith('/') ? f.startsWith(name) : f === name))
      if (hit) found[name] = chain(from, hit)
    } else {
      const hit = [...packages.keys()].find((p) => (name.endsWith('/') ? p.startsWith(name) : p === name || p.startsWith(`${name}/`)))
      if (hit) found[name] = `${hit} ← ${chain(from, packages.get(hit))}`
    }
  }
  return found
}

// ---- size: the files dist/index.html asks for at once, gzipped.
function firstLoad() {
  const html = path.join(root, 'dist/index.html')
  if (!fs.existsSync(html)) return null
  const files = [...fs.readFileSync(html, 'utf8').matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+\.(?:js|css))"/g)].map((m) => m[1].replace(/^\//, ''))
  return files.map((f) => {
    const body = fs.readFileSync(path.join(root, 'dist', f))
    return { file: f, raw: body.length, gz: zlib.gzipSync(body, { level: 9 }).length }
  })
}
const kb = (n) => (n / 1024).toFixed(1)

const graph = reach()
const now = reached(graph)
const files = args.includes('--reach') ? null : firstLoad()
const gz = files ? files.reduce((n, f) => n + f.gz, 0) : null
const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')) : { reach: [], firstLoadKb: null }

if (args.includes('--list')) {
  console.log(`check:bundle: the first load reaches ${graph.from.size} modules and ${graph.packages.size} package paths`)
  for (const f of [...graph.from.keys()].sort()) console.log(`  ${f}`)
  for (const p of [...graph.packages.keys()].sort()) console.log(`  ${p}`)
  if (files) {
    console.log(`\nits files (${kb(gz)} KB gzipped):`)
    for (const f of [...files].sort((a, b) => b.gz - a.gz)) console.log(`  ${kb(f.gz).padStart(7)} KB gz ${kb(f.raw).padStart(8)} KB  ${f.file}`)
  }
  process.exit(0)
}

if (args.includes('--write')) {
  // Only down: what is reached no more leaves the list, and the budget follows a smaller first load.
  const keep = baseline.reach.filter((n) => n in now)
  const budget = gz === null ? baseline.firstLoadKb : Math.min(baseline.firstLoadKb ?? Infinity, Math.ceil((gz / 1024 + ROOM_KB) / STEP_KB) * STEP_KB)
  const first = !fs.existsSync(baselinePath)
  fs.writeFileSync(baselinePath, `${JSON.stringify({ reach: first ? Object.keys(now).sort() : keep.sort(), firstLoadKb: budget }, null, 2)}\n`)
  console.log(`check:bundle: baseline written: ${(first ? Object.keys(now) : keep).length} kept-out things still reached, ${budget ?? 'no'} KB gzipped for the first load`)
  process.exit(0)
}

const refused = []
for (const [name, how] of Object.entries(now)) {
  if (baseline.reach.includes(name)) continue
  const when = Object.entries(KEPT_OUT).find(([, names]) => names.includes(name))[0]
  refused.push(`the first load reaches ${name}, which belongs to: ${when}\n      ${how}\n      Bring it with import() (or lazy()) where it is needed, or import only its types.`)
}
if (gz !== null && baseline.firstLoadKb !== null && gz / 1024 > baseline.firstLoadKb) {
  refused.push(`the first load is ${kb(gz)} KB gzipped, over its ${baseline.firstLoadKb} KB (npm run check:bundle -- --list says what is in it)`)
}
const gone = baseline.reach.filter((n) => !(n in now))
if (refused.length) {
  console.error(`check:bundle: ${refused.length} refused (D-451, docs/specs/loading.md)`)
  for (const r of refused) console.error(`  ✗ ${r}`)
  process.exit(1)
}
console.log(
  `check:bundle: the first load reaches ${graph.from.size} modules, ${Object.keys(now).length} kept-out things still (in the baseline, only shrinks)` +
    (gz === null ? '; no build in dist/, so its size was not measured' : `; ${kb(gz)} KB gzipped of ${baseline.firstLoadKb} KB`) +
    (gone.length ? `\n  no longer reached: ${gone.join(', ')} (npm run check:bundle -- --write takes them out of the baseline)` : ''),
)

// What a visitor downloads before the first screen, kept from growing (D-451, docs/specs/loading.md). Two things, each
// held to scripts/bundle-baseline.json, which only shrinks:
//   reach   what src/main.tsx reaches by static imports is the first load: everything in it is fetched before anything
//           shows. KEPT_OUT names what belongs to a later moment (a signed-in page, a workspace, something opened);
//           one of them reached is refused, with the chain of imports that brings it. Fast: no build needed.
//   size    the first load's files as dist/index.html names them (its script, modulepreloads and stylesheets), gzipped,
//           against the budget. Needs a build (`npm run build`); without dist/ only `reach` runs, and says so.
//   cycles  no built file waits for one that waits for it: which of them runs first then decides whether the page opens at
//           all (2026-12-19, every workspace: "hi is not a function"), and no other check runs the build that is
//           deployed (measure:loads' has a part more, so its files are cut elsewhere). Needs a build.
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

// ---- parts (D-458, docs/specs/loads.md): what each later moment and each part downloads, from the built files.
// A part's declaration survives the build as written, `part(name, moment, () => import(file), …)`, beside the list
// of files Vite fetches with it (`__vite__mapDeps`: what the file imports, its styles too). So: the files of each part,
// and from them the moments: `after` is the first load and every part of that moment (the workspaces page), `workspace`
// that and the workspace's parts; a part that comes when opened is counted by what it adds to a workspace already
// open (what it shares with the workspace is there by then).
function builtParts() {
  const dir = path.join(root, 'dist/assets')
  if (!fs.existsSync(dir)) return null
  const size = new Map()
  const gzOf = (f) => {
    if (!size.has(f)) size.set(f, fs.existsSync(path.join(root, 'dist', f)) ? zlib.gzipSync(fs.readFileSync(path.join(root, 'dist', f)), { level: 9 }).length : 0)
    return size.get(f)
  }
  const parts = new Map()
  // The app's files only: the lessons' demo is a build of its own (`demo-…`).
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.js') && !f.startsWith('demo-'))) {
    const code = fs.readFileSync(path.join(dir, name), 'utf8')
    const deps = code.match(/m\.f=\[([^\]]*)\]/)?.[1].match(/"[^"]+"/g)?.map((d) => d.slice(1, -1)) ?? []
    for (const m of code.matchAll(/\(`([^`]+)`,`(after|workspace|opened)`,(?:async)?\(\)=>(.*?),\{waits:/gs)) {
      const files = new Set([...m[3].matchAll(/import\(`\.\/([^`]+)`\)/g)].map((i) => `assets/${i[1]}`))
      for (const list of m[3].matchAll(/__vite__mapDeps\(\[([\d,]*)\]\)/g)) for (const i of list[1].split(',').filter(Boolean)) files.add(deps[Number(i)])
      parts.set(m[1], { moment: m[2], files })
    }
  }
  return { parts, gzOf }
}

// The parts as the source declares them (every `*.parts.ts`), to see that the build was read right.
function declaredParts() {
  const out = []
  const walk = (d) => {
    for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      const f = `${d}/${e.name}`
      if (e.isDirectory()) walk(f)
      else if (e.name.endsWith('.parts.ts')) for (const m of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/^export const \w+ = (import\.meta\.env\.\S+)?.*?part\('([^']+)', '(\w+)'/gm)) out.push({ name: m[2], moment: m[3], devOnly: !!m[1], file: f })
    }
  }
  walk('src')
  return out
}

function partSizes(first) {
  const built = builtParts()
  if (!built || !first) return null
  const { parts, gzOf } = built
  const missing = declaredParts().filter((p) => !p.devOnly && !parts.has(p.name))
  const sum = (set) => [...set].reduce((n, f) => n + gzOf(f), 0)
  const at = (moment, from) => new Set([...from, ...[...parts.values()].filter((p) => p.moment === moment).flatMap((p) => [...p.files])])
  const firstFiles = new Set(first.map((f) => f.file))
  const after = at('after', firstFiles)
  const workspace = at('workspace', after)
  const opened = [...parts].filter(([, p]) => p.moment === 'opened').map(([name, p]) => [name, sum(new Set([...p.files].filter((f) => !workspace.has(f))))])
  return { moments: { after: sum(after), workspace: sum(workspace) }, opened: Object.fromEntries(opened.sort((a, b) => b[1] - a[1])), missing, files: { after, workspace }, gzOf }
}
const momentBudget = (bytes) => Math.ceil((bytes / 1024 + ROOM_KB) / STEP_KB) * STEP_KB
// A part's budget: a KB over, or a fiftieth for a big one.
const partBudget = (bytes) => Math.ceil(bytes / 1024 + Math.max(1, bytes / 1024 / 50))

const graph = reach()
const now = reached(graph)
const files = args.includes('--reach') ? null : firstLoad()
const gz = files ? files.reduce((n, f) => n + f.gz, 0) : null
const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')) : { reach: [], firstLoadKb: null }
const sizes = partSizes(files)

if (args.includes('--list')) {
  console.log(`check:bundle: the first load reaches ${graph.from.size} modules and ${graph.packages.size} package paths`)
  for (const f of [...graph.from.keys()].sort()) console.log(`  ${f}`)
  for (const p of [...graph.packages.keys()].sort()) console.log(`  ${p}`)
  if (files) {
    console.log(`\nits files (${kb(gz)} KB gzipped):`)
    for (const f of [...files].sort((a, b) => b.gz - a.gz)) console.log(`  ${kb(f.gz).padStart(7)} KB gz ${kb(f.raw).padStart(8)} KB  ${f.file}`)
  }
  if (sizes) {
    const more = (set, than) => [...set].filter((f) => !than.has(f)).sort((a, b) => sizes.gzOf(b) - sizes.gzOf(a))
    const firstFiles = new Set(files.map((f) => f.file))
    console.log(`\nright after (the workspaces page): ${kb(sizes.moments.after)} KB gzipped in all; what it adds to the first load:`)
    for (const f of more(sizes.files.after, firstFiles)) console.log(`  ${kb(sizes.gzOf(f)).padStart(7)} KB gz  ${f}`)
    console.log(`\na workspace: ${kb(sizes.moments.workspace)} KB gzipped in all; what it adds to the workspaces page:`)
    for (const f of more(sizes.files.workspace, sizes.files.after)) console.log(`  ${kb(sizes.gzOf(f)).padStart(7)} KB gz  ${f}`)
    console.log('\nwhen opened, what each part adds to an open workspace:')
    for (const [name, bytes] of Object.entries(sizes.opened)) console.log(`  ${kb(bytes).padStart(7)} KB gz  ${name}`)
  }
  process.exit(0)
}

if (args.includes('--write')) {
  // Only down: what is reached no more leaves the list, and the budget follows a smaller first load.
  const keep = baseline.reach.filter((n) => n in now)
  const budget = gz === null ? baseline.firstLoadKb : Math.min(baseline.firstLoadKb ?? Infinity, Math.ceil((gz / 1024 + ROOM_KB) / STEP_KB) * STEP_KB)
  const first = !fs.existsSync(baselinePath)
  // The later moments and the parts: each down to today's, a new one in at today's.
  const down = (was, bytes, budgetOf) => Math.min(was ?? Infinity, budgetOf(bytes))
  const moments = sizes ? Object.fromEntries(Object.entries(sizes.moments).map(([m, b]) => [m, down(baseline.momentsKb?.[m], b, momentBudget)])) : baseline.momentsKb
  const partsKb = sizes ? Object.fromEntries(Object.entries(sizes.opened).map(([n, b]) => [n, down(baseline.partsKb?.[n], b, partBudget)])) : baseline.partsKb
  fs.writeFileSync(baselinePath, `${JSON.stringify({ reach: first ? Object.keys(now).sort() : keep.sort(), firstLoadKb: budget, ...(moments && { momentsKb: moments }), ...(partsKb && { partsKb }) }, null, 2)}\n`)
  console.log(`check:bundle: baseline written: ${(first ? Object.keys(now) : keep).length} kept-out things still reached, ${budget ?? 'no'} KB gzipped for the first load`)
  process.exit(0)
}

// ---- cycles: the built files that import each other in a ring, each ring's files.
function builtCycles() {
  const dir = path.join(root, 'dist/assets')
  if (!fs.existsSync(dir)) return []
  const to = new Map()
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.js')))
    to.set(f, [...fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/(?:\bfrom|\bimport)\s*["']\.\/([^"']+\.js)["']/g)].map((m) => m[1]))
  const reaches = new Map([...to.keys()].map((f) => {
    const seen = new Set()
    const queue = [...to.get(f)]
    for (let g = queue.pop(); g; g = queue.pop()) if (!seen.has(g)) seen.add(g) && queue.push(...(to.get(g) ?? []))
    return [f, seen]
  }))
  const rings = new Map()
  for (const [f, seen] of reaches) if (seen.has(f)) {
    const ring = [...seen].filter((g) => reaches.get(g)?.has(f)).sort().join(', ')
    rings.set(ring, ring)
  }
  return [...rings.keys()]
}

const refused = []
for (const ring of builtCycles())
  refused.push(`built files wait for each other: ${ring}\n      The page may not open, by which runs first. See vite.config.ts's \`chunkOptimization\` and \`codeSplitting\`.`)
// The situations' faults (D-472, src/situations/faults.ts) are dev only: no built file may hold them (the words every
// door's question reaches, said when faults are on).
if (fs.existsSync(path.join(root, 'dist')))
  for (const f of fs.readdirSync(path.join(root, 'dist'), { recursive: true }).filter((f) => String(f).endsWith('.js')))
    if (fs.readFileSync(path.join(root, 'dist', String(f)), 'utf8').includes('situations: faults at the doors'))
      refused.push(`dist/${f} holds the situations' faults, which are dev only: a door asks them without \`import.meta.env.DEV\``)
// Firebase in memory (D-494, src/memory/) answers the backend's ports on the pages with no Firebase; the app's own files
// never hold it (its address for the Realtime Database's refs is in every build of it). The demo's (`demo-…`) may.
if (fs.existsSync(path.join(root, 'dist/assets')))
  for (const f of fs.readdirSync(path.join(root, 'dist/assets')).filter((f) => f.endsWith('.js') && !f.startsWith('demo-')))
    if (fs.readFileSync(path.join(root, 'dist/assets', f), 'utf8').includes('https://memory.local'))
      refused.push(`dist/assets/${f} holds Firebase in memory, which only the pages with no Firebase choose: something the app's entry reaches imports src/memory/`)
for (const [name, how] of Object.entries(now)) {
  if (baseline.reach.includes(name)) continue
  const when = Object.entries(KEPT_OUT).find(([, names]) => names.includes(name))[0]
  refused.push(`the first load reaches ${name}, which belongs to: ${when}\n      ${how}\n      Bring it with import() (or lazy()) where it is needed, or import only its types.`)
}
if (gz !== null && baseline.firstLoadKb !== null && gz / 1024 > baseline.firstLoadKb) {
  refused.push(`the first load is ${kb(gz)} KB gzipped, over its ${baseline.firstLoadKb} KB (npm run check:bundle -- --list says what is in it)`)
}
if (sizes) {
  for (const p of sizes.missing) refused.push(`the part "${p.name}" (${p.file}) was not found in the build: check-bundle.mjs reads a part's declaration from the built files and no longer recognises it`)
  const WORDS = { after: 'right after the first screen (the workspaces page)', workspace: 'a workspace' }
  for (const [m, bytes] of Object.entries(sizes.moments)) {
    const was = baseline.momentsKb?.[m]
    if (was !== undefined && bytes / 1024 > was) refused.push(`${WORDS[m]} downloads ${kb(bytes)} KB gzipped in all, over its ${was} KB (npm run check:bundle -- --list says what is in it)`)
  }
  for (const [name, bytes] of Object.entries(sizes.opened)) {
    const was = baseline.partsKb?.[name]
    if (was === undefined) refused.push(`the part "${name}" has no budget yet: it adds ${kb(bytes)} KB gzipped when opened (npm run check:bundle -- --write takes it in)`)
    else if (bytes / 1024 > was) refused.push(`the part "${name}" adds ${kb(bytes)} KB gzipped when opened, over its ${was} KB`)
  }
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
    (sizes ? `\n  right after: ${kb(sizes.moments.after)} KB of ${baseline.momentsKb?.after ?? '?'}; a workspace: ${kb(sizes.moments.workspace)} KB of ${baseline.momentsKb?.workspace ?? '?'}; ${Object.keys(sizes.opened).length} parts that come when opened, each within its own` : '') +
    (gone.length ? `\n  no longer reached: ${gone.join(', ')} (npm run check:bundle -- --write takes them out of the baseline)` : ''),
)

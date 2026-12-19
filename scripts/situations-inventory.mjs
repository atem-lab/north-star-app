// What the app has, and which situations cover it (D-472, docs/specs/situations.md §8): `npm run situations:inventory`.
// Everything is read from the code's own lists, never kept by hand here:
// - paths: the routes (App.tsx), the fields of the address (`?focus=`, `?place=`…), Settings' pages;
// - parts (state/part.ts, every `*.parts.ts`): each seen waiting and seen failing;
// - data: every collection the rules know (firestore.rules) and every root of the Realtime Database's rules, each seen
//   failing to be read and refused when written;
// - calls (what functions/src exports with onCall, and the HTTP ones reached by `functionUrl`) and fetches
//   (`request(what)`): each seen failing, and calls slow too;
// - actions: every write a person makes, by its undo step's label (`label: '…'`), seen refused;
// - said: every file that draws a failure, a wait or an empty (`<Failed>`, `<Soft>`, `<Empty>`), seen drawing it;
// - generated: every route seen as every role, in each theme, with reduced motion, at each interface size, on each
//   device (the generated situations, §8).
// What covers them is what `check:situations` writes after a run (tests/situations/covered.json, a list of ids);
// until the runner exists nothing is covered.
//
// `-- --check`: a thing the app has that no situation covers and that isn't in scripts/situations-baseline.json is
// refused (a new part, door, path, action or failure place comes with its situation). The baseline only shrinks:
// `-- --write` drops what is covered or gone, never adds; `-- --admit <id part>` takes new ones in on purpose.
// `-- --list` prints every id, `-- <id part>` only those.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, walk } from './lib.mjs'

const args = process.argv.slice(2)
const flag = (f) => args.includes(f)
const admit = args.includes('--admit') ? args[args.indexOf('--admit') + 1] : null
const only = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--admit')

const read = (p) => readFileSync(join(root, p), 'utf8')
const src = walk('src', /\.(ts|tsx)$/).filter((p) => !/\.(gallery|situation|test)\.tsx?$/.test(p) && !/^src\/(gallery|demo|situations)\//.test(p))
const all = new Map(src.map((p) => [p, read(p)]))
const uniq = (xs) => [...new Set(xs)].sort()
const matches = (re, text) => [...text.matchAll(re)].map((m) => m[1])
const everywhere = (re) => uniq([...all.values()].flatMap((t) => matches(re, t)))

// ---- What the app has, by kind: [kind, id, what it means]
const items = []
const add = (kind, id, about) => items.some((i) => i.id === `${kind}:${id}`) || items.push({ kind, id: `${kind}:${id}`, about })

// Paths: the routes, the address's fields, Settings' pages.
const app = read('src/app/App.tsx')
const routes = uniq(matches(/<Route\s+path="([^"*]+)"/g, app))
const paths = read('src/app/paths.ts')
for (const [, name, value] of paths.matchAll(/export const ([A-Z_]+) = '([^']+)'/g)) routes.push(value)
routes.push('/workspaces/:id')
const ROUTES = uniq(routes)
for (const r of ROUTES) add('path', r, 'the page opened')
for (const f of everywhere(/\.get\('([a-z]+)'\)/g).filter((f) => ['canvas', 'focus', 'place', 'page', 'thread', 'deck', 'doc', 'folder', 'linked', 'beside', 'agent'].includes(f)))
  add('path', `?${f}`, 'the workspace opened with it in the address')
for (const p of matches(/\{ id: '([a-z-]+)', label: /g, read('src/ui/patterns/Settings.tsx'))) add('path', `settings/${p}`, 'Settings opened on that page')

// Parts: waiting and failing.
const parts = everywhere(/\bpart(?:<[^>]*>)?\(\s*'([^']+)'/g)
for (const p of parts) {
  add('part', `${p}:waits`, 'seen while its code comes')
  add('part', `${p}:fails`, 'seen when its code can’t come')
}

// Data: collections and the Realtime Database's roots.
const rules = read('firestore.rules')
// The content match's own list (`known()`), and every collection with a match of its own.
const known = rules.match(/function known\(\) \{\s*return collection in \[([^\]]+)\]/)?.[1] ?? ''
const collections = uniq([...matches(/'([a-zA-Z]+)'/g, known), ...matches(/match \/([a-zA-Z]+)\/\{/g, rules)].filter((c) => c !== 'databases' && c !== 'content'))
const rt = Object.keys(JSON.parse(read('database.rules.json')).rules)
for (const c of [...collections, ...rt.map((r) => `rtdb/${r}`)]) {
  add('data', `${c}:read-fails`, 'reading it fails (a listener or a read)')
  add('data', `${c}:write-refused`, 'writing it is refused')
}

// Calls and fetches.
// The server's own list: what functions/src exports for the app to call, and the HTTP ones it reaches by `functionUrl`.
const server = read('functions/src/index.ts')
const callable = uniq([...matches(/export const ([a-zA-Z]+) = onCall\(/g, server), ...everywhere(/functionUrl\(\s*'([a-zA-Z]+)'/g)])
for (const c of callable) {
  add('call', `${c}:fails`, 'the server function fails')
  add('call', `${c}:slow`, 'the server function answers late')
}
for (const f of everywhere(/(?<!wakeLock\?\.)\brequest\(\s*['`]([^'`$]+)/g)) add('fetch', `${f}:fails`, 'the request fails')

// Actions: every undo step's label (a `${…}` in it read as `*`): what `tracked()` is given, directly or through the
// ops (src/ops, `runUi`'s and `apply`'s options in src/data).
const writing = [...all].filter(([p]) => /^src\/(data|ops)\//.test(p)).map(([, t]) => t).join('\n')
// A label in quotes, or in backticks with `${…}` in it (whose own quotes and one level of braces are skipped).
const LABEL = String.raw`(?:'([^']{2,80})'|\`((?:[^\`$]|\$\{(?:[^{}]|\{[^{}]*\})*\})+)\`)`
const labelsIn = (re, text) => [...text.matchAll(re)].map((m) => (m[1] ?? m[2]).replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, '*'))
const labels = uniq([...labelsIn(new RegExp(`label: ${LABEL}`, 'g'), writing), ...[...all.values()].flatMap((t) => labelsIn(new RegExp(`tracked\\(\\s*${LABEL}`, 'g'), t))])
for (const l of labels.filter((l) => l !== '*')) add('action', `${l}:refused`, 'the write is refused')

// Said: a failure, a wait or an empty drawn.
for (const [p, t] of all)
  for (const what of ['Failed', 'Soft', 'Empty']) if (new RegExp(`<${what}\\b`).test(t)) add('said', `${p}:${what}`, `draws ${what}`)

// Generated: every route as every role, and in each setting and device.
const ROLES = ['signed-out', 'new', 'owner', 'editor', 'viewer', 'invited', 'asking', 'lab-admin']
const SETTINGS = ['theme=light', 'motion=reduced', 'size=75', 'size=150', 'background=off']
const DEVICES = ['laptop', 'tablet', 'phone', 'touch', 'keyboard', 'no-gpu']
for (const r of ROUTES) {
  for (const who of ROLES) add('generated', `${r}@person=${who}`, 'the page as that person')
  for (const s of [...SETTINGS, ...DEVICES.map((d) => `device=${d}`)]) add('generated', `${r}@${s}`, 'the page so')
}

// ---- What covers them.
const COVERED = join(root, 'tests/situations/covered.json')
const covered = new Set(existsSync(COVERED) ? JSON.parse(readFileSync(COVERED, 'utf8')) : [])
const BASE = join(root, 'scripts/situations-baseline.json')
const baseline = new Set(existsSync(BASE) ? JSON.parse(readFileSync(BASE, 'utf8')) : [])
const open = items.filter((i) => !covered.has(i.id))
const ids = new Set(items.map((i) => i.id))

if (flag('--list') || only.length) {
  for (const i of items.filter((i) => !only.length || only.some((o) => i.id.includes(o)))) console.log(`${covered.has(i.id) ? '✓' : '·'} ${i.id}  (${i.about})`)
}

const kinds = uniq(items.map((i) => i.kind))
console.log('kind        have  covered  open')
for (const k of kinds) {
  const of = items.filter((i) => i.kind === k)
  const c = of.filter((i) => covered.has(i.id)).length
  console.log(`${k.padEnd(10)} ${String(of.length).padStart(5)} ${String(c).padStart(8)} ${String(of.length - c).padStart(5)}`)
}
console.log(`${'in all'.padEnd(10)} ${String(items.length).padStart(5)} ${String(items.length - open.length).padStart(8)} ${String(open.length).padStart(5)}`)

if (flag('--write') || admit) {
  // Only shrinks: what is covered or gone leaves; only `--admit` brings a new one in.
  const next = [...baseline].filter((id) => ids.has(id) && !covered.has(id))
  if (admit) next.push(...open.filter((i) => i.id.includes(admit) && !baseline.has(i.id)).map((i) => i.id))
  const first = !existsSync(BASE)
  writeFileSync(BASE, JSON.stringify(uniq(first ? open.map((i) => i.id) : next), null, 1) + '\n')
  console.log(`situations:inventory: the baseline holds ${uniq(first ? open.map((i) => i.id) : next).length} open (scripts/situations-baseline.json)`)
}

if (flag('--check')) {
  const fresh = open.filter((i) => !baseline.has(i.id))
  if (fresh.length) {
    console.log(`\nsituations:inventory: ${fresh.length} new with no situation (D-472, docs/specs/situations.md §8):`)
    for (const i of fresh.slice(0, 40)) console.log(`  ✗ ${i.id}  (${i.about})`)
    console.log('Write its situation, or take it in on purpose: npm run situations:inventory -- --admit <id part>')
    process.exit(1)
  }
  console.log(`situations:inventory: nothing new without a situation; ${open.length} open in the baseline (only shrinks)`)
}

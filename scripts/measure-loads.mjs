// `npm run measure:loads`: what the app loads at each moment, measured (docs/specs/loads.md). The app's own build
// (with the loads list on, `VITE_LOADS=1`, on the Firebase emulators) is opened in headless Chrome as a new test
// person with two workspaces made from scripts/loads-seeds.mjs, and each moment is played: the landing, the
// workspaces page, a small workspace, a big one. For each, from the app's own list (`window.__loads`, state/loads.ts):
//   code      the script and style files fetched, gzipped, what was asked for ahead too (the next screen's code).
//             Which of it the screen needed can't be told by time here (with no network it all comes at once):
//             that is check:bundle's to say, from the build (`--list` marks what came after the holds let go)
//   sources   the listeners started, and how many of them the screen waited for
//   docs      the documents their first answers held
//   ready     the time until the last thing holding the curtain let go (the curtain itself then stays a moment more:
//             it never shows for under 0.9 s at the start, so `shows` says little about loading); `all here`: until
//             the last listener answered
// Each moment cold (nothing kept in the browser) and warm (opened again: the cache answers), on this machine's
// connection to the emulators ("local": no network, so the time is the app's own work) and on a slow one.
//
// What it holds (scripts/loads-baseline.json, only shrinks): the counts, which are the same on every run: listeners
// and documents (the code's size is check:bundle's to hold). Times differ from run to run and machine to machine: printed, never failed on.
//   npm run measure:loads              all of it (about two minutes), checked against the baseline
//   npm run measure:loads -- big       only the moments with `big` in their name
//   npm run measure:loads -- --list    every listener of every moment, with its time
//   npm run measure:loads -- --write   lower the baseline to today's (never raises it)
//   npm run measure:loads -- --json f  the whole report written to f
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { emulators, headless, previewServer, waitIn as wait } from './headless.mjs'
import { root } from './lib.mjs'
import { manyWorkspaces, SEEDS } from './loads-seeds.mjs'

const WHO = 'measure:loads'
const args = process.argv.slice(2)
const flag = (f) => args.includes(f)
const jsonAt = args.includes('--json') ? args[args.indexOf('--json') + 1] : null
const only = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--json')
const BASELINE = join(root, 'scripts', 'loads-baseline.json')
const READY_MS = 60000
// How long nothing new may be said before a moment counts as all here.
const QUIET_MS = 2000
const RUNS = 3
// A slow phone connection (about "fast 3G"): what Chrome's own throttle gives.
const SLOW = { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const kb = (bytes) => Math.round(bytes / 102.4) / 10
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]

// ---- The app's build with the loads list on, served as built.
const cache = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'north-star', 'measure-loads')
const dist = join(cache, 'dist')
mkdirSync(cache, { recursive: true })
console.log(`${WHO}: building the app (emulators, loads list on)`)
execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: root, env: { ...process.env, VITE_USE_EMULATORS: 'true', VITE_LOADS: '1', BASE_PATH: '/' }, stdio: ['ignore', 'inherit', 'inherit'] })
const gz = Object.fromEntries(readdirSync(join(dist, 'assets')).map((f) => [f, gzipSync(readFileSync(join(dist, 'assets', f)), { level: 9 }).length]))
const still = `/assets/${Object.keys(gz).find((f) => f.endsWith('.css'))}`

// ---- A document written past the rules (the emulator's admin access): for what no browser may write.
const enc = (v) =>
  v === null || v === undefined ? { nullValue: null }
    : typeof v === 'string' ? { stringValue: v }
      : typeof v === 'boolean' ? { booleanValue: v }
        : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
          : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } }
            : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } }
async function adminPut(path, fields) {
  const r = await fetch(`http://127.0.0.1:8080/v1/projects/demo-north-star/databases/(default)/documents/${path}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(fields).map(([k, x]) => [k, enc(x)])) }),
  })
  if (!r.ok) throw new Error(`${WHO}: couldn't write ${path} (${r.status})`)
}

// ---- One moment in one browser: cold, then warm.
const waitIn = (page, fn, what, ms = READY_MS) => wait(page, fn, what, ms)

// What the page said, until it has said nothing new for a while.
async function read(page) {
  await waitIn(page, () => window.__loads?.some((l) => l.kind === 'mark' && l.name === 'revealed'), 'the page never showed')
  let n = -1
  let since = Date.now()
  for (const end = Date.now() + READY_MS; Date.now() < end; await sleep(200)) {
    const now = await page.evaluate(() => window.__loads.length + performance.getEntriesByType('resource').length)
    if (now !== n) ((n = now), (since = Date.now()))
    else if (Date.now() - since >= QUIET_MS) break
  }
  return page.evaluate(() => ({
    loads: window.__loads,
    files: performance.getEntriesByType('resource').map((r) => ({ name: r.name, end: Math.round(r.responseEnd) })),
    entry: [...document.scripts].map((s) => s.src).filter(Boolean),
    long: window.__long ?? [],
  }))
}

function sum(raw, names) {
  const revealed = raw.loads.find((l) => l.kind === 'mark' && l.name === 'revealed').at
  const holds = raw.loads.filter((l) => l.kind === 'hold' && l.at <= revealed)
  // The moment the last thing holding the curtain let go: what answered by then is what the screen waited for.
  const letGo = Math.max(0, ...holds.map((h) => h.at + h.ms))
  const name = (n) => names.reduce((s, [id, word]) => s.split(id).join(word), n)
  const sources = raw.loads.filter((l) => l.kind === 'source').map((l) => ({ ...l, name: name(l.name) }))
  const waited = sources.filter((s) => s.at + s.ms <= letGo)
  const asset = (u) => u.split('/assets/')[1]
  const isCode = (f) => f && gz[f] && /\.(m?js|css)$/.test(f)
  const code = new Set([...raw.entry, ...raw.files.map((f) => f.name)].map(asset).filter(isCode))
  const early = new Set([...raw.entry, ...raw.files.filter((f) => f.end <= letGo).map((f) => f.name)].map(asset).filter(isCode))
  return {
    codeKb: kb([...code].reduce((n, f) => n + gz[f], 0)),
    waitedCodeKb: kb([...early].reduce((n, f) => n + gz[f], 0)),
    sources: sources.length,
    waitedSources: waited.length,
    docs: sources.reduce((n, s) => n + (s.docs ?? 0), 0),
    waitedDocs: waited.reduce((n, s) => n + (s.docs ?? 0), 0),
    reads: raw.loads.filter((l) => l.kind === 'read').length,
    calls: raw.loads.filter((l) => l.kind === 'call').length,
    // The places written to, not how often: a cursor is written for as long as the page is open.
    writes: raw.loads.filter((l) => l.kind === 'write').length,
    wrote: raw.loads.filter((l) => l.kind === 'write').map((l) => `${name(l.name)} ×${l.n}`),
    // Failures nobody waited for (state/loads.ts `noted`): a write's, a listener's, a read's or a call's.
    noted: [...new Set(raw.loads.filter((l) => l.kind === 'noted').map((l) => name(l.name)))],
    fromCache: sources.filter((s) => s.cache).length,
    failed: sources.filter((s) => s.failed).length,
    ready: Math.round(letGo),
    shows: revealed,
    files: [...code].map((f) => [f, kb(gz[f]), early.has(f)]).sort((a, b) => b[1] - a[1]),
    allHere: Math.max(revealed, ...sources.map((s) => s.at + s.ms)),
    holds: holds.map((h) => `${h.name} ${h.ms}`).join(', '),
    // After the page showed: how long it could not answer, in all and at its worst.
    stuck: raw.long.filter((t) => t.at >= revealed).reduce((n, t) => n + t.ms, 0),
    stuckWorst: Math.max(0, ...raw.long.filter((t) => t.at >= revealed).map((t) => t.ms)),
    stuckTasks: raw.long.filter((t) => t.at >= revealed).map((t) => `${t.at}+${t.ms}`).join(' '),
    list: sources.sort((a, b) => a.at + a.ms - (b.at + b.ms)),
  }
}

async function moment({ launch, url, path, user, slow, names, still: noGl }) {
  // No graphics card (CI's runner): no WebGL, as Chrome gives such a machine (D-468).
  const browser = await launch(noGl ? ['--disable-3d-apis'] : [])
  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 1440, height: 900 })
    const said = []
    page.on('pageerror', (e) => said.push(String(e.message)))
    const cdp = await page.createCDPSession()
    // Every stretch the page could not answer the person (a task over 50 ms), from the start of each page.
    await page.evaluateOnNewDocument(() => {
      window.__long = []
      try {
        new PerformanceObserver((l) => window.__long.push(...l.getEntries().map((e) => ({ at: Math.round(e.startTime), ms: Math.round(e.duration) })))).observe({ type: 'longtask', buffered: true })
      } catch {}
    })
    if (user) {
      await page.goto(`${url}/`, { waitUntil: 'load', timeout: READY_MS })
      await page.evaluate(async (u) => (await window.__flowLoad(), window.__flow.signIn(u)), user)
    }
    // Cold: off the app (a still file of the same site), nothing of it kept, then the moment.
    await page.goto(`${url}${still}`, { waitUntil: 'load', timeout: READY_MS })
    await page.evaluate(async () => {
      for (const d of await indexedDB.databases()) if (d.name?.startsWith('firestore/')) await new Promise((ok) => Object.assign(indexedDB.deleteDatabase(d.name), { onsuccess: ok, onerror: ok, onblocked: ok }))
    })
    await cdp.send('Network.clearBrowserCache')
    if (slow) await cdp.send('Network.emulateNetworkConditions', SLOW)
    await page.goto(`${url}${path}`, { waitUntil: 'load', timeout: READY_MS * 2 })
    const cold = sum(await read(page), names)
    // Warm: away and back, everything the browser kept still there.
    await page.goto(`${url}${still}`, { waitUntil: 'load', timeout: READY_MS })
    await page.goto(`${url}${path}`, { waitUntil: 'load', timeout: READY_MS * 2 })
    const warm = sum(await read(page), names)
    return { cold, warm, said }
  } finally {
    await browser.close()
  }
}

// ---- The run.
const stops = []
let report
try {
  const emu = await emulators(WHO)
  stops.push(emu.stop)
  const server = await previewServer(dist)
  stops.push(server.stop)
  const { launch } = await headless(WHO)

  // A person of this run's own, so the workspaces page lists these two workspaces and nothing left from before.
  const user = `Loads${Date.now().toString(36)}`
  const manyUser = `Many${Date.now().toString(36)}`
  let maker = await launch()
  let made
  let software = false
  try {
    let page = await maker.newPage()
    // Whether this browser draws WebGL in software (no graphics card: CI's runner). There carve's shaders (backdrop
    // and curtain) take minutes to compile and the page never shows in time, which no person sees: Chrome gives a
    // machine without a graphics card no WebGL. So the moments are measured as on such a machine, with none (D-468).
    software = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl')
      if (!gl) return false
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))
    })
    if (software) {
      console.log(`${WHO}: WebGL is drawn in software here: measured without WebGL, as a machine with no graphics card gets`)
      // The browser that seeds opens the landing too: with WebGL there, carve's compile held it past the protocol's
      // 3 minutes on CI (Runtime.callFunctionOn timed out), so it goes without WebGL as well.
      await maker.close()
      maker = await launch(['--disable-3d-apis'])
      page = await maker.newPage()
    }
    await page.goto(`${server.url}/`, { waitUntil: 'load', timeout: READY_MS })
    await waitIn(page, () => !!window.__flowLoad, 'the build never set window.__flowLoad (VITE_LOADS, VITE_USE_EMULATORS?)')
    made = await page.evaluate(
      async (u, seeds, many) => {
        await window.__flowLoad()
        const uid = await window.__flow.signIn(u)
        const out = { uid }
        for (const [k, s] of Object.entries(seeds)) out[k] = await window.__flow.seed(s)
        // The person with many workspaces, of this run's own too (D1): signed in only to learn their id.
        out.manyUid = await window.__flow.signIn(many)
        return out
      },
      user,
      SEEDS,
      manyUser,
    )
    // Their twenty workspaces, written past the rules (the emulator's admin), as a team's months would leave them.
    for (const d of manyWorkspaces(made.manyUid, 'many-other')) await adminPut(d.path, d.fields)
    // Each person's glance of each workspace, as the server makes them (docs/specs/glance.md): CI's emulators run no
    // functions, so they're written here, the same shape whatever is in them, so the page never asks for one.
    const glance = (wid) => ({ wid, at: Date.now(), moved: [], cut: false, tasks: [], more: false, asking: 0, picture: null })
    for (const k of Object.keys(SEEDS)) await adminPut(`users/${made.uid}/glance/${made[k].wid}`, glance(made[k].wid))
    for (const d of manyWorkspaces(made.manyUid, 'many-other')) if (/^workspaces\/[^/]+$/.test(d.path)) await adminPut(`users/${made.manyUid}/glance/${d.path.split('/')[1]}`, glance(d.path.split('/')[1]))
  } finally {
    await maker.close()
  }
  for (const k of Object.keys(SEEDS)) if (made[k].skipped) console.log(`${WHO}: the ${k} seed lost ${made[k].skipped} documents on the way in (scripts/loads-seeds.mjs)`)
  const names = [[`many-${made.manyUid.slice(0, 8)}`, 'many'], [made.manyUid, '{me}'], [made.uid, '{me}'], [`${user.toLowerCase()}@example.com`, '{my email}'], ...Object.keys(SEEDS).map((k) => [made[k].wid, `{${k}}`])]

  const MOMENTS = [
    { name: 'landing', path: '/', user: null },
    { name: 'workspaces page', path: '/workspaces', user },
    { name: 'workspaces page: many', path: '/workspaces', user: manyUser },
    ...Object.keys(SEEDS).map((k) => ({ name: `workspace: ${k}`, path: `/workspaces/${made[k].wid}`, user })),
  ].filter((m) => !only || m.name.includes(only))

  report = []
  for (const m of MOMENTS) {
    process.stdout.write(`${WHO}: ${m.name} `)
    // A first opening that isn't counted: it is the only one that writes the person into the workspace (their name in
    // the people list, when they were last here), so its counts are not those of every opening after.
    if (m.user) await moment({ launch, url: server.url, path: m.path, user: m.user, names, still: software })
    const runs = []
    for (let i = 0; i < RUNS; i++) (runs.push(await moment({ launch, url: server.url, path: m.path, user: m.user, names, still: software })), process.stdout.write('.'))
    const slow = await moment({ launch, url: server.url, path: m.path, user: m.user, names, still: software, slow: true })
    process.stdout.write('.\n')
    report.push({ name: m.name, runs, slow })
  }
} finally {
  for (const stop of stops) await stop()
}

// ---- The report.
const COUNTS = ['codeKb', 'sources', 'waitedSources', 'docs', 'waitedDocs', 'reads', 'calls', 'writes']
const rows = report.map(({ name, runs, slow }) => {
  const cold = runs.map((r) => r.cold)
  const same = (k) => cold.every((c) => c[k] === cold[0][k])
  return {
    name,
    counts: Object.fromEntries(COUNTS.map((k) => [k, same(k) ? cold[0][k] : null])),
    spread: Object.fromEntries(COUNTS.filter((k) => !same(k)).map((k) => [k, cold.map((c) => c[k])])),
    cold: { ready: median(cold.map((c) => c.ready)), shows: median(cold.map((c) => c.shows)), allHere: median(cold.map((c) => c.allHere)) },
    warm: { ready: median(runs.map((r) => r.warm.ready)), shows: median(runs.map((r) => r.warm.shows)), allHere: median(runs.map((r) => r.warm.allHere)), fromCache: runs[0].warm.fromCache, sources: runs[0].warm.sources },
    slow: { ready: slow.cold.ready, shows: slow.cold.shows, allHere: slow.cold.allHere, warmReady: slow.warm.ready },
    holds: cold[0].holds,
    stuck: { cold: median(cold.map((c) => c.stuck)), worst: median(cold.map((c) => c.stuckWorst)), warm: median(runs.map((r) => r.warm.stuck)), warmWorst: median(runs.map((r) => r.warm.stuckWorst)), slow: slow.cold.stuck, tasks: cold[0].stuckTasks },
    failed: Math.max(...cold.map((c) => c.failed)),
    said: [...new Set([...runs, slow].flatMap((r) => r.said))],
    list: cold[0].list,
    wrote: cold[0].wrote,
    noted: cold[0].noted,
    files: cold[0].files,
  }
})

const pad = (v, n) => String(v ?? '~').padStart(n)
const s = (ms) => `${(ms / 1000).toFixed(2)} s`
console.log(`\n${'moment'.padEnd(20)}${pad('code KB', 9)}${pad('listeners', 11)}${pad('waited for', 12)}${pad('docs', 7)}${pad('waited for', 12)} |${pad('ready', 9)}${pad('all here', 10)} |${pad('warm', 9)} |${pad('slow', 9)}${pad('warm', 9)}`)
for (const r of rows)
  console.log(
    `${r.name.padEnd(20)}${pad(r.counts.codeKb, 9)}${pad(r.counts.sources, 11)}${pad(r.counts.waitedSources, 12)}${pad(r.counts.docs, 7)}${pad(r.counts.waitedDocs, 12)} |${pad(s(r.cold.ready), 9)}${pad(s(r.cold.allHere), 10)} |${pad(s(r.warm.ready), 9)} |${pad(s(r.slow.ready), 9)}${pad(s(r.slow.warmReady), 9)}`,
  )
console.log(`\ncounts: the cold opening, the same in all ${RUNS} runs (~: they differed, see below). times: the middle of ${RUNS} runs on this machine with the emulators beside it; slow: one run on a slow phone connection.`)
for (const r of rows) {
  console.log(`\n${r.name}: the curtain was held by ${r.holds || 'nothing'}; opened again, ${r.warm.fromCache} of ${r.warm.sources} listeners were first answered by the cache; ${r.counts.reads ?? '~'} one-time reads, ${r.counts.calls ?? '~'} calls (server functions, requests), ${r.counts.writes ?? '~'} places written to`)
  console.log(`  after it showed the page could not answer for ${r.stuck.cold} ms in all (its longest stretch ${r.stuck.worst} ms); opened again ${r.stuck.warm} ms (${r.stuck.warmWorst}); on the slow connection ${r.stuck.slow} ms`)
  if (flag('--list') && r.stuck.tasks) console.log(`  stretches (at+ms): ${r.stuck.tasks}`)
  for (const [k, v] of Object.entries(r.spread)) console.log(`  ${k} differed between runs: ${v.join(', ')}`)
  if (r.failed) console.log(`  ${r.failed} listeners failed`)
  for (const e of r.said) console.log(`  an error on the page: ${e}`)
  for (const w of r.noted) console.log(`  failed, nobody waiting: ${w}`)
  if (flag('--list')) for (const [f, k, early] of r.files) console.log(`  ${pad(k, 7)} KB ${early ? '      ' : 'after '}${f}`)
  if (flag('--list')) for (const w of r.wrote) console.log(`  wrote ${w}`)
  if (flag('--list')) for (const l of r.list) console.log(`  ${pad(l.at, 6)} +${pad(l.ms, 5)} ms ${pad(l.docs ?? (l.failed ? 'failed' : ''), 6)} ${l.cache ? 'cache ' : '      '}${l.name}`)
}
if (jsonAt) (writeFileSync(jsonAt, JSON.stringify(rows, null, 1)), console.log(`\nthe whole report: ${jsonAt}`))

// ---- The baseline: counts only, and only those that were the same in every run.
// Not the code's size: check:bundle holds that, for every moment and part, from the build itself.
const HELD = ['sources', 'docs', 'waitedDocs', 'reads', 'calls', 'writes']
// What the curtain waited for depends a little on how fast the machine is: a small listener beside the workspace's
// own (the members, who read what) answers just before or just after the curtain lets go. A few documents of room; a
// heavy collection back in the frame is hundreds over.
const room = (k, was) => (k === 'waitedDocs' ? Math.max(10, Math.ceil(was / 20)) : 0)
const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null
const now = Object.fromEntries(rows.map((r) => [r.name, Object.fromEntries(HELD.filter((k) => r.counts[k] !== null).map((k) => [k, k.endsWith('Kb') ? Math.ceil(r.counts[k]) : r.counts[k]]))]))
if (flag('--write')) {
  const next = { ...(baseline ?? {}) }
  for (const [name, counts] of Object.entries(now)) next[name] = Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Math.min(v, baseline?.[name]?.[k] ?? v)]))
  writeFileSync(BASELINE, `${JSON.stringify(next, null, 2)}\n`)
  console.log(`\n${WHO}: baseline written (scripts/loads-baseline.json)`)
} else if (!baseline) {
  console.log(`\n${WHO}: no baseline yet (npm run measure:loads -- --write makes it)`)
} else {
  const over = []
  const under = []
  for (const [name, counts] of Object.entries(now))
    for (const [k, v] of Object.entries(counts)) {
      const was = baseline[name]?.[k]
      if (was === undefined) continue
      if (v > was + room(k, was)) over.push(`${name}: ${k} ${v}, over its ${was}`)
      if (v < was) under.push(`${name}: ${k} ${was} → ${v}`)
    }
  if (over.length) {
    console.error(`\n${WHO}: more is loaded than the baseline allows:\n  ${over.join('\n  ')}\nA load that belongs to a later moment starts there (docs/specs/loads.md); one that truly belongs here: say why, then npm run measure:loads -- --write after lowering something else, or raise the number by hand in scripts/loads-baseline.json.`)
    process.exit(1)
  }
  console.log(`\n${WHO}: within the baseline${under.length ? `; less than it now (npm run measure:loads -- --write keeps it):\n  ${under.join('\n  ')}` : ''}`)
}

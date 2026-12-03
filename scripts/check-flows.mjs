// `npm run check:flows`: what a person does, step by step, in the real components, checked at each step (D-455).
// The unit tests try each part alone; a fault where parts meet (a card's panel that closed but never left, keeping
// Escape from the plane's focus under it, found by hand) slips past them. A flow is a file in tests/flows/
// (`<name>.flow.mjs`) and runs in headless Chrome with real key presses and clicks, on one of two grounds:
// - `stage`: the demo realm (src/demo/flowStages.ts: a made-up workspace, no Firebase, every write refused), its clock
//   moved on only by the flow (`f.tick`), so every run is the same. A flow's `query` goes on the page's address
//   (`agentStub=1`: the agent answers from its dev stub, no model, no key).
// - `seed`: the real app on the Firebase emulators, for what writes (making, moving, deleting, undoing): signed in as
//   Alice, on a workspace of its own made from the seed by the app's import (src/data/flowSeed.ts), opened at
//   `open(ids)` (the ids the import gave, by piece name and card title: `f.ids`). Real time: `f.tick` waits. The
//   emulators are started for the run (auth, firestore, database) unless they already answer on their ports.
// By hand and in CI's own job, not in the write hook.
//   npm run check:flows -- escape     only the flows with `escape` in their file's name
//   FLOWS_DEBUG=1 npm run check:flows  each step printed as it's taken
import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { devServer, headless } from './headless.mjs'
import { root } from './lib.mjs'

const READY_MS = 60000
const EMULATORS_MS = 60000
const debug = (...a) => process.env.FLOWS_DEBUG && console.log(...a)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const only = process.argv[2]
const dir = join(root, 'tests', 'flows')
const files = readdirSync(dir)
  .filter((n) => n.endsWith('.flow.mjs') && (!only || n.includes(only)))
  .sort()
const flows = []
for (const n of files) {
  const mod = await import(pathToFileURL(join(dir, n)).href)
  for (const flow of [mod.default].flat()) flows.push({ file: n, ...flow })
}
if (!flows.length) {
  console.error(`check:flows: no flow${only ? ` with "${only}" in its name` : ''} in tests/flows`)
  process.exit(1)
}

// What a flow is handed: the page's parts, each a step a person takes or a look at what's there. `app`: the real app
// on the emulators (its stores on `window.__flow`, real time); else a demo stage (`window.__demoStores`, its clock).
function helpers(page, said, app, ids) {
  const f = {
    page,
    ids,
    // The clock on by `ms`: on a stage its timers, frames and CSS animations, the page drawing as it goes; in the app
    // a real wait.
    tick: (ms) => (debug('    tick', ms), app ? sleep(Math.max(ms, 30)) : page.evaluate((m) => window.__demo.tick(m), ms)),
    key: async (key) => {
      debug('    key', key)
      await page.keyboard.press(key)
      await f.tick(0)
    },
    // A real press in the middle of what `selector` finds (the last one, as the scenes' `find`: dev draws twice).
    click: async (selector) => {
      const all = await page.$$(selector)
      if (!all.length) throw new Error(`nothing there to click: ${selector}`)
      await all[all.length - 1].click()
      await f.tick(0)
    },
    // Anything else read in the page; the stores (useCanvasView, usePlace, useThreadView, useRightColumn; the app's also
    // useHistory, a stage's useKanbanUi) are on `window.__flow.stores` in the app, `window.__demoStores` on a stage.
    read: (fn, ...args) => page.evaluate(fn, ...args),
    count: (selector) => page.evaluate((s) => document.querySelectorAll(s).length, selector),
    // What the checks read: where the router is, the canvas's view, the docked columns (leaving or not) and how far the
    // sheet has drawn back from the right.
    state: () =>
      page.evaluate(() => {
        const stores = window.__flow?.stores ?? window.__demoStores
        const v = stores?.useCanvasView.getState()
        const sheet = document.querySelector('[data-sheet]')
        const route = window.__flow ? location.pathname + location.search : (window.__demo?.route ?? '')
        return {
          route,
          focused: new URLSearchParams(route.split('?')[1] ?? '').has('focus'),
          cardSelected: v?.cardSelected ?? null,
          cardMulti: v?.cardMulti ?? [],
          linkSelected: v?.linkSelected ?? null,
          place: stores?.usePlace.getState().open ?? null,
          thread: stores?.useThreadView.getState().openId ?? stores?.useThreadView.getState().draft ?? null,
          columns: [...document.querySelectorAll('aside[role=dialog]')].map((c) => (c.getAttribute('aria-label') ?? '') + (c.hasAttribute('data-leaving') ? ' (leaving)' : '')),
          sheetRight: sheet ? parseFloat(getComputedStyle(sheet).getPropertyValue('--sheet-x1')) || 0 : 0,
        }
      }),
    expect: async (what, ok) => {
      const s = await f.state()
      if (!ok(s)) throw new Error(`${what}: ${JSON.stringify(s)}`)
    },
    // Until `ok` holds (polled from here, every 100 ms) or `ms` is up: for what the app does in real time (a write
    // landing, a page loading).
    until: async (what, ok, ms = 10000) => {
      for (const end = Date.now() + ms; ; ) {
        const s = await f.state()
        if (await ok(s)) return s
        if (Date.now() > end) throw new Error(`${what} (waited ${ms} ms): ${JSON.stringify(s)}`)
        await sleep(100)
      }
    },
    said,
  }
  return f
}

// Polled from here: on a stage the page's own timers stand still (waitForFunction would wait for good).
async function waitIn(page, fn, what, ms = READY_MS) {
  for (const end = Date.now() + ms; !(await page.evaluate(fn).catch(() => false)); ) {
    if (Date.now() > end) throw new Error(what)
    await sleep(100)
  }
}

const answers = (port) => fetch(`http://127.0.0.1:${port}/`).then(
  () => true,
  () => false,
)

// The emulators the writing flows need, started here unless they already run (the person's own: then left running).
// They start in about 10 s; now and then one hangs on its way up (the Database emulator, its log empty, seen 2026-12-03):
// then the whole group is stopped and started again, up to three tries.
async function emulators() {
  if ((await answers(8080)) && (await answers(9099)) && (await answers(9010))) return { stop: async () => {} }
  let last
  for (let n = 1; n <= 3; n++) {
    console.log(`check:flows: starting the emulators (auth, firestore, database)${n > 1 ? `, try ${n}` : ''}`)
    const p = spawn('npx', ['firebase', 'emulators:start', '--only', 'auth,firestore,database', '--project', 'demo-north-star'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true })
    const exited = new Promise((r) => p.once('exit', r))
    // The whole group (npx, the CLI, its Java), and waited for: a Firestore emulator left behind holds its port.
    const stop = async () => {
      try {
        process.kill(-p.pid, 'SIGINT')
      } catch {}
      const late = await Promise.race([exited.then(() => false), sleep(15000).then(() => true)])
      if (late)
        try {
          process.kill(-p.pid, 'SIGKILL')
        } catch {}
    }
    let out = ''
    const ready = await new Promise((ok) => {
      const t = setTimeout(() => ok(false), EMULATORS_MS)
      const hear = (d) => {
        out += String(d)
        if (out.includes('All emulators ready')) (clearTimeout(t), ok(true))
      }
      p.stdout.on('data', hear)
      p.stderr.on('data', hear)
      void exited.then(() => (clearTimeout(t), ok(false)))
    })
    if (ready) return { stop }
    last = out
    await stop()
  }
  throw new Error(`the emulators didn't start in three tries:\n${last.slice(-2000)}`)
}

const staged = flows.filter((f) => !f.seed)
const seeded = flows.filter((f) => f.seed)
const { launch } = await headless('check:flows')
const browser = await launch()
const stops = []
const problems = []
// A flow's ground failing to come up (`start`: the emulators slow to take a write, a page that never loads) is tried
// once more in a fresh browser; a step of the flow itself failing never is.
class StartFailed extends Error {}
const run = async (flow, make, again = true) => {
  const name = `${flow.file.replace('.flow.mjs', '')}: ${flow.name}`
  const { page, close } = await make()
  await page.setViewport({ width: 960, height: 600 })
  const said = []
  page.on('pageerror', (e) => said.push(`error: ${e.message.slice(0, 260)}`))
  page.on('console', (m) => m.type() === 'error' && said.push(m.text().replace(/\s+/g, ' ').slice(0, 260)))
  // The emulators run no functions: a workspace whose copy of who may do what (D-426) isn't in the Realtime Database
  // after ACCESS_ASK_MS asks `syncAccess` for it, and Chrome logs the refused load. One such line is let go for each
  // syncAccess request that failed; any other refused load still fails the flow.
  let asked = 0
  page.on('requestfailed', (r) => {
    if (r.url().includes('/syncAccess')) asked++
    debug('    request failed', r.url().slice(0, 200), r.failure()?.errorText)
  })
  const unasked = () => {
    for (let i = said.length - 1; i >= 0 && asked > 0; i--) if (said[i] === 'Failed to load resource: net::ERR_CONNECTION_REFUSED') (said.splice(i, 1), asked--)
  }
  try {
    debug('  start', name)
    const f = await flow.start(page, said).catch((e) => {
      throw new StartFailed(e.message)
    })
    await flow.run(f)
    unasked()
    for (const w of new Set(said)) problems.push(`${name}: ${w}`)
    if (!said.length) console.log(`  ok  ${name}`)
  } catch (e) {
    unasked()
    if (e instanceof StartFailed && again) {
      console.log(`  again  ${name}: ${e.message.slice(0, 160)}`)
      await close().catch(() => {})
      return run(flow, make, false)
    }
    problems.push(`${name}: ${e.message.slice(0, 600)}`)
    for (const w of new Set(said)) problems.push(`${name}: ${w}`)
  }
  await close().catch(() => {})
}
try {
  if (staged.length) {
    const server = await devServer()
    stops.push(server.stop)
    for (const flow of staged)
      await run(
        {
          ...flow,
          start: async (page, said) => {
            await page.goto(`${server.url}/demo.html${flow.query ? `?${flow.query}` : ''}#flow=${flow.stage}`, { waitUntil: 'load', timeout: READY_MS })
            await waitIn(page, () => !!(window.__demo?.ready || window.__demo?.error), 'the stage never got ready')
            const error = await page.evaluate(() => window.__demo.error)
            if (error) throw new Error(`the stage didn't start: ${error}`)
            return helpers(page, said, false)
          },
        },
        async () => {
          const page = await browser.newPage()
          return { page, close: () => page.close() }
        },
      )
  }
  if (seeded.length) {
    const emu = await emulators()
    stops.push(emu.stop)
    const server = await devServer({ VITE_USE_EMULATORS: 'true' })
    stops.push(server.stop)
    for (const flow of seeded)
      await run(
        {
          ...flow,
          start: async (page, said) => {
            await page.goto(`${server.url}/`, { waitUntil: 'load', timeout: READY_MS })
            await waitIn(page, () => !!window.__flow, 'the app never set window.__flow (VITE_USE_EMULATORS?)')
            const ids = await Promise.race([
              page.evaluate(async (seed) => {
                await window.__flow.signIn('Alice')
                return window.__flow.seed(seed)
              }, flow.seed),
              sleep(READY_MS).then(() => {
                throw new Error(`signing in and seeding took over ${READY_MS / 1000} s`)
              }),
            ])
            debug('    seeded', JSON.stringify(ids))
            await page.goto(`${server.url}${flow.open ? flow.open(ids) : `/workspaces/${ids.wid}`}`, { waitUntil: 'load', timeout: READY_MS })
            await waitIn(page, () => !!window.__curtain?.getState().revealed && !!window.__flow, 'the workspace never showed')
            const f = helpers(page, said, true, ids)
            // A focus asked for in the address: once it has arrived.
            if ((flow.open?.(ids) ?? '').includes('focus=')) await f.until('the focus arrived', () => page.evaluate(() => window.__flow.stores.useCanvasView.getState().focusArrived))
            await f.tick(300)
            return f
          },
        },
        // A browser each: its own sign-in and storage, a few connections only (emulators: the 6th load in one tab
        // stalls), and one that goes down (seen once, a run of many) takes only its flow with it.
        async () => {
          const own = await launch()
          const page = await own.newPage()
          return { page, close: () => own.close() }
        },
      )
  }
} finally {
  await browser.close()
  for (const stop of stops) await stop()
}

if (problems.length) {
  console.error(`check:flows: ${problems.length} problem${problems.length === 1 ? '' : 's'}\n` + problems.map((p) => `  - ${p}`).join('\n'))
  process.exit(1)
}
console.log(`flows ok (${flows.length})`)

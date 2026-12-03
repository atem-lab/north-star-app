// `npm run check:flows`: what a person does, step by step, in the real components, checked at each step (2026-12-03).
// The unit tests try each part alone; a fault where parts meet (a card's panel that closed but never left, keeping
// Escape from the plane's focus under it, found by hand) slips past them. A flow is a file in tests/flows/
// (`<name>.flow.mjs`): a stage to start on (src/demo/flowStages.ts, the demo realm: a made-up workspace, no Firebase) and
// what to do there with real key presses and clicks in headless Chrome, the stage's clock moved on only by the flow
// (`f.tick`), so every run is the same. A flow's `query` goes on the page's address (`agentStub=1`: the agent answers
// from its dev stub, no model, no key). About half a minute; by hand and in CI's own job, not in the write hook.
//   npm run check:flows -- escape     only the flows with `escape` in their file's name
//   FLOWS_DEBUG=1 npm run check:flows  each step printed as it's taken
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { devServer, headless } from './headless.mjs'
import { root } from './lib.mjs'

const READY_MS = 60000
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

// What a flow is handed: the page's parts, each a step a person takes or a look at what's there.
function helpers(page, said) {
  const f = {
    page,
    // The stage's clock on by `ms`: timers, frames, CSS animations; the page drawing as it goes.
    tick: (ms) => (process.env.FLOWS_DEBUG && console.log('    tick', ms), page.evaluate((m) => window.__demo.tick(m), ms)),
    key: async (key) => {
      if (process.env.FLOWS_DEBUG) console.log('    key', key)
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
    // Anything else read in the page; the stage's stores are on `window.__demoStores` (useCanvasView, usePlace,
    // useThreadView, useRightColumn, useKanbanUi).
    read: (fn, ...args) => page.evaluate(fn, ...args),
    count: (selector) => page.evaluate((s) => document.querySelectorAll(s).length, selector),
    // What the checks read: where the stage's router is, the canvas's view, the docked columns (leaving or not) and how
    // far the sheet has drawn back from the right.
    state: () =>
      page.evaluate(() => {
        const v = window.__demoStores?.useCanvasView.getState()
        const sheet = document.querySelector('[data-sheet]')
        return {
          route: window.__demo.route ?? '',
          focused: new URLSearchParams((window.__demo.route ?? '').split('?')[1] ?? '').has('focus'),
          cardSelected: v?.cardSelected ?? null,
          cardMulti: v?.cardMulti ?? [],
          linkSelected: v?.linkSelected ?? null,
          place: window.__demoStores?.usePlace.getState().open ?? null,
          thread: window.__demoStores?.useThreadView.getState().openId ?? window.__demoStores?.useThreadView.getState().draft ?? null,
          columns: [...document.querySelectorAll('aside[role=dialog]')].map((c) => (c.getAttribute('aria-label') ?? '') + (c.hasAttribute('data-leaving') ? ' (leaving)' : '')),
          sheetRight: sheet ? parseFloat(getComputedStyle(sheet).getPropertyValue('--sheet-x1')) || 0 : 0,
        }
      }),
    expect: async (what, ok) => {
      const s = await f.state()
      if (!ok(s)) throw new Error(`${what}: ${JSON.stringify(s)}`)
    },
    said,
  }
  return f
}

const { launch } = await headless('check:flows')
const server = await devServer()
const browser = await launch()
const problems = []
try {
  for (const flow of flows) {
    const page = await browser.newPage()
    await page.setViewport({ width: 960, height: 600 })
    const said = []
    page.on('pageerror', (e) => said.push(`error: ${e.message.slice(0, 260)}`))
    page.on('console', (m) => m.type() === 'error' && said.push(m.text().replace(/\s+/g, ' ').slice(0, 260)))
    const name = `${flow.file.replace('.flow.mjs', '')}: ${flow.name}`
    try {
      if (process.env.FLOWS_DEBUG) console.log('  start', name)
      await page.goto(`${server.url}/demo.html${flow.query ? `?${flow.query}` : ''}#flow=${flow.stage}`, { waitUntil: 'load', timeout: READY_MS })
      // Asked from here: in the page, its timers and frames are the stage's clock, which stands still (waitForFunction
      // would wait for good).
      for (const end = Date.now() + READY_MS; !(await page.evaluate(() => !!(window.__demo?.ready || window.__demo?.error))); ) {
        if (Date.now() > end) throw new Error('the stage never got ready')
        await new Promise((r) => setTimeout(r, 100))
      }
      const error = await page.evaluate(() => window.__demo.error)
      if (error) throw new Error(`the stage didn't start: ${error}`)
      await flow.run(helpers(page, said))
      for (const w of new Set(said)) problems.push(`${name}: ${w}`)
      if (!said.length) console.log(`  ok  ${name}`)
    } catch (e) {
      problems.push(`${name}: ${e.message.slice(0, 600)}`)
      for (const w of new Set(said)) problems.push(`${name}: ${w}`)
    }
    await page.close()
  }
} finally {
  await browser.close()
  server.stop()
}

if (problems.length) {
  console.error(`check:flows: ${problems.length} problem${problems.length === 1 ? '' : 's'}\n` + problems.map((p) => `  - ${p}`).join('\n'))
  process.exit(1)
}
console.log(`flows ok (${flows.length})`)

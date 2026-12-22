// The situations' check (D-472, docs/specs/situations.md §5, §6): `npm run check:situations`. Every `*.situation.ts`
// under src/ is opened on the stage (`npm run situations`: the app on Firebase in memory, vite.situations.config.ts) in
// headless Chrome, at its device's size with the computer's own preferences it gives, everything else in the address
// (person, data, faults, settings, kept keys: the stage puts them in the page's own storage); its steps run; then what every situation
// must hold is checked:
// - no error on the page, and none in the console unless the situation gives faults (failing is then its point);
// - never a blank page;
// - no waiting word written by hand ("loading…");
// - the theme and motion it gives are what's on <html> (`data-theme`, `data-motion`), its size the page's `--ui-page`,
//   now and already at the first paint;
// - under reduced motion, nothing animates;
// - nothing to press lies out of the window sideways;
// - Tab reaches something on screen.
// A full run that passes writes what the situations cover (their `covers`) to tests/situations/covered.json, which
// `npm run situations:inventory` reads; CI checks that file is the one a run gives.
// `-- <name part>` runs some (and writes nothing); SITUATIONS_DEBUG=1 prints each step.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { registerHooks } from 'node:module'
import { headless, situationsServer } from './headless.mjs'
import { root, walk } from './lib.mjs'
// The app's files import each other without `.ts`, as Vite reads them; Node is told to try it.
registerHooks({
  resolve(spec, ctx, next) {
    try {
      return next(spec, ctx)
    } catch (e) {
      if (e.code === 'ERR_MODULE_NOT_FOUND' && spec.startsWith('.') && !/\.\w+$/.test(spec)) return next(`${spec}.ts`, ctx)
      throw e
    }
  },
})
const { DEVICES, addressOf } = await import('../src/situations/situation.ts')

const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const debug = (...a) => process.env.SITUATIONS_DEBUG && console.log(...a)
// How long a page or a step may take: the stage is a dev server, and the first page to ask for the workspace's code
// waits while it compiles it (on CI, past 10 s).
const READY_MS = 30000
// How long a page under reduced motion is watched for moving by itself.
const STILL_MS = 1200
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const files = walk('src', /\.situation\.ts$/)
const all = []
for (const f of files) {
  const list = (await import(pathToFileURL(join(root, f)).href)).default
  for (const s of list) all.push({ ...s, file: f })
}
const chosen = all.filter((s) => !only.length || only.some((o) => s.name.includes(o) || s.file.includes(o)))
if (!chosen.length) {
  console.log(`check:situations: no situation${only.length ? ` matching ${only.join(', ')}` : ''} (${files.length} files)`)
  process.exit(only.length ? 1 : 0)
}

const { launch } = await headless('check:situations')
const server = await situationsServer()
const problems = []
// A step not awaited fails out of turn: counted, never let go (a situation's steps must await each one).
process.on('unhandledRejection', (e) => problems.push(`a step that wasn't awaited failed: ${String(e?.message ?? e).slice(0, 300)}`))

async function run(s) {
  const g = s.given ?? {}
  const device = DEVICES[g.device ?? 'laptop']
  const browser = await launch()
  const page = await browser.newPage()
  await page.setViewport({ width: device.width, height: device.height, hasTouch: !!device.touch, isMobile: !!device.touch })
  await page.emulateMediaFeatures([
    { name: 'prefers-color-scheme', value: g.os?.light ? 'light' : 'dark' },
    { name: 'prefers-reduced-motion', value: g.os?.reduced ? 'reduce' : 'no-preference' },
  ])
  await page.evaluateOnNewDocument(() => {
    sessionStorage.setItem('situation:loads', String(Number(sessionStorage.getItem('situation:loads') ?? 0) + 1))
    // The first paint: <html> as the page's own script left it, before any module runs (they wait for the parse).
    document.addEventListener('readystatechange', () => {
      if (document.readyState !== 'interactive' || window.__firstPaint) return
      const h = document.documentElement
      window.__firstPaint = { theme: h.dataset.theme, motion: h.dataset.motion, size: h.style.getPropertyValue('--ui-page') }
    })
  })
  const said = []
  const failing = !!g.faults?.length
  page.on('pageerror', (e) => said.push(`error on the page: ${e.message.slice(0, 260)}`))
  page.on('console', (m) => m.type() === 'error' && !failing && said.push(`console: ${m.text().replace(/\s+/g, ' ').slice(0, 260)}`))
  page.on('framenavigated', (f) => f === page.mainFrame() && debug('    (at ' + f.url().replace(/^https?:\/\/[^/]+/, '') + ')'))

  // What it says, and the words of its glyphs (the island's, D-534: a glyph says its word when pointed at).
  const text = () =>
    page.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll('button[aria-label]')].filter((b) => !b.innerText.includes(b.getAttribute('aria-label'))).map((b) => b.getAttribute('aria-label'))].join(' ').replace(/\s+/g, ' ').trim())
  // A page going to another while asked (a step that follows a link) is not yet: asked again.
  const moving = (e) => /context was destroyed|Cannot find context|detached/i.test(String(e?.message))
  const until = async (what, ok, ms = READY_MS) => {
    const now = () => ok().catch((e) => (moving(e) ? false : Promise.reject(e)))
    for (const end = Date.now() + ms; !(await now()); ) {
      if (Date.now() > end) throw new Error(`${what} (waited ${ms} ms); the page says: ${(await text()).slice(0, 300)}`)
      await sleep(100)
    }
  }
  // Waits until the page shows (set once the page is opened).
  let shows
  const steps = {
    page,
    text,
    until,
    // Case folded: a button's words are drawn in capitals (D-477) and read the same either way.
    sees: (words, ms) => (debug('    sees', words), until(`it should say "${words}"`, async () => (await text()).toLowerCase().includes(words.toLowerCase()), ms)),
    // A real press, once the thing is there and nothing lies over it (an entrance draws over the page for a moment).
    press: async (words) => {
      debug('    press', words)
      const find = (w) => [...document.querySelectorAll('button, a, [role=button]')].reverse().find((e) => e.textContent?.trim() === w || e.getAttribute('aria-label') === w)
      await until(`something to press should say "${words}", nothing over it`, () =>
        page.evaluate((w, f) => {
          const el = new Function(`return (${f})`)()(w)
          if (!el) return false
          // Off the window (under the fold): brought into it first, as a person scrolls to it.
          const was = el.getBoundingClientRect()
          if (was.bottom > innerHeight || was.top < 0) el.scrollIntoView({ block: 'center' })
          const r = el.getBoundingClientRect()
          const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
          return !!top && el.contains(top)
        }, words, find.toString()),
      )
      const el = (await page.evaluateHandle((w, f) => new Function(`return (${f})`)()(w), words, find.toString())).asElement()
      await el.click()
      await sleep(50)
    },
    key: async (k) => (debug('    key', k), page.keyboard.press(k)),
    type: async (text) => (debug('    type', text), page.keyboard.type(text)),
    reload: async () => {
      debug('    reload')
      await page.reload({ waitUntil: 'load', timeout: READY_MS })
      await shows()
    },
    read: async (fn, arg) => {
      for (let i = 0; ; i++)
        try {
          return await page.evaluate(fn, arg)
        } catch (e) {
          if (!moving(e) || i > 50) throw e
          await sleep(100)
        }
    },
    loads: () => page.evaluate(() => Number(sessionStorage.getItem('situation:loads'))),
    check: (what, ok) => {
      if (!ok) throw new Error(what)
    },
    offline: (on) => page.setOfflineMode(on),
  }

  const name = `${s.file.replace(/^src\//, '').replace('.situation.ts', '')}: ${s.name}`
  try {
    debug('  open', addressOf(s))
    await page.goto(`${server.url}${addressOf(s)}`, { waitUntil: 'load', timeout: READY_MS })
    // Shown: the curtain opened, or none drawn (the crash page round the whole shell; the cover is `data-curtain`).
    shows = () => until('the page never showed', () => page.evaluate(() => window.__curtain?.getState().revealed || (!document.querySelector('[data-curtain]') && document.body.innerText.trim().length > 0)), READY_MS)
    if (!s.early) await shows()
    if (s.steps) await s.steps(steps)
    if (s.early) await shows()
    // What every situation holds, once what the last step led to has drawn (a page it went to may still be coming).
    await until('the page never showed after the steps', async () => (await text()).length > 0).catch(() => {})
    const shown = await text()
    if (!shown) said.push('the page is blank')
    if (/\b(?:loading|saving|sending)\s*(?:…|\.\.\.)/i.test(shown)) said.push(`a waiting word written by hand: "${shown.match(/\b(?:loading|saving|sending)\s*(?:…|\.\.\.)/i)[0]}"`)
    const now = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, motion: document.documentElement.dataset.motion, size: document.documentElement.style.getPropertyValue('--ui-page') }))
    const first = await page.evaluate(() => window.__firstPaint)
    const theme = g.theme === 'light' || (g.theme === 'system' && g.os?.light) ? 'light' : g.theme ? 'dark' : null
    const motion = g.motion === 'reduced' || (g.motion === 'system' && g.os?.reduced) ? 'reduced' : g.motion ? 'full' : null
    // The settings asked for, on <html> now and already at the first paint (nothing flashes).
    for (const [when, html] of [['now', now], ['at the first paint', first]]) {
      if (!html) continue
      if (theme && html.theme !== theme) said.push(`the theme should be ${theme} ${when}, <html> says ${html.theme}`)
      if (motion && html.motion !== motion) said.push(`motion should be ${motion} ${when}, <html> says ${html.motion}`)
      if (g.size && g.size !== 100 && Number(html.size) !== g.size / 100) said.push(`the size should be ${g.size} % ${when}, the page's --ui-page is "${html.size}"`)
    }
    // Reduced motion: the page holds still (the backdrop and every entrance are drawn by script, so it's two
    // pictures apart that tell, not the page's animations).
    if (motion === 'reduced') {
      const a = await page.screenshot({ encoding: 'base64' })
      await sleep(STILL_MS)
      if (a !== (await page.screenshot({ encoding: 'base64' }))) said.push(`under reduced motion the page moved by itself within ${STILL_MS} ms`)
    }
    // Nothing a person presses lies out of the window sideways (below it, a page scrolls).
    const out = await page.evaluate(() => {
      const clipped = (el) => {
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true
        return false
      }
      return [...document.querySelectorAll('button, a[href], input, textarea, select, [role=button], [tabindex]:not([tabindex="-1"])')]
        .filter((el) => {
          const r = el.getBoundingClientRect()
          if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') return false
          return (r.left < -1 || r.right > innerWidth + 1 || r.top < -1) && !clipped(el)
        })
        .map((el) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40))
    })
    if (out.length) said.push(`out of the window: ${out.slice(0, 5).join(', ')}`)
    // Under a finger nothing is pressed that isn't seen: what shows itself only to a pointer that hovers is there from the
    // start on a touch screen (a folder was deleted by a tap on its row's end). An entrance may still be drawing: waited out.
    if (device.touch) {
      const unseen = () =>
        page.evaluate(() =>
          [...document.querySelectorAll('button, a[href], [role=button]')]
            .filter((el) => {
              const r = el.getBoundingClientRect()
              const top = r.width && r.height ? document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) : null
              if (!top || !el.contains(top)) return false
              let seen = 1
              for (let p = el; p; p = p.parentElement) seen *= Number(getComputedStyle(p).opacity)
              return seen < 0.05
            })
            .map((el) => (el.getAttribute('aria-label') || el.title || el.textContent || el.tagName).trim().slice(0, 40)),
        )
      let left = []
      await until('', async () => !(left = await unseen()).length, 3000).catch(() => said.push(`a finger can press what it can't see: ${left.slice(0, 5).join(', ')}`))
    }
    // The keyboard reaches the page: Tab lands on something seen (last: it moves the focus). A press
    // is lost while a frame in the page (a live site) is still being set up, so one that reached nothing is pressed again.
    const tab = async () => (await page.keyboard.press('Tab'), page.evaluate(() => {
      const el = document.activeElement
      if (!el || el === document.body) return 'nothing'
      const r = el.getBoundingClientRect()
      return r.width && r.height && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight ? '' : `"${(el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40)}", out of sight`
    }))
    let reached = await tab()
    if (reached === 'nothing') await until('', async () => (reached = await tab()) !== 'nothing', 3000).catch(() => {})
    if (reached) said.push(`Tab reaches ${reached}`)
  } catch (e) {
    said.unshift(e.message.slice(0, 700))
  }
  await browser.close()
  for (const w of new Set(said)) problems.push(`${name}: ${w}`)
  console.log(`  ${said.length ? '✗ ' : 'ok'}  ${name}`)
  return !said.length
}

// A cold dev server finds the dependencies a page needs as it serves it, bundles them again and answers the page's
// older requests with 504 (Outdated Optimize Dep). One page opened first, and thrown away, lets it settle.
async function warmUp() {
  const browser = await launch()
  const page = await browser.newPage()
  for (const path of ['/?person=signed-out', '/workspaces/pazar?focus=p-lunch']) await page.goto(`${server.url}${path}`, { waitUntil: 'networkidle0', timeout: READY_MS * 2 }).catch(() => {})
  await browser.close()
}

let passed = []
try {
  await warmUp()
  for (const s of chosen) if (await run(s)) passed.push(s)
} finally {
  server.stop()
}

if (problems.length) {
  console.error(`\ncheck:situations: ${problems.length} problem${problems.length > 1 ? 's' : ''} (D-472, docs/specs/situations.md)`)
  for (const p of problems) console.error(`  - ${p}`)
  process.exit(1)
}
if (!only.length) {
  const out = join(root, 'tests/situations/covered.json')
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, JSON.stringify([...new Set(passed.flatMap((s) => s.covers ?? []))].sort(), null, 1) + '\n')
}
console.log(`check:situations ok (${chosen.length}${only.length ? `, of ${all.length}` : ''})`)

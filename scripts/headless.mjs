// What the checks that run in headless Chrome share (D-401; check-gallery-live had it inline): puppeteer-core kept out of
// the repo (memory: visual checks) in a cache of its own (CHECK_LIVE_CACHE, else ~/.cache/north-star/check-gallery-live),
// the Chrome on the machine (CHROME_PATH, else the usual places), and a dev server of their own on a free port.
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { createServer } from 'node:net'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { root } from './lib.mjs'

// `who`: the check asking, for what it prints.
// A microphone of its own that beeps, allowed without asking (D-519): never the machine's.
const EARS = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
export async function headless(who) {
  const cache = process.env.CHECK_LIVE_CACHE || join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'north-star', 'check-gallery-live')
  const lib = join(cache, 'node_modules', 'puppeteer-core')
  if (!existsSync(lib)) {
    mkdirSync(cache, { recursive: true })
    console.log(`${who}: installing puppeteer-core in ${cache}`)
    execFileSync('npm', ['install', '--prefix', cache, '--no-save', '--no-audit', '--no-fund', '--silent', 'puppeteer-core@24'], { stdio: 'inherit' })
  }
  const { default: puppeteer } = await import(pathToFileURL(join(lib, 'lib', 'esm', 'puppeteer', 'puppeteer-core.js')).href)
  const chrome =
    process.env.CHROME_PATH ||
    ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync)
  if (!chrome) {
    console.error(`${who}: no Chrome found; set CHROME_PATH`)
    process.exit(2)
  }
  // Each launch its own browser: a tab behind another gets its frames paused and its timers slowed (the flags don't
  // stop it in headless Chrome), and what runs in it then never does, saying nothing (seen 2026-11-03).
  // `more`: flags of the caller's own (measure:loads: no WebGL where it would be drawn in software).
  // Now and then, on a busy machine, Chrome goes down before it has locked its new profile (puppeteer then says "already
  // running", though each launch has a profile of its own): tried again, or one of hundreds ends the whole check.
  const launch = async (more = []) => {
    for (let n = 1; ; n++)
      try {
        return await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', ...EARS, ...more] })
      } catch (e) {
        if (n === 3 || !/already running/.test(e?.message)) throw e
        console.log(`${who}: Chrome didn't start, try ${n + 1}`)
      }
  }
  return { launch }
}

// Vite on a free port; `stop` ends it (the whole group: npx and the vite under it). `args`: before the port (`preview
// --outDir <dir>` serves a build); `ready`: what it prints once it answers; `quiet`: its own errors not passed on (the
// page's console, which it repeats, is read from the page).
async function vite(args, ready, env = {}, quiet = false) {
  const port = await new Promise((ok) => {
    const s = createServer().listen(0, () => {
      const { port } = s.address()
      s.close(() => ok(port))
    })
  })
  const server = spawn('npx', ['vite', ...args, '--port', String(port), '--strictPort'], { cwd: root, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', quiet ? 'ignore' : 'inherit'], detached: true })
  await new Promise((ok, no) => {
    server.stdout.on('data', (d) => String(d).includes(ready) && ok())
    server.on('exit', (c) => no(new Error(`vite stopped (${c})`)))
  })
  return { url: `http://localhost:${port}`, stop: () => process.kill(-server.pid) }
}

// A dev server. `env`: more for vite (check:flows' writing flows: VITE_USE_EMULATORS).
export const devServer = (env = {}) => vite([], 'ready in', env)
// The situations' stage (D-472, check:situations): the app on Firebase in memory, vite.situations.config.ts.
export const situationsServer = () => vite(['--config', 'vite.situations.config.ts', '--mode', 'situations'], 'ready in', {}, true)
// A build served as built (measure:loads).
export const previewServer = (dir) => vite(['preview', '--outDir', dir], 'Local')

// Waits until `fn`, run in the page, is true, asking every 100 ms from here (on a demo stage the page's own timers
// stand still, so waitForFunction would wait for good); past `ms`, fails with `what`.
export async function waitIn(page, fn, what, ms) {
  for (const end = Date.now() + ms; !(await page.evaluate(fn).catch(() => false)); ) {
    if (Date.now() > end) throw new Error(what)
    await sleep(100)
  }
}

const EMULATORS_MS = 60000
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const answers = (port) => fetch(`http://127.0.0.1:${port}/`).then(
  () => true,
  () => false,
)

// The emulators a check that writes needs (check:flows' writing flows, measure:loads), started here unless they already run (the person's own: then left running).
// They start in about 10 s; now and then one hangs on its way up (the Database emulator, its log empty, seen 2026-12-03):
// then the whole group is stopped and started again, up to three tries.
export async function emulators(who) {
  if ((await answers(8080)) && (await answers(9099)) && (await answers(9010))) return { stop: async () => {} }
  let last
  for (let n = 1; n <= 3; n++) {
    console.log(`${who}: starting the emulators (auth, firestore, database)${n > 1 ? `, try ${n}` : ''}`)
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

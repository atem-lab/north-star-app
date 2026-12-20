// A page's picture (D-524, docs/specs/media.md §8f): opened in a browser of its own with nothing in it, its cookie box
// refused, scrolled through once so what draws late is there, taken from its top down to 8000 px, and its words read.
// A stranger's code runs here: no project's rights, no way out but the guarded proxy, all of it gone with the browser.
import { readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import puppeteer, { type Browser, type Frame, type Page } from 'puppeteer-core'
import { LookError, readAddress } from '../../functions/src/link'
import { pressReject, REJECT } from './cookies'
import { guardedProxy } from './proxy'

export const SHOT_W = 1440
const SCREEN_H = 900
const SHOT_H_MAX = 8000
const WORDS_MAX = 20_000
// All of it together; what's still coming by then isn't waited for.
const DRAW_MS = 40_000
const OPEN_MS = 15_000
const BYTES_MAX = 3 * 1024 * 1024

export type Drawn = { picture: Uint8Array; thumb: Uint8Array; width: number; height: number; title: string; words: string; covered: boolean }

const FLAGS = (proxy: string) => [
  // Everything through the proxy, this machine's own addresses too; no name looked up by the browser; nothing by UDP.
  `--proxy-server=${proxy}`,
  '--proxy-bypass-list=<-loopback>',
  '--disable-quic',
  '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
  '--webrtc-ip-handling-policy=disable_non_proxied_udp',
  '--no-pings',
  '--disable-webgl',
  '--disable-dev-shm-usage',
  '--font-render-hinting=none',
  '--hide-scrollbars',
  '--mute-audio',
  // The same language every day, so two days' words can be held side by side.
  '--accept-lang=en-US,en',
]

// A page that answers with a check for people, not itself.
const CHECK = /verify(ing)? (that )?you are (a )?human|are you a robot|not a bot|security verification|checking your browser|unusual traffic|access denied|request blocked|captcha/i

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms))
const idle = (page: Page, ms: number) => page.waitForNetworkIdle({ idleTime: 400, timeout: ms }).catch(() => {})

// The cookie box's `reject`, pressed if it's there. A page may start over then (waited for as the first time), or go
// elsewhere (back to the one asked for).
async function refuse(page: Page, raw: string): Promise<boolean> {
  const was = page.url()
  let again = false
  const moved = (f: Frame) => void (again ||= f === page.mainFrame())
  page.on('framenavigated', moved)
  let pressed = false
  // A frame the browser kept shut never answers: each is asked for a moment only.
  for (const f of page.frames()) if ((pressed = await Promise.race([f.evaluate(pressReject, REJECT).catch(() => false), wait(1500).then(() => false)]))) break
  if (pressed) {
    await wait(700)
    if (again) await page.waitForFunction(() => document.readyState === 'complete', { timeout: 5000 }).catch(() => {})
    if (page.url().split('#')[0] !== was.split('#')[0]) await page.goto(raw, { waitUntil: 'load', timeout: 6000 }).catch(() => {})
  }
  page.off('framenavigated', moved)
  return pressed
}

async function take(page: Page, raw: string): Promise<Drawn> {
  await page.setViewport({ width: SHOT_W, height: SCREEN_H })
  // What a page builds up as it's scrolled to stands there at once; light every day, whatever the machine is.
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'light' }])
  page.on('dialog', (d) => void d.dismiss().catch(() => {}))
  const answer = await page.goto(raw, { waitUntil: 'load', timeout: OPEN_MS }).catch((e: Error) => {
    // Something is there by then: taken as it stands. Nothing yet: not a picture of the site.
    if (e.name === 'TimeoutError' && page.url() !== 'about:blank') return null
    if (e.name === 'TimeoutError') throw new LookError('slow', 'The site took too long.')
    throw new LookError('unreachable', 'The site couldn’t be reached.')
  })
  const status = answer?.status() ?? 200
  if (status === 404 || status === 410 || status >= 500) throw new LookError('unreachable', 'The site couldn’t be reached.')
  if (status >= 400) throw new LookError('refused', 'This site doesn’t let its picture be taken.')
  if (answer && !/html/i.test(answer.headers()['content-type'] ?? 'text/html')) throw new LookError('not-a-page', 'That address isn’t a web page.')
  await idle(page, 2500)
  await refuse(page, raw)
  const height = await page.evaluate(
    async (max, step) => {
      const tall = () => Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight ?? 0)
      for (let y = 0; y < Math.min(tall(), max); y += step) {
        scrollTo({ top: y, behavior: 'instant' })
        await new Promise((ok) => setTimeout(ok, 120))
      }
      scrollTo({ top: 0, behavior: 'instant' })
      return Math.min(tall(), max)
    },
    SHOT_H_MAX,
    SCREEN_H - 100,
  )
  await idle(page, 1500)
  // A box that came late.
  if (await refuse(page, raw)) await idle(page, 1000)
  const said = await page.evaluate((max) => {
    const words = (document.body?.innerText ?? '').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')
    // A window of consent over most of the screen: the same thing under most of a grid of points.
    let over = 0
    for (let x = 1; x < 8; x++)
      for (let y = 1; y < 8; y++) {
        let at: Element | null = document.elementFromPoint((innerWidth * x) / 8, (innerHeight * y) / 8)
        while (at && getComputedStyle(at).position !== 'fixed') at = at.parentElement
        if (at && (at.tagName === 'IFRAME' || /cookie|consent|einwilligung|zustimm/i.test((at as HTMLElement).innerText ?? '') || at.matches('[class*="overlay" i], [class*="backdrop" i], [class*="consent" i], [id*="consent" i], [id*="sp_message" i]'))) over++
      }
    return { title: document.title.trim().slice(0, 200), words: words.slice(0, max), covered: over > 30, empty: !words && !document.querySelector('img, svg, canvas, video, iframe') }
  }, WORDS_MAX)
  if (said.words.length < 1500 && CHECK.test(`${said.title}\n${said.words}`)) throw new LookError('refused', 'This site doesn’t let its picture be taken.')
  if (said.empty) throw new LookError('unreachable', 'The site couldn’t be read.')
  // Taking a long picture makes the page tall for a moment, and some pages build themselves anew when they see it
  // (HubSpot's menu came out bare): its code is stopped first, so it's taken as it stands.
  // What a page keeps for browsers with no code would show then, as raw text.
  await page.evaluate(() => document.querySelectorAll('noscript').forEach((n) => n.remove()))
  await page.setJavaScriptEnabled(false)
  const clip = { x: 0, y: 0, width: SHOT_W, height: Math.max(height, SCREEN_H) }
  const shot = (quality: number) => page.screenshot({ type: 'webp', quality, clip, captureBeyondViewport: true })
  let picture = await shot(75)
  if (picture.length > BYTES_MAX) picture = await shot(40)
  if (picture.length > BYTES_MAX) throw new LookError('too-big', 'The page’s picture is too big to keep.')
  const thumb = await page.screenshot({ type: 'webp', quality: 75, clip: { x: 0, y: 0, width: SHOT_W, height: SCREEN_H, scale: 0.5 } })
  return { picture, thumb, width: SHOT_W, height: clip.height, title: said.title, words: said.words, covered: said.covered }
}

// `chrome`: where the browser is and what its place needs; `allow` only for the tests' own server.
export async function drawPage(raw: string, chrome: { path: string; args?: string[] }, allow?: (ip: string) => boolean): Promise<Drawn> {
  if (!allow) readAddress(raw)
  const proxy = await guardedProxy(allow)
  let browser: Browser | undefined
  let late: NodeJS.Timeout | undefined
  try {
    const tooLate = new Promise<never>((_, no) => (late = setTimeout(() => no(new LookError('slow', 'The site took too long.')), DRAW_MS)))
    const drawing = (async () => {
      browser = await puppeteer.launch({ executablePath: chrome.path, headless: 'shell', pipe: true, env: { PATH: process.env.PATH, HOME: tmpdir(), TMPDIR: tmpdir(), LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH, FONTCONFIG_PATH: process.env.FONTCONFIG_PATH }, args: [...FLAGS(proxy.url), ...(chrome.args ?? [])] })
      // Another window opened by the page is closed; nothing is downloaded.
      const page = await browser.newPage()
      browser.on('targetcreated', (t) => {
        if (t.type() === 'page') void t.page().then((p) => (p && p !== page ? p.close() : undefined)).catch(() => {})
      })
      const session = await browser.target().createCDPSession()
      await session.send('Browser.setDownloadBehavior', { behavior: 'deny' })
      return take(page, raw)
    })()
    drawing.catch(() => {})
    return await Promise.race([drawing, tooLate])
  } finally {
    clearTimeout(late)
    proxy.close()
    const p = browser?.process()
    await Promise.race([browser?.close().catch(() => {}), wait(1500)])
    if (p && p.exitCode === null) p.kill('SIGKILL')
    // Its profile, when a killed browser left it.
    for (const d of await readdir(tmpdir()).catch(() => [])) if (d.startsWith('puppeteer_dev_')) await rm(join(tmpdir(), d), { recursive: true, force: true }).catch(() => {})
  }
}

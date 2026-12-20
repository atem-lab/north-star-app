// The browser on the server (D-526, functions-browser/): what a page can reach, and what comes out of it. A real Chrome
// on pages made here; `[::1]` stands for what's inside (this test's pages are allowed on 127.0.0.1 only).
import { createSocket } from 'node:dgram'
import { existsSync } from 'node:fs'
import { createServer, request, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { drawPage } from '../../functions-browser/src/draw'
import { guardedProxy, type Proxy } from '../../functions-browser/src/proxy'

const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => p && existsSync(p))
const own = (ip: string) => ip === '127.0.0.1'
const listen = (s: Server, host: string) => new Promise<number>((ok) => s.listen(0, host, () => ok((s.address() as AddressInfo).port)))

let site: Server
let inside: Server
let at = ''
let secret = 0
let hits: string[] = []
const udp = createSocket('udp4')
let packets = 0
// A box laid out anew all the time, after the page's code is stopped too: then what is for browsers without code shows.
const quiet = (more: string) => `<title>Quiet</title><style>@keyframes anew{0%,49%{display:block}50%,100%{display:flex}}#box{animation:anew 60ms infinite}</style><body><p>Our page</p><div id="box">${more}</div><div style="height:3000px"></div>`
const PAGES: Record<string, () => string> = {
  '/plain': () => `<title>Prices</title><body style="margin:0"><h1>Plans</h1><p>€25 a month</p><div style="height:20000px"></div><p>The foot</p>`,
  '/box': () => `<title>Box</title><body><p>Our page</p><div id="c" style="position:fixed;inset:0;background:#fff">We use cookies. <button onclick="document.title='accepted'">Accept all</button><button onclick="document.getElementById('c').remove();document.title='rejected'">Reject all</button></div>`,
  '/late': () => `<title>Late</title><body><p>Our page</p><div style="height:4000px"></div><script>addEventListener('scroll',()=>{if(!window.c){c=document.createElement('div');c.innerHTML='Cookies <button>Decline</button>';document.body.append(c);c.lastChild.onclick=()=>{document.title='declined'}}})</script>`,
  '/paid': () => `<title>Paid</title><body><p>Decline your loan here</p><button onclick="document.title='pressed'">Decline</button>`,
  '/wall': () => `<title>Wall</title><body><p>News</p><div style="position:fixed;inset:0;background:#fff">Cookies: <button>Accept and continue</button><button>Subscribe and reject</button></div>`,
  '/quiet': () => quiet(''),
  '/noscript': () => quiet('<noscript><img class="photo" src="/x.png" alt=""></noscript>'),
  '/empty': () => `<title>Empty</title><body></body>`,
  '/check': () => `<title>Just a moment</title><body>Verify you are human`,
  '/attack': () => `<title>Attack</title><body><p>hello</p><img src="http://[::1]:${secret}/img"><iframe src="http://[::1]:${secret}/frame"></iframe><iframe src="file:///etc/passwd"></iframe><img src="http://169.254.169.254/computeMetadata/v1/"><img src="http://metadata.google.internal/x">
    <script>fetch('http://[::1]:${secret}/fetch',{mode:'no-cors'}).catch(()=>{});fetch('http://localhost:${secret}/name',{mode:'no-cors'}).catch(()=>{});fetch('/hop',{mode:'no-cors'}).catch(()=>{});try{new WebSocket('ws://[::1]:${secret}/ws')}catch{}
    const p=new RTCPeerConnection({iceServers:[{urls:'stun:127.0.0.1:${udp.address().port}'}]});p.createDataChannel('x');p.createOffer().then(o=>p.setLocalDescription(o));open('http://[::1]:${secret}/open')</script>`,
}

beforeAll(async () => {
  await new Promise<void>((ok) => udp.bind(0, '127.0.0.1', ok))
  udp.on('message', () => packets++)
  inside = createServer((req, res) => {
    hits.push(req.url ?? '')
    res.end('secret')
  })
  secret = await listen(inside, '::1')
  site = createServer((req, res) => {
    const path = req.url ?? ''
    if (path === '/hop') return void res.writeHead(302, { location: `http://[::1]:${secret}/hop` }).end()
    if (path === '/hang') return
    if (path === '/no') return void res.writeHead(403, { 'content-type': 'text/html' }).end('No')
    const page = PAGES[path]
    res.writeHead(page ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }).end(page?.() ?? '')
  })
  at = `http://127.0.0.1:${await listen(site, '127.0.0.1')}`
})
afterAll(() => {
  site.closeAllConnections()
  site.close()
  inside.close()
  udp.close()
})

describe('the proxy', () => {
  let proxy: Proxy
  beforeAll(async () => void (proxy = await guardedProxy(own)))
  afterAll(() => proxy.close())
  const ask = (method: string, path: string) =>
    new Promise<number>((ok, no) => {
      const { hostname, port } = new URL(proxy.url)
      const req = request({ hostname, port, method, path, headers: { host: 'x' } }, (res) => {
        res.resume()
        ok(res.statusCode!)
      })
      req.on('connect', (res, s) => {
        s.destroy()
        ok(res.statusCode!)
      })
      req.on('error', no)
      req.end()
    })
  it('lets a page’s own site through', async () => {
    expect(await ask('GET', `${at}/plain`)).toBe(200)
    expect(await ask('CONNECT', at.slice(7))).toBe(200)
  })
  it('refuses what is inside, other ports and other kinds of address', async () => {
    for (const to of [`http://[::1]:${secret}/`, 'http://169.254.169.254/', 'http://10.0.0.1/', 'http://localhost/', 'http://metadata.google.internal/', 'http://example.com:8080/', 'ftp://example.com/', '/plain'])
      expect(await ask('GET', to), to).toBe(403)
    for (const to of [`[::1]:${secret}`, '169.254.169.254:80', '169.254.169.254:443', '[::ffff:7f00:1]:443', 'localhost:443', 'example.com:22']) expect(await ask('CONNECT', to), to).toBe(403)
    expect(hits).toEqual([])
  })
})

describe.skipIf(!CHROME)('a page drawn', { timeout: 60_000 }, () => {
  const draw = (path: string) => drawPage(at + path, { path: CHROME!, args: process.platform === 'linux' ? ['--no-sandbox'] : [] }, own)
  it('gives its picture down to 8000 px, its first screen and its words', async () => {
    const d = await draw('/plain')
    expect(d).toMatchObject({ width: 1440, height: 8000, title: 'Prices', words: 'Plans\n€25 a month\nThe foot', covered: false })
    for (const p of [d.picture, d.thumb]) expect(Buffer.from(p).subarray(8, 12).toString()).toBe('WEBP')
  })
  it('refuses a cookie box when it can, early or late, and presses nothing else', async () => {
    const [box, late, paid, wall] = await Promise.all(['/box', '/late', '/paid', '/wall'].map(draw))
    expect([box.title, late.title, paid.title, wall.title, wall.covered]).toEqual(['rejected', 'declined', 'Paid', 'Wall', true])
  })
  it('says so when the site doesn’t let it, or isn’t there', async () => {
    const code = (path: string) => draw(path).then(() => 'drawn', (e: { code?: string }) => e.code)
    expect(await Promise.all(['/no', '/check', '/nowhere'].map(code))).toEqual(['refused', 'refused', 'unreachable'])
  })
  // Seen on Google's servers (D-526): a site that never answered was kept as a white picture.
  it('never keeps an empty page as its picture', async () => {
    const code = (path: string) => draw(path).then(() => 'drawn', (e: { code?: string }) => e.code)
    expect(await Promise.all(['/hang', '/empty'].map(code))).toEqual(['slow', 'unreachable'])
  })
  // Its code stopped for the picture, a page showed what it keeps for browsers with none, as raw text (spiegel.de).
  it('keeps what is for browsers without code out of the picture', async () => {
    const [quiet, noscript] = await Promise.all(['/quiet', '/noscript'].map(draw))
    expect(Buffer.from(noscript.picture).equals(Buffer.from(quiet.picture))).toBe(true)
  })
  it('lets a page reach nothing inside, however it tries', async () => {
    // What it must not reach is really there.
    expect(await (await fetch(`http://[::1]:${secret}/control`)).text()).toBe('secret')
    hits = []
    expect((await draw('/attack')).words).toContain('hello')
    expect(hits).toEqual([])
    expect(packets).toBe(0)
  })
})
